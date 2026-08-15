"""
feature_detector.py
═══════════════════════════════════════════════════════════════════════════════
ECG waveform feature detection using NeuroKit2.

Detects
-------
  P wave, Q wave, R peak, S wave, T wave, ST segment bounds,
  QRS duration, QT interval, RR interval.

Operates on the preprocessed (normalised) ECG signal from the model pipeline.
Uses Lead II as the primary detection lead (most reliable for rhythm analysis).
Falls back gracefully to Lead I, then to any available lead if II is missing.

Design principles
-----------------
  • Pure function — no global state, fully reusable.
  • Returns a typed dict so downstream services can rely on fixed keys.
  • All exceptions are caught and logged; callers always receive a valid result.
"""

from __future__ import annotations

import logging
from typing import Optional

import numpy as np

log = logging.getLogger("ecg-api.features")

# Lead preference order for primary detection
_PRIMARY_LEADS = ["II", "I", "V2", "V1"]

# ──────────────────────────────────────────────────────────────────────────────
#  Public API
# ──────────────────────────────────────────────────────────────────────────────

def detect_ecg_features(
    signal: np.ndarray,
    lead_names: list[str],
    sampling_rate: int = 500,
) -> dict:
    """
    Run NeuroKit2 ECG processing on the best available lead and return
    a structured feature dictionary.

    Parameters
    ----------
    signal        : np.ndarray  shape (5000, 12) — preprocessed (z-score) ECG
    lead_names    : list[str]   names matching signal columns
    sampling_rate : int         Hz — default 500

    Returns
    -------
    dict with keys:
        detectionLead     : str      name of the lead used for detection
        rPeaks            : list[int]  sample indices of R peaks
        pPeaks            : list[int]  sample indices of P wave peaks
        tPeaks            : list[int]  sample indices of T wave peaks
        qPoints           : list[int]  Q-wave sample indices
        sPoints           : list[int]  S-wave sample indices
        stStart           : list[int]  ST segment start per beat
        stEnd             : list[int]  ST segment end per beat
        heartRateBpm      : Optional[float]
        rrIntervalMs      : Optional[float]  mean RR interval in ms
        qrsDurationMs     : Optional[float]  mean QRS duration in ms
        qtIntervalMs      : Optional[float]  mean QT interval in ms
        detectionSuccess  : bool
        detectionError    : Optional[str]
    """
    # Choose the best detection lead
    chosen_lead, lead_signal = _pick_lead(signal, lead_names)

    if lead_signal is None:
        return _empty_features(error="No usable lead found in the signal.")

    try:
        return _run_neurokit(lead_signal, chosen_lead, sampling_rate)
    except ImportError:
        # NeuroKit2 not installed — return empty features with a helpful note
        return _empty_features(
            error="NeuroKit2 not installed. Run: pip install neurokit2"
        )
    except Exception as exc:
        log.warning(f"NeuroKit2 detection failed on lead {chosen_lead}: {exc}")
        return _empty_features(
            error=str(exc),
            detection_lead=chosen_lead,
        )


# ──────────────────────────────────────────────────────────────────────────────
#  Internal helpers
# ──────────────────────────────────────────────────────────────────────────────

def _pick_lead(
    signal: np.ndarray,
    lead_names: list[str],
) -> tuple[str, Optional[np.ndarray]]:
    """
    Select the most suitable lead for ECG feature detection.

    Preference order: II → I → V2 → V1 → first available.

    Returns
    -------
    (lead_name, 1-D signal array) or (None, None) if signal is empty.
    """
    for preferred in _PRIMARY_LEADS:
        if preferred in lead_names:
            idx = lead_names.index(preferred)
            return preferred, signal[:, idx].astype(np.float64)

    # Fallback: use the first column
    if signal.shape[1] > 0:
        return lead_names[0], signal[:, 0].astype(np.float64)

    return None, None


