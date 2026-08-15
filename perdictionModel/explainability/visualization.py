"""
visualization.py
═══════════════════════════════════════════════════════════════════════════════
Prepares JSON-serialisable signal and SHAP data for the React frontend.

Responsibilities
----------------
  • Downsample the 12-lead ECG signal to a frontend-friendly resolution.
  • For each important lead, attach the normalised |SHAP| overlay series.
  • Return a clean dict that the frontend ECGChart component can consume
    directly to render the signal + colour overlay without any further
    processing.

Separation of concerns
-----------------------
  This module is purely about data serialisation — it does NOT perform
  any scientific computation.  SHAP values and detected features must
  already be computed before calling ``prepare_visualization_data()``.
"""

from __future__ import annotations

import logging
from typing import Optional

import numpy as np

log = logging.getLogger("ecg-api.viz")

DISPLAY_SAMPLES = 500   # points per lead sent to the frontend


# ──────────────────────────────────────────────────────────────────────────────
#  Public API
# ──────────────────────────────────────────────────────────────────────────────

def prepare_visualization_data(
    signal: np.ndarray,
    shap_values: np.ndarray,
    lead_names: list[str],
    important_leads: list[str],
    important_region: dict,
    sampling_rate: int = 500,
    display_samples: int = DISPLAY_SAMPLES,
) -> dict:
    """
    Build the ``visualizationData`` block returned inside the XAI JSON response.

    Parameters
    ----------
    signal           : np.ndarray  (5000, 12) preprocessed ECG
    shap_values      : np.ndarray  (1, 5000, 12)
    lead_names       : list[str]
    important_leads  : list[str]   top-N leads by SHAP importance
    important_region : dict        {"startSample": int, "endSample": int}
    sampling_rate    : int
    display_samples  : int         output resolution per lead

    Returns
    -------
    dict with keys:
        samplingRate     : int
        displaySamples   : int
        durationSeconds  : float
        leadNames        : list[str]
        ecgSignal        : dict[str → list[float]]   signal per lead
        shapOverlay      : dict[str → list[float]]   |SHAP| per lead (0–1)
        importantRegion  : dict  scaled to display resolution
    """
    from scipy.signal import resample as sp_resample

    n_orig = signal.shape[0]

    # Scaling factors
    scale = display_samples / n_orig

    # Scaled important region for the frontend
    reg_start = int(important_region.get("startSample", 0) * scale)
    reg_end   = int(important_region.get("endSample",   n_orig) * scale)
    reg_start = max(0, min(reg_start, display_samples - 1))
    reg_end   = max(reg_start + 1, min(reg_end, display_samples - 1))

    ecg_signal:   dict[str, list[float]] = {}
    shap_overlay: dict[str, list[float]] = {}

    # Build per-lead arrays
    for i, name in enumerate(lead_names[:12]):
        # ECG signal — downsample + round
        raw      = signal[:, i].astype(np.float64)
        ds_ecg   = sp_resample(raw, display_samples)
        ecg_signal[name] = [round(float(v), 4) for v in ds_ecg]

        # SHAP overlay — only for important leads (saves bandwidth)
        if name in important_leads:
            raw_shap = np.abs(shap_values[0, :, i])
            ds_shap  = sp_resample(raw_shap, display_samples)
            # Normalise to [0, 1]
            vmin, vmax = ds_shap.min(), ds_shap.max()
            if vmax - vmin > 1e-9:
                ds_shap = (ds_shap - vmin) / (vmax - vmin)
            else:
                ds_shap = np.zeros(display_samples)
            shap_overlay[name] = [round(float(v), 4) for v in ds_shap]

    duration_s = round(n_orig / sampling_rate, 2)

    return {
        "samplingRate":    sampling_rate,
        "displaySamples":  display_samples,
        "durationSeconds": duration_s,
        "leadNames":       lead_names[:12],
        "ecgSignal":       ecg_signal,
        "shapOverlay":     shap_overlay,
        "importantRegion": {
            "startSample": reg_start,
            "endSample":   reg_end,
        },
    }
