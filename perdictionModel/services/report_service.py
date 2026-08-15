"""
report_service.py
═══════════════════════════════════════════════════════════════════════════════
Assembles the final XAI JSON response from all pipeline outputs.

This is the orchestrator layer — it calls every XAI service in order and
combines their outputs into a single, clean response dict ready for the
FastAPI endpoint to return to the client.

Data flow
---------
    preprocessed tensor (1, 5000, 12)
        │
        ├─ model.predict()              → prediction result (done externally)
        ├─ SHAPService.compute_shap()   → shap_values (1, 5000, 12)
        ├─ detect_ecg_features()        → wave positions + intervals
        ├─ apply_rules()                → findings + explanation text
        ├─ generate_heatmap()           → PNG + base64
        ├─ prepare_visualization_data() → downsampled JSON for frontend
        └─ assemble_report()            → final response dict

Dependency injection
--------------------
  ``assemble_report()`` accepts the already-loaded ``shap_service`` instance
  and the model as parameters, keeping this module stateless and testable.
"""

from __future__ import annotations

import logging
import time
from typing import Optional

import numpy as np

log = logging.getLogger("ecg-api.report")

# Default lead names (PTB-XL order)
DEFAULT_LEADS = ["I", "II", "III", "aVR", "aVL", "aVF",
                 "V1", "V2", "V3", "V4", "V5", "V6"]


# ──────────────────────────────────────────────────────────────────────────────
#  Public API
# ──────────────────────────────────────────────────────────────────────────────

def assemble_report(
    *,
    x: np.ndarray,
    prediction_result: dict,
    shap_svc,
    lead_names: Optional[list[str]] = None,
    record_id: Optional[str] = None,
    sampling_rate: int = 500,
) -> dict:
    """
    Run the complete XAI pipeline and return the combined prediction +
    explainability JSON response.

    Parameters
    ----------
    x                 : np.ndarray  (1, 5000, 12) — preprocessed ECG tensor
    prediction_result : dict        output from the existing /predict logic
    shap_svc          : SHAPService singleton instance
    lead_names        : list[str]   optional lead names from WFDB fields
    record_id         : str | None  used to name the heatmap PNG
    sampling_rate     : int

    Returns
    -------
    dict  structured response ready to return from the FastAPI endpoint.
    """
    t_start = time.perf_counter()

    if lead_names is None or len(lead_names) < 1:
        lead_names = DEFAULT_LEADS

    # Raw signal without batch dimension: (5000, 12)
    signal = x[0]

    predicted_class = prediction_result.get("disease", "Unknown")

    # ──────────────────────────────────────────────────────────────────────────
    # Step 1 — GradientSHAP
    # ──────────────────────────────────────────────────────────────────────────
    log.info("Step 1/5 — Computing SHAP values …")
    shap_values = shap_svc.compute_shap(x)                    # (1, 5000, 12)

    important_leads  = shap_svc.get_important_leads(shap_values, lead_names)
    top_lead_idx     = lead_names.index(important_leads[0]) if important_leads else 0
    important_region = shap_svc.get_important_region(shap_values, top_lead_idx)

    log.info(
        f"SHAP done | top leads={important_leads} | "
        f"region={important_region}"
    )

    # ──────────────────────────────────────────────────────────────────────────
    # Step 2 — ECG feature detection
    # ──────────────────────────────────────────────────────────────────────────
    log.info("Step 2/5 — Detecting ECG features …")
    from explainability.feature_detector import detect_ecg_features
    features = detect_ecg_features(signal, lead_names, sampling_rate)
    log.info(
        f"Features: success={features['detectionSuccess']}  "
        f"R-peaks={len(features['rPeaks'])}  "
        f"HR={features['heartRateBpm']} bpm"
    )

    # ──────────────────────────────────────────────────────────────────────────
    # Step 3 — Clinical rules
    # ──────────────────────────────────────────────────────────────────────────
    log.info("Step 3/5 — Applying clinical rules …")
    from explainability.clinical_rules import apply_rules
    clinical = apply_rules(
        predicted_class=predicted_class,
        features=features,
        important_leads=important_leads,
        shap_values=shap_values,
        signal=signal,
        lead_names=lead_names,
    )
    log.info(f"Findings: {clinical['detectedFeatures']}")

    # ──────────────────────────────────────────────────────────────────────────
    # Step 4 — Heatmap generation
    # ──────────────────────────────────────────────────────────────────────────
    log.info("Step 4/5 — Generating ECG heatmap …")
    from explainability.heatmap import generate_heatmap
    heatmap = generate_heatmap(
        signal=signal,
        shap_values=shap_values,
        lead_names=lead_names,
        top_lead=important_leads[0] if important_leads else lead_names[0],
        features=features,
        important_region=important_region,
        predicted_class=predicted_class,
        record_id=record_id,
        sampling_rate=sampling_rate,
    )

    # ──────────────────────────────────────────────────────────────────────────
    # Step 5 — Visualization data for React
    # ──────────────────────────────────────────────────────────────────────────
    log.info("Step 5/5 — Preparing frontend visualization data …")
    from explainability.visualization import prepare_visualization_data
    viz_data = prepare_visualization_data(
        signal=signal,
        shap_values=shap_values,
        lead_names=lead_names,
        important_leads=important_leads,
        important_region=important_region,
        sampling_rate=sampling_rate,
    )

    elapsed = round(time.perf_counter() - t_start, 3)
    log.info(f"XAI pipeline complete in {elapsed}s")

    # ──────────────────────────────────────────────────────────────────────────
    # Assemble final response
    # ──────────────────────────────────────────────────────────────────────────
    return {
        "prediction": {
            "disease":        prediction_result.get("disease"),
            "description":    prediction_result.get("description"),
            "confidence":     prediction_result.get("confidence"),
            "probabilities":  prediction_result.get("probabilities"),
            "rawOutput":      prediction_result.get("rawOutput"),
            "processingTime": prediction_result.get("processingTime"),
            "modelName":      prediction_result.get("modelName"),
            "modelVersion":   prediction_result.get("modelVersion"),
        },
        "explainability": {
            "method":          "GradientSHAP",
            "xaiProcessingTime": elapsed,

            # Lead importance
            "importantLeads":  important_leads,

            # Most important region in original 5000-sample space
            "importantRegion": important_region,

            # ECG features
            "detectedFeatures":    clinical["detectedFeatures"],
            "clinicalExplanation": clinical["clinicalExplanation"],

            # Intervals (for the measurements panel)
            "measurements": {
                "heartRateBpm":    features.get("heartRateBpm"),
                "rrIntervalMs":    features.get("rrIntervalMs"),
                "qrsDurationMs":   features.get("qrsDurationMs"),
                "qtIntervalMs":    features.get("qtIntervalMs"),
                "detectionLead":   features.get("detectionLead"),
                "detectionSuccess":features.get("detectionSuccess"),
            },

            # Heatmap
            "heatmapUrl":    heatmap.get("heatmapUrl"),
            "heatmapBase64": heatmap.get("heatmapBase64"),
            "heatmapLead":   heatmap.get("leadUsed"),

            # Frontend visualisation data
            "visualizationData": viz_data,
        },
    }