def _run_neurokit(
    lead_signal: np.ndarray,
    lead_name: str,
    sampling_rate: int,
) -> dict:
    """
    Run the full NeuroKit2 ECG pipeline and extract wave indices.

    NeuroKit2 returns a DataFrame of booleans/NaNs indicating the position
    of each ECG waveform component.  We convert these to integer sample lists.

    Parameters
    ----------
    lead_signal   : np.ndarray  1-D float64 signal
    lead_name     : str
    sampling_rate : int

    Returns
    -------
    dict (see detect_ecg_features docstring for keys)
    """
    import neurokit2 as nk

    # Clean the signal (bandpass filter + powerline removal)
    cleaned = nk.ecg_clean(lead_signal, sampling_rate=sampling_rate)

    # Find R peaks (Engelse-Zeelenberg algorithm — robust on normalised ECG)
    _, rpeaks_dict = nk.ecg_peaks(
        cleaned, sampling_rate=sampling_rate, method="engzee2012"
    )
    r_indices = rpeaks_dict.get("ECG_R_Peaks", np.array([])).tolist()

    if len(r_indices) < 2:
        return _empty_features(
            detection_lead=lead_name,
            error="Too few R peaks detected — signal may be too short or noisy.",
        )

    # Full waveform delineation (P, Q, R, S, T peaks + boundaries)
    _, waves_peak = nk.ecg_delineate(
        cleaned,
        rpeaks_dict,
        sampling_rate=sampling_rate,
        method="peak",
    )

    def _to_int_list(arr) -> list[int]:
        """Convert NaN-padded numpy arrays to clean integer lists."""
        if arr is None:
            return []
        return [int(v) for v in arr if not np.isnan(v)]

    p_peaks = _to_int_list(waves_peak.get("ECG_P_Peaks"))
    t_peaks = _to_int_list(waves_peak.get("ECG_T_Peaks"))
    q_points = _to_int_list(waves_peak.get("ECG_Q_Peaks"))
    s_points = _to_int_list(waves_peak.get("ECG_S_Peaks"))
    p_offsets = _to_int_list(waves_peak.get("ECG_P_Offsets"))
    t_onsets  = _to_int_list(waves_peak.get("ECG_T_Onsets"))

    # ── Interval calculations ────────────────────────────────────────────────
    r_arr = np.array(r_indices)
    rr_intervals_ms = np.diff(r_arr) / sampling_rate * 1000.0  # ms
    mean_rr_ms = float(rr_intervals_ms.mean()) if len(rr_intervals_ms) > 0 else None
    hr_bpm     = round(60_000.0 / mean_rr_ms, 1) if mean_rr_ms else None

    # QRS duration: S – Q for each beat
    qrs_ms = _calc_interval_ms(q_points, s_points, sampling_rate)

    # QT interval: T offset – Q onset (approximated by Q-peak to T-peak)
    qt_ms = _calc_interval_ms(q_points, t_peaks, sampling_rate)

    # ST segment: from S wave to T onset
    st_start = s_points
    st_end   = t_onsets if t_onsets else t_peaks

    log.info(
        f"Features detected on lead {lead_name}: "
        f"R={len(r_indices)} beats | HR≈{hr_bpm} bpm | "
        f"QRS≈{qrs_ms} ms | QT≈{qt_ms} ms"
    )

    return {
        "detectionLead":   lead_name,
        "rPeaks":          r_indices,
        "pPeaks":          p_peaks,
        "tPeaks":          t_peaks,
        "qPoints":         q_points,
        "sPoints":         s_points,
        "stStart":         st_start,
        "stEnd":           st_end,
        "heartRateBpm":    hr_bpm,
        "rrIntervalMs":    round(mean_rr_ms, 1) if mean_rr_ms else None,
        "qrsDurationMs":   round(qrs_ms, 1) if qrs_ms is not None else None,
        "qtIntervalMs":    round(qt_ms, 1) if qt_ms is not None else None,
        "detectionSuccess": True,
        "detectionError":   None,
    }


def _calc_interval_ms(
    start_points: list[int],
    end_points: list[int],
    fs: int,
) -> Optional[float]:
    """
    Calculate mean interval in milliseconds between two sets of wave points.

    Parameters
    ----------
    start_points : list[int]  start sample indices (e.g. Q points)
    end_points   : list[int]  end sample indices (e.g. S points)
    fs           : int        sampling rate in Hz

    Returns
    -------
    float  mean interval in ms, or None if insufficient data.
    """
    if not start_points or not end_points:
        return None

    min_len = min(len(start_points), len(end_points))
    if min_len == 0:
        return None

    intervals = [
        (end_points[i] - start_points[i]) / fs * 1000.0
        for i in range(min_len)
        if end_points[i] > start_points[i]
    ]

    return float(np.mean(intervals)) if intervals else None


def _empty_features(
    error: str = "",
    detection_lead: str = "N/A",
) -> dict:
    """Return a safe empty feature dict when detection fails."""
    return {
        "detectionLead":    detection_lead,
        "rPeaks":           [],
        "pPeaks":           [],
        "tPeaks":           [],
        "qPoints":          [],
        "sPoints":          [],
        "stStart":          [],
        "stEnd":            [],
        "heartRateBpm":     None,
        "rrIntervalMs":     None,
        "qrsDurationMs":    None,
        "qtIntervalMs":     None,
        "detectionSuccess": False,
        "detectionError":   error,
    }
