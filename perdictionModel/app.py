"""
ECG AI Prediction API  —  CNN + Mish + BiLSTM
==============================================
Model: cnn_mish_bilstm_model.keras

Architecture (confirmed by inspect_model.py):
  Input  : (None, 5000, 12)   ← 500 Hz × 10 s × 12 leads
  Output : (None, 4)           ← 4 PTB-XL superclasses (softmax)

Preprocessing pipeline (matches training procedure):
  1. Read WFDB record → physical units (mV via rdsamp)
  2. Replace NaN/Inf with 0
  3. Resample to exactly 5000 samples (500 Hz × 10 s)
  4. Per-lead z-score normalisation  ← CRITICAL — was missing before
  5. Clip to [-4, +4] σ to remove artefacts
  6. Expand dims → (1, 5000, 12)
"""

from pathlib import Path
from tempfile import TemporaryDirectory
import logging
import time

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import numpy as np
from scipy.signal import resample
import tensorflow as tf
import wfdb

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("ecg-api")

# ─── App ────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="ECG AI Prediction API",
    version="2.0.0",
    description="CNN + Mish + BiLSTM model trained on PTB-XL (4-class superdiagnostic)",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Model constants ────────────────────────────────────────────────────────

MODEL_PATH    = "Models/cnn_mish_bilstm_model.keras"
MODEL_SAMPLES = 5000   # ← FIXED: 500 Hz × 10 s (was wrongly 2500 before)
MODEL_LEADS   = 12

# PTB-XL 4-superclass diagnostic labels (order = model output index)
# CD=0, MI=1, NORM=2, STTC=3  ← matches training label encoding
CLASS_LABELS = [
    "Conduction Disturbance (CD)",   # index 0
    "Myocardial Infarction (MI)",    # index 1
    "Normal ECG (NORM)",             # index 2
    "ST/T-wave Change (STTC)",       # index 3
]

CLASS_DESCRIPTIONS = {
    "Conduction Disturbance (CD)":  "Abnormal conduction pattern detected (e.g. bundle branch block, AV block).",
    "Myocardial Infarction (MI)":   "Evidence of myocardial infarction. Immediate cardiology review recommended.",
    "Normal ECG (NORM)":            "No significant abnormality detected. Normal sinus rhythm.",
    "ST/T-wave Change (STTC)":      "ST-segment or T-wave abnormality detected. May indicate ischaemia or injury.",
}

# ─── Load model ─────────────────────────────────────────────────────────────

log.info(f"Loading model from {MODEL_PATH} ...")
model = tf.keras.models.load_model(MODEL_PATH)

_in  = model.input_shape   # (None, 5000, 12)
_out = model.output_shape  # (None, 4)
log.info(f"Model loaded  |  input={_in}  output={_out}")

assert _in[1]  == MODEL_SAMPLES, f"Model expects {_in[1]} samples, but MODEL_SAMPLES={MODEL_SAMPLES}"
assert _in[2]  == MODEL_LEADS,   f"Model expects {_in[2]} leads, but MODEL_LEADS={MODEL_LEADS}"
assert _out[1] == len(CLASS_LABELS), (
    f"Model has {_out[1]} output classes but CLASS_LABELS has {len(CLASS_LABELS)}. "
    "Update CLASS_LABELS to match."
)

# ─── XAI — Initialise SHAP service (singleton, runs once at startup) ─────────

try:
    from services.shap_service import SHAPService
    shap_svc = SHAPService.get_instance(model)
    log.info("XAI: SHAPService ready.")
except Exception as _xai_err:
    shap_svc = None
    log.warning(f"XAI: SHAPService could not be initialised ({_xai_err}). "
                "/predict-explain will fall back to prediction-only mode.")

# ─── Static files — serve heatmap PNGs ────────────────────────────────────────

Path("static/explanations").mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")


# ─── Header helper ──────────────────────────────────────────────────────────

def _patch_header_filename(header: str) -> str:
    """
    Redirect every signal-file reference in the WFDB header to 'record.dat'
    so wfdb.rdsamp can read the file we wrote to the temp directory.
    """
    lines = header.splitlines()
    if not lines:
        raise ValueError("The .hea file is empty.")

    try:
        n_signals = int(lines[0].split()[1])
    except (IndexError, ValueError) as exc:
        raise ValueError("The .hea file does not have a valid WFDB record header.") from exc

    if len(lines) < n_signals + 1:
        raise ValueError("The .hea file is missing signal specifications.")

    for i in range(1, n_signals + 1):
        parts = lines[i].split(maxsplit=1)
        if len(parts) != 2:
            raise ValueError(f"Signal line {i} in the .hea file is malformed.")
        lines[i] = f"record.dat {parts[1]}"

    return "\n".join(lines) + "\n"


