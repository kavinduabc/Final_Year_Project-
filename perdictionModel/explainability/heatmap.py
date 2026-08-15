"""
heatmap.py
═══════════════════════════════════════════════════════════════════════════════
ECG heatmap generator — overlays SHAP importance on the patient's ECG signal.

Produces
--------
  • A high-resolution PNG (saved to static/explanations/)
  • A Base64-encoded PNG string for embedding in JSON responses
  • Annotations for R-peaks, P-wave peaks, T-wave peaks, and the SHAP
    region of interest

The output is patient-specific: it uses the actual uploaded ECG signal
and the computed SHAP values, NOT a generic template.

Design notes
------------
  • Uses matplotlib with a medical-style dark ECG paper background.
  • Renders the signal from the most important SHAP lead.
  • Colours the waveform area with a normalised SHAP heatmap.
  • Saves the file to disk and also returns a base64 string so the
    API can embed it without requiring a static file server to be running.
"""

from __future__ import annotations

import base64
import io
import logging
import uuid
from pathlib import Path
from typing import Optional

import numpy as np

log = logging.getLogger("ecg-api.heatmap")

# Directory for saved heatmaps
HEATMAP_DIR = Path("static/explanations")
HEATMAP_DIR.mkdir(parents=True, exist_ok=True)

# Display resolution: downsample for performance
DISPLAY_SAMPLES = 1000


# ──────────────────────────────────────────────────────────────────────────────
#  Public API
# ──────────────────────────────────────────────────────────────────────────────

