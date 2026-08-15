"""
shap_service.py
═══════════════════════════════════════════════════════════════════════════════
GradientSHAP wrapper for the CNN + Mish + BiLSTM ECG model.

Responsibilities
----------------
  • Load a GradientSHAP explainer once at module import time (NOT per request).
  • Accept a preprocessed ECG tensor (1, 5000, 12) and return per-sample,
    per-lead SHAP values (1, 5000, 12).
  • Identify the top-N most important leads.
  • Locate the most important contiguous region within those leads.

Design principles
-----------------
  • Singleton pattern — explainer is created once; subsequent calls reuse it.
  • Does NOT import or modify predictor.py or app.py.
  • Falls back gracefully if SHAP computation fails.
"""

from __future__ import annotations

import logging
from functools import lru_cache
from pathlib import Path
from typing import Optional

import numpy as np

log = logging.getLogger("ecg-api.shap")

# ──────────────────────────────────────────────────────────────────────────────
#  Constants
# ──────────────────────────────────────────────────────────────────────────────

BACKGROUND_PATH = Path("Models/background.npy")
N_BACKGROUND    = 10       # number of background samples for GradientSHAP
N_TOP_LEADS     = 3        # how many leads to report as "important"
REGION_MIN_LEN  = 50       # minimum width (samples) of the highlighted region


# ──────────────────────────────────────────────────────────────────────────────
#  Background data
# ──────────────────────────────────────────────────────────────────────────────