# ─── Preprocessing pipeline ─────────────────────────────────────────────────

def preprocess(header_bytes: bytes, signal_bytes: bytes) -> np.ndarray:
    """
    Convert a raw WFDB (.hea + .dat) pair into the model input tensor.

    Returns
    -------
    np.ndarray  shape (1, 5000, 12)  dtype float32
    """
    # 1. Decode header
    try:
        header_text = header_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError("The .hea file must be UTF-8 encoded text.") from exc

    # 2. Read signal via wfdb (automatically converts ADC → physical units in mV)
    with TemporaryDirectory() as tmp:
        record_path = Path(tmp) / "record"
        record_path.with_suffix(".hea").write_text(
            _patch_header_filename(header_text), encoding="utf-8"
        )
        record_path.with_suffix(".dat").write_bytes(signal_bytes)

        try:
            signal, fields = wfdb.rdsamp(str(record_path))
        except Exception as exc:
            raise ValueError(
                "Could not read the WFDB record. Make sure the .hea and .dat "
                "files are a matching pair."
            ) from exc

    log.info(f"Signal read: shape={signal.shape}  fs={fields.get('fs')}  "
             f"units={fields.get('units')}")

    # 3. Basic validation
    if signal.ndim != 2:
        raise ValueError("Expected a 2-D signal array (samples × leads).")
    if signal.shape[1] != MODEL_LEADS:
        raise ValueError(
            f"Expected {MODEL_LEADS}-lead ECG, but got {signal.shape[1]} leads."
        )
    if signal.shape[0] == 0:
        raise ValueError("The ECG signal contains no samples.")

    # 4. Replace non-finite values with 0 (common in corrupted recordings)
    bad_mask = ~np.isfinite(signal)
    if bad_mask.any():
        log.warning(f"Replacing {bad_mask.sum()} non-finite sample(s) with 0.")
        signal = np.where(bad_mask, 0.0, signal)

    # 5. Resample to MODEL_SAMPLES (500 Hz × 10 s = 5000)
    if signal.shape[0] != MODEL_SAMPLES:
        log.info(f"Resampling {signal.shape[0]} → {MODEL_SAMPLES} samples")
        signal = resample(signal, MODEL_SAMPLES, axis=0)

    signal = signal.astype(np.float32)

    # 6. ── PER-LEAD Z-SCORE NORMALISATION ──────────────────────────────────
    #    This is the single most important step that was missing before.
    #    Each lead is independently centred and scaled so the model sees the
    #    same amplitude distribution it was trained on.
    mean = signal.mean(axis=0, keepdims=True)          # (1, 12)
    std  = signal.std(axis=0,  keepdims=True)          # (1, 12)
    std  = np.where(std < 1e-6, 1.0, std)              # avoid ÷0 for flat leads
    signal = (signal - mean) / std

    # 7. Clip extreme outliers (artefacts > ±4 σ)
    signal = np.clip(signal, -4.0, 4.0)

    log.info(f"Preprocessed: min={signal.min():.3f}  max={signal.max():.3f}  "
             f"mean={signal.mean():.3f}  std={signal.std():.3f}")

    return np.expand_dims(signal, axis=0)   # (1, 5000, 12)


# ─── Endpoints ──────────────────────────────────────────────────────────────

@app.get("/")
async def health_check():
    return {
        "status": "ok",
        "model": MODEL_PATH,
        "input_shape": list(model.input_shape),
        "output_shape": list(model.output_shape),
        "num_classes": len(CLASS_LABELS),
        "class_labels": CLASS_LABELS,
        "predict_endpoint": "/predict",
        "signal_endpoint": "/signal",
    }