def generate_heatmap(
    signal: np.ndarray,
    shap_values: np.ndarray,
    lead_names: list[str],
    top_lead: str,
    features: dict,
    important_region: dict,
    predicted_class: str,
    record_id: Optional[str] = None,
    sampling_rate: int = 500,
) -> dict:
    """
    Generate a patient-specific ECG heatmap with SHAP importance overlay.

    Parameters
    ----------
    signal           : np.ndarray  (5000, 12)  preprocessed ECG
    shap_values      : np.ndarray  (1, 5000, 12)
    lead_names       : list[str]
    top_lead         : str         name of the most important lead
    features         : dict        from feature_detector.detect_ecg_features()
    important_region : dict        {"startSample": int, "endSample": int}
    predicted_class  : str
    record_id        : str | None  used for filename; auto-generated if None
    sampling_rate    : int

    Returns
    -------
    dict with keys:
        heatmapUrl     : str   e.g. "/static/explanations/abc123.png"
        heatmapBase64  : str   PNG as Base64 for JSON embedding
        leadUsed       : str   lead name used for the heatmap
    """
    try:
        import matplotlib
        matplotlib.use("Agg")          # non-interactive backend (server safe)
        import matplotlib.pyplot as plt
        import matplotlib.colors as mcolors
        from matplotlib.collections import LineCollection
        from scipy.signal import resample as sp_resample
    except ImportError as exc:
        log.error(f"matplotlib not available: {exc}")
        return {"heatmapUrl": None, "heatmapBase64": None, "leadUsed": top_lead}

    # ── Prepare data ──────────────────────────────────────────────────────────
    if top_lead not in lead_names:
        top_lead = lead_names[0]

    lead_idx    = lead_names.index(top_lead)
    ecg_raw     = signal[:, lead_idx].astype(np.float64)       # (5000,)
    shap_raw    = np.abs(shap_values[0, :, lead_idx])           # (5000,)
    n_orig      = len(ecg_raw)

    # Downsample for display
    n_display   = DISPLAY_SAMPLES
    ecg_ds      = sp_resample(ecg_raw, n_display)
    shap_ds     = sp_resample(shap_raw, n_display)

    # Normalise SHAP to [0, 1]
    shap_min, shap_max = shap_ds.min(), shap_ds.max()
    if shap_max - shap_min < 1e-9:
        shap_norm = np.zeros_like(shap_ds)
    else:
        shap_norm = (shap_ds - shap_min) / (shap_max - shap_min)

    # Time axis (seconds)
    t = np.linspace(0, n_orig / sampling_rate, n_display)

    # Important region in display space
    reg_start_d = int(important_region.get("startSample", 0) / n_orig * n_display)
    reg_end_d   = int(important_region.get("endSample",   n_orig) / n_orig * n_display)
    reg_start_d = max(0, min(reg_start_d, n_display - 1))
    reg_end_d   = max(reg_start_d + 1, min(reg_end_d, n_display - 1))

    # ── Figure layout ─────────────────────────────────────────────────────────
    fig, ax = plt.subplots(figsize=(14, 4.5), dpi=120)
    fig.patch.set_facecolor("#0d1117")
    ax.set_facecolor("#0d1117")

    # ECG paper grid (dark theme)
    minor_spacing = 0.04   # 0.04 s ≈ 20 ms (small square)
    major_spacing = 0.20   # 0.20 s = 200 ms (large square)

    for xs in np.arange(0, t[-1], minor_spacing):
        ax.axvline(xs, color="#f8514915", linewidth=0.3)
    for xs in np.arange(0, t[-1], major_spacing):
        ax.axvline(xs, color="#f8514930", linewidth=0.6)

    y_range = ecg_ds.max() - ecg_ds.min()
    amp_step = max(0.5, round(y_range / 8, 1))
    for ys in np.arange(ecg_ds.min() - amp_step, ecg_ds.max() + amp_step, amp_step):
        ax.axhline(ys, color="#f8514915", linewidth=0.3)
    for ys in np.arange(ecg_ds.min() - amp_step, ecg_ds.max() + amp_step, amp_step * 4):
        ax.axhline(ys, color="#f8514930", linewidth=0.6)

    # ── SHAP colour overlay (fill between ECG line and baseline) ──────────────
    # We draw coloured vertical strips behind the waveform
    shap_cmap = plt.cm.RdYlGn_r      # red = high importance, green = low

    # Use LineCollection to colour the waveform by SHAP value
    pts   = np.array([t, ecg_ds]).T.reshape(-1, 1, 2)
    segs  = np.concatenate([pts[:-1], pts[1:]], axis=1)
    lc    = LineCollection(segs, cmap=shap_cmap, norm=plt.Normalize(0, 1))
    lc.set_array(shap_norm[:-1])
    lc.set_linewidth(2.2)
    ax.add_collection(lc)

    # Fill under the curve with low-opacity SHAP gradient
    for i in range(n_display - 1):
        alpha  = float(shap_norm[i]) * 0.35
        colour = shap_cmap(float(shap_norm[i]))
        ax.fill_between(
            t[i:i+2], ecg_ds[i:i+2], ecg_ds.min() - amp_step * 0.5,
            color=colour[:3], alpha=alpha,
        )

    # ── Highlight most important region ───────────────────────────────────────
    ax.axvspan(
        t[reg_start_d], t[reg_end_d],
        alpha=0.15, color="#2f81f7",
        label="SHAP focus region",
    )
    ax.axvline(t[reg_start_d], color="#2f81f7", linewidth=1.0, linestyle="--", alpha=0.6)
    ax.axvline(t[reg_end_d],   color="#2f81f7", linewidth=1.0, linestyle="--", alpha=0.6)

    # ── Wave annotations ──────────────────────────────────────────────────────
    _annotate_peaks(ax, t, ecg_ds, features.get("rPeaks", []),
                    n_orig, n_display, color="#3fb950", marker="^", label="R", size=5)
    _annotate_peaks(ax, t, ecg_ds, features.get("pPeaks", []),
                    n_orig, n_display, color="#2f81f7", marker="o", label="P", size=4)
    _annotate_peaks(ax, t, ecg_ds, features.get("tPeaks", []),
                    n_orig, n_display, color="#e3b341", marker="s", label="T", size=4)

    # ── Colorbar ──────────────────────────────────────────────────────────────
    sm = plt.cm.ScalarMappable(cmap=shap_cmap, norm=plt.Normalize(0, 1))
    sm.set_array([])
    cbar = plt.colorbar(sm, ax=ax, fraction=0.018, pad=0.01)
    cbar.set_label("SHAP Importance", color="#8b949e", fontsize=8)
    cbar.ax.yaxis.set_tick_params(color="#8b949e", labelsize=7)
    plt.setp(cbar.ax.yaxis.get_ticklabels(), color="#8b949e")
    cbar.set_ticks([0, 0.5, 1])
    cbar.set_ticklabels(["Low", "Med", "High"])

    # ── Axes styling ──────────────────────────────────────────────────────────
    ax.set_xlim(t[0], t[-1])
    ax.set_ylim(ecg_ds.min() - amp_step * 0.8, ecg_ds.max() + amp_step * 0.8)
    ax.set_xlabel("Time (s)", color="#8b949e", fontsize=9)
    ax.set_ylabel("Amplitude (normalised mV)", color="#8b949e", fontsize=9)
    ax.tick_params(colors="#8b949e", labelsize=8)
    for spine in ax.spines.values():
        spine.set_edgecolor("#21262d")

    short_class = predicted_class.split("(")[-1].replace(")", "").strip()
    ax.set_title(
        f"ECG Heatmap — Lead {top_lead}  |  AI Prediction: {predicted_class}",
        color="#e6edf3", fontsize=10, fontweight="bold", pad=8,
    )

    legend = ax.legend(
        loc="upper right", fontsize=7, framealpha=0.3,
        labelcolor="#e6edf3", facecolor="#161b22", edgecolor="#30363d",
    )

    plt.tight_layout(pad=0.6)

    # ── Save to disk ──────────────────────────────────────────────────────────
    if record_id is None:
        record_id = uuid.uuid4().hex[:12]

    filename  = f"{record_id}.png"
    save_path = HEATMAP_DIR / filename

    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=120, facecolor=fig.get_facecolor())
    buf.seek(0)

    # Write to disk
    with open(save_path, "wb") as f:
        f.write(buf.getvalue())

    # Base64 for JSON embedding
    b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
    plt.close(fig)

    heatmap_url = f"/static/explanations/{filename}"
    log.info(f"Heatmap saved → {save_path}")

    return {
        "heatmapUrl":    heatmap_url,
        "heatmapBase64": f"data:image/png;base64,{b64}",
        "leadUsed":      top_lead,
    }


# ──────────────────────────────────────────────────────────────────────────────
#  Helper
# ──────────────────────────────────────────────────────────────────────────────

def _annotate_peaks(
    ax,
    t: np.ndarray,
    ecg_ds: np.ndarray,
    peak_indices: list[int],
    n_orig: int,
    n_display: int,
    color: str,
    marker: str,
    label: str,
    size: int = 5,
):
    """
    Plot markers at detected ECG wave peaks.

    Converts original-space sample indices to display-space and renders
    small scatter markers at the corresponding (time, amplitude) positions.
    """
    if not peak_indices:
        return

    # Scale indices from original space to display space
    ds_indices = [int(p / n_orig * n_display) for p in peak_indices]
    ds_indices = [min(max(i, 0), n_display - 1) for i in ds_indices]

    # Only annotate first 12 beats to avoid clutter
    ds_indices = ds_indices[:12]

    ax.scatter(
        [t[i] for i in ds_indices],
        [ecg_ds[i] for i in ds_indices],
        color=color, marker=marker, s=size ** 2,
        zorder=5, label=label, alpha=0.85,
    )