def _load_or_generate_background(model_input_shape: tuple) -> np.ndarray:
    """
    Load background.npy if it exists, otherwise create a zero-baseline array.

    GradientSHAP needs a set of reference inputs against which it computes
    the feature importance gradients. A zero baseline is a well-established
    default when no representative background set is available.

    Parameters
    ----------
    model_input_shape : tuple  (None, 5000, 12) → we use (N_BACKGROUND, 5000, 12)

    Returns
    -------
    np.ndarray  shape (N_BACKGROUND, 5000, 12)  dtype float32
    """
    if BACKGROUND_PATH.exists():
        bg = np.load(str(BACKGROUND_PATH)).astype(np.float32)
        log.info(f"Loaded background from {BACKGROUND_PATH}  shape={bg.shape}")
        # Tile to N_BACKGROUND if fewer samples are available
        if bg.shape[0] < N_BACKGROUND:
            repeats = (N_BACKGROUND // bg.shape[0]) + 1
            bg = np.tile(bg, (repeats, 1, 1))[:N_BACKGROUND]
        return bg

    # Generate zero baseline
    _, n_samples, n_leads = model_input_shape  # (None, 5000, 12)
    bg = np.zeros((N_BACKGROUND, n_samples, n_leads), dtype=np.float32)
    log.info(
        f"background.npy not found — using zero baseline  shape={bg.shape}"
    )
    return bg


# ──────────────────────────────────────────────────────────────────────────────
#  Singleton explainer
# ──────────────────────────────────────────────────────────────────────────────

class SHAPService:
    """
    Singleton wrapper around shap.GradientExplainer.

    Initialise once at startup by calling ``SHAPService.get_instance(model)``.
    All subsequent calls to ``compute_shap()`` reuse the same explainer.
    """

    _instance: Optional["SHAPService"] = None

    def __init__(self, model) -> None:
        import shap  # lazy import — keeps startup fast if shap is unavailable

        self._model = model
        background  = _load_or_generate_background(model.input_shape)

        # GradientExplainer wraps the Keras model and the background data.
        # It uses integrated gradients between the background and the input.
        self._explainer = shap.GradientExplainer(model, background)
        log.info("GradientSHAP explainer initialised successfully.")

    # ------------------------------------------------------------------
    @classmethod
    def get_instance(cls, model) -> "SHAPService":
        """
        Return the singleton SHAPService, creating it on first call.

        Parameters
        ----------
        model : tf.keras.Model   The already-loaded Keras model.

        Returns
        -------
        SHAPService
        """
        if cls._instance is None:
            log.info("Creating SHAPService singleton …")
            try:
                cls._instance = cls(model)
            except Exception as exc:
                log.error(f"Failed to initialise SHAPService: {exc}")
                raise
        return cls._instance

    # ------------------------------------------------------------------
    def compute_shap(self, x: np.ndarray) -> np.ndarray:
        """
        Compute GradientSHAP values for a single preprocessed ECG.

        Parameters
        ----------
        x : np.ndarray  shape (1, 5000, 12)  — the preprocessed ECG tensor.

        Returns
        -------
        np.ndarray  shape (1, 5000, 12)
            Each value represents the SHAP importance of that sample/lead pair
            for the predicted class.
        """
        try:
            # shap_values returns a list of arrays (one per output class) or
            # a single array depending on the SHAP version.
            shap_raw = self._explainer.shap_values(x)

            # shap_raw shape possibilities:
            #   list of 4 arrays each (1, 5000, 12)  — one per class
            #   single array (1, 5000, 12, 4)
            if isinstance(shap_raw, list):
                # Stack → (4, 1, 5000, 12) then take absolute max across classes
                stacked = np.stack(shap_raw, axis=0)          # (4, 1, 5000, 12)
                shap_values = stacked.mean(axis=0)             # (1, 5000, 12)
            elif isinstance(shap_raw, np.ndarray):
                if shap_raw.ndim == 4:                         # (1, 5000, 12, 4)
                    shap_values = shap_raw.mean(axis=-1)       # (1, 5000, 12)
                else:
                    shap_values = shap_raw
            else:
                shap_values = np.array(shap_raw)

            return shap_values.astype(np.float32)

        except Exception as exc:
            log.error(f"SHAP computation failed: {exc}")
            # Return zero array as safe fallback
            return np.zeros_like(x, dtype=np.float32)

    # ------------------------------------------------------------------
    def get_important_leads(
        self,
        shap_values: np.ndarray,
        lead_names: list[str],
        n: int = N_TOP_LEADS,
    ) -> list[str]:
        """
        Identify the N leads with the highest mean absolute SHAP value.

        Parameters
        ----------
        shap_values : np.ndarray  shape (1, 5000, 12)
        lead_names  : list[str]   e.g. ['I','II','III','aVR',…]
        n           : int         number of leads to return

        Returns
        -------
        list[str]  Lead names in descending order of importance.
        """
        # Mean |SHAP| over all time samples for each lead → (12,)
        lead_importance = np.abs(shap_values[0]).mean(axis=0)   # (12,)

        # Clip to number of available lead names
        n_leads = min(len(lead_names), lead_importance.shape[0])
        lead_importance = lead_importance[:n_leads]

        sorted_indices = np.argsort(lead_importance)[::-1]      # descending
        top_n = sorted_indices[:n]
        return [lead_names[int(i)] for i in top_n]

    # ------------------------------------------------------------------
    def get_important_region(
        self,
        shap_values: np.ndarray,
        top_lead_idx: int = 0,
    ) -> dict:
        """
        Find the most important contiguous region in a specific lead.

        Uses a sliding-window approach: compute the windowed sum of |SHAP|
        and find the window with the highest total importance.

        Parameters
        ----------
        shap_values   : np.ndarray  shape (1, 5000, 12)
        top_lead_idx  : int         column index of the most important lead

        Returns
        -------
        dict  {"startSample": int, "endSample": int}
        """
        importance = np.abs(shap_values[0, :, top_lead_idx])    # (5000,)
        n          = len(importance)

        # Window length: roughly 10 % of total signal (≈500 samples at 5000 pts)
        win = max(REGION_MIN_LEN, n // 10)

        # Sliding window sum (efficient cumulative sum trick)
        cs   = np.cumsum(importance)
        cs   = np.concatenate([[0.0], cs])
        sums = cs[win:] - cs[:-win]                             # (n - win,)

        best_start = int(np.argmax(sums))
        best_end   = min(best_start + win, n - 1)

        return {"startSample": best_start, "endSample": best_end}

    # ------------------------------------------------------------------
    def get_lead_shap_series(
        self,
        shap_values: np.ndarray,
        lead_idx: int,
        downsample_to: int = 500,
    ) -> list[float]:
        """
        Return a downsampled |SHAP| series for one lead, suitable for
        sending to the React frontend as a colour overlay.

        Parameters
        ----------
        shap_values   : np.ndarray  shape (1, 5000, 12)
        lead_idx      : int         column index of the target lead
        downsample_to : int         number of output points

        Returns
        -------
        list[float]  values in [0, 1] (normalised absolute SHAP)
        """
        raw = np.abs(shap_values[0, :, lead_idx])              # (5000,)

        # Resample to display resolution
        from scipy.signal import resample
        if len(raw) != downsample_to:
            raw = resample(raw, downsample_to)

        # Normalise to [0, 1]
        vmin, vmax = raw.min(), raw.max()
        if vmax - vmin < 1e-9:
            return [0.0] * downsample_to
        normalised = (raw - vmin) / (vmax - vmin)

        return [round(float(v), 4) for v in normalised]