@app.post("/signal")
async def get_signal(
    hea_file: UploadFile = File(..., description="WFDB .hea header file"),
    dat_file: UploadFile = File(..., description="Matching WFDB .dat signal file"),
):
    """Return the raw 12-lead signal as JSON for frontend visualization.
    Returns signal array (samples x leads) downsampled to max 2500 points for performance.
    """
    if not (hea_file.filename or "").lower().endswith(".hea"):
        raise HTTPException(status_code=400, detail="hea_file must be a .hea file.")
    if not (dat_file.filename or "").lower().endswith(".dat"):
        raise HTTPException(status_code=400, detail="dat_file must be a .dat file.")

    hea_bytes = await hea_file.read()
    dat_bytes = await dat_file.read()

    try:
        header_text = hea_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=400, detail="The .hea file must be UTF-8 encoded.") from exc

    with TemporaryDirectory() as tmp:
        record_path = Path(tmp) / "record"
        record_path.with_suffix(".hea").write_text(
            _patch_header_filename(header_text), encoding="utf-8"
        )
        record_path.with_suffix(".dat").write_bytes(dat_bytes)

        try:
            signal, fields = wfdb.rdsamp(str(record_path))
        except Exception as exc:
            raise HTTPException(
                status_code=400,
                detail="Could not read the WFDB record. Make sure the .hea and .dat files are a matching pair."
            ) from exc

    # Replace non-finite values
    bad_mask = ~np.isfinite(signal)
    if bad_mask.any():
        signal = np.where(bad_mask, 0.0, signal)

    # Resample to MODEL_SAMPLES for consistency
    original_samples = signal.shape[0]
    if original_samples != MODEL_SAMPLES:
        signal = resample(signal, MODEL_SAMPLES, axis=0)

    # Downsample to 2500 points for faster JSON transfer (still high-res for display)
    display_samples = 2500
    step = max(1, MODEL_SAMPLES // display_samples)
    signal_display = signal[::step, :]

    # Actual sample count after downsampling
    n_samples = signal_display.shape[0]
    fs = fields.get("fs", 500)
    lead_names = fields.get("sig_name") or [
        "I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"
    ]

    # Convert to list of lists (leads x samples)
    leads_data = {}
    for i, name in enumerate(lead_names[:12]):
        leads_data[name] = [round(float(v), 5) for v in signal_display[:, i]]

    return {
        "recordName": hea_file.filename.replace(".hea", ""),
        "samplingRate": fs,
        "originalSamples": original_samples,
        "displaySamples": n_samples,
        "downsampleStep": step,
        "durationSeconds": round(original_samples / fs, 2),
        "numberOfLeads": min(signal.shape[1], 12),
        "leadNames": lead_names[:12],
        "signal": leads_data,
    }


@app.get("/model-info")
async def model_info():
    """Return full model metadata — useful for the frontend to know class names."""
    return {
        "model_name": "CNN + Mish + BiLSTM",
        "model_version": "1.0",
        "input_shape": list(model.input_shape),
        "output_shape": list(model.output_shape),
        "num_classes": len(CLASS_LABELS),
        "class_labels": CLASS_LABELS,
        "class_descriptions": CLASS_DESCRIPTIONS,
        "dataset": "PTB-XL (4-superclass)",
        "sampling_rate_hz": 500,
        "duration_sec": 10,
        "leads": MODEL_LEADS,
        "normalisation": "per-lead z-score + clip ±4σ",
    }


@app.post("/predict")
async def predict(
    hea_file: UploadFile = File(..., description="WFDB .hea header file"),
    dat_file: UploadFile = File(..., description="Matching WFDB .dat signal file"),
):
    # ── Validate extensions ──────────────────────────────────────────────────
    if not (hea_file.filename or "").lower().endswith(".hea"):
        raise HTTPException(status_code=400, detail="hea_file must be a .hea file.")
    if not (dat_file.filename or "").lower().endswith(".dat"):
        raise HTTPException(status_code=400, detail="dat_file must be a .dat file.")

    # ── Preprocess ───────────────────────────────────────────────────────────
    t0 = time.perf_counter()
    try:
        x = preprocess(await hea_file.read(), await dat_file.read())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    # ── Inference ────────────────────────────────────────────────────────────
    raw = model.predict(x, verbose=0)[0]          # shape (4,)
    elapsed = round(time.perf_counter() - t0, 3)

    result_idx  = int(np.argmax(raw))
    disease     = CLASS_LABELS[result_idx]
    confidence  = round(float(raw[result_idx]) * 100, 2)
    description = CLASS_DESCRIPTIONS.get(disease, "")

    probabilities = {
        CLASS_LABELS[i]: round(float(raw[i]) * 100, 2)
        for i in range(len(CLASS_LABELS))
    }

    log.info(
        f"Prediction: {disease} | confidence={confidence}% | "
        f"probs={probabilities} | time={elapsed}s"
    )

    return {
        "disease":       disease,
        "description":   description,
        "confidence":    confidence,
        "probabilities": probabilities,
        "rawOutput":     [round(float(v), 6) for v in raw],
        "processingTime": elapsed,
        "modelName":     "CNN + Mish + BiLSTM",
        "modelVersion":  "1.0",
        "inputShape":    list(x.shape),
        "numClasses":    len(CLASS_LABELS),
    }


# ─── /predict-explain ──────────────────────────────────────────────────────────
# NEW endpoint — adds XAI on top of prediction.
# The existing /predict endpoint is completely unchanged.

@app.post("/predict-explain")
async def predict_explain(
    hea_file: UploadFile = File(..., description="WFDB .hea header file"),
    dat_file: UploadFile = File(..., description="Matching WFDB .dat signal file"),
):
    """
    Perform ECG classification AND generate a GradientSHAP explanation.

    Returns the same prediction fields as /predict PLUS an ``explainability``
    block containing:
      - Important leads (by SHAP importance)
      - Most important ECG region (sample range)
      - Detected ECG features (P/Q/R/S/T waves, intervals)
      - Clinical explanation text
      - ECG heatmap (URL + base64 PNG)
      - Downsampled signal + SHAP overlay for the React chart
    """
    # ── Validate extensions ──────────────────────────────────────────────────
    if not (hea_file.filename or "").lower().endswith(".hea"):
        raise HTTPException(status_code=400, detail="hea_file must be a .hea file.")
    if not (dat_file.filename or "").lower().endswith(".dat"):
        raise HTTPException(status_code=400, detail="dat_file must be a .dat file.")

    # ── Read files ───────────────────────────────────────────────────────────
    hea_bytes = await hea_file.read()
    dat_bytes = await dat_file.read()

    # ── Preprocess (existing function — untouched) ───────────────────────────
    t0 = time.perf_counter()
    try:
        x = preprocess(hea_bytes, dat_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    # ── Predict (mirrors /predict logic exactly) ─────────────────────────────
    raw = model.predict(x, verbose=0)[0]          # shape (4,)
    pred_elapsed = round(time.perf_counter() - t0, 3)

    result_idx  = int(np.argmax(raw))
    disease     = CLASS_LABELS[result_idx]
    confidence  = round(float(raw[result_idx]) * 100, 2)
    description = CLASS_DESCRIPTIONS.get(disease, "")
    probabilities = {
        CLASS_LABELS[i]: round(float(raw[i]) * 100, 2)
        for i in range(len(CLASS_LABELS))
    }
    prediction_result = {
        "disease":       disease,
        "description":   description,
        "confidence":    confidence,
        "probabilities": probabilities,
        "rawOutput":     [round(float(v), 6) for v in raw],
        "processingTime": pred_elapsed,
        "modelName":     "CNN + Mish + BiLSTM",
        "modelVersion":  "1.0",
    }

    log.info(f"[predict-explain] Prediction: {disease} ({confidence}%) in {pred_elapsed}s")

    # ── Retrieve WFDB lead names for XAI ─────────────────────────────────────
    try:
        header_text = hea_bytes.decode("utf-8")
        from tempfile import TemporaryDirectory as _TmpDir
        from pathlib import Path as _P
        with _TmpDir() as _tmp:
            _rp = _P(_tmp) / "record"
            _rp.with_suffix(".hea").write_text(
                _patch_header_filename(header_text), encoding="utf-8"
            )
            _rp.with_suffix(".dat").write_bytes(dat_bytes)
            _, _fields = wfdb.rdsamp(str(_rp))
        lead_names = _fields.get("sig_name") or [
            "I", "II", "III", "aVR", "aVL", "aVF",
            "V1", "V2", "V3", "V4", "V5", "V6"
        ]
        fs = int(_fields.get("fs", 500))
    except Exception:
        lead_names = ["I", "II", "III", "aVR", "aVL", "aVF",
                      "V1", "V2", "V3", "V4", "V5", "V6"]
        fs = 500

    # ── XAI pipeline ─────────────────────────────────────────────────────────
    if shap_svc is None:
        # SHAP not available — return prediction only with a notice
        return {
            "prediction":     prediction_result,
            "explainability": {
                "method": "GradientSHAP",
                "error":  "XAI service unavailable (shap not installed or initialisation failed).",
            },
        }

    # Generate a stable record_id for heatmap file naming
    record_id = (hea_file.filename or "ecg").replace(".hea", "")[:32]

    try:
        from services.report_service import assemble_report
        report = assemble_report(
            x=x,
            prediction_result=prediction_result,
            shap_svc=shap_svc,
            lead_names=lead_names,
            record_id=record_id,
            sampling_rate=fs,
        )
    except Exception as exc:
        log.error(f"[predict-explain] XAI pipeline failed: {exc}", exc_info=True)
        # Graceful degradation — return prediction + error message
        return {
            "prediction":     prediction_result,
            "explainability": {
                "method": "GradientSHAP",
                "error":  f"XAI pipeline error: {exc}",
            },
        }

    log.info(
        f"[predict-explain] XAI complete in "
        f"{report['explainability']['xaiProcessingTime']}s"
    )
    return report
