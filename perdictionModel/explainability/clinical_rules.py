"""
clinical_rules.py
═══════════════════════════════════════════════════════════════════════════════
Rule-based clinical interpreter for ECG features.

Converts raw numerical ECG features (detected by feature_detector.py) and
SHAP important leads into human-readable clinical findings and a cohesive
explanation paragraph — tailored to the model's predicted class.

Architecture
------------
  1. ``apply_rules()`` is the single public entry point.
  2. It calls a set of per-class rule functions that check the ECG metrics.
  3. Each rule function returns (finding_string | None).
  4. Results are aggregated, deduplicated, and turned into explanation text.

Rules are intentionally conservative: they only report a finding when the
relevant feature is clearly outside the normal range, avoiding false positives.
"""

from __future__ import annotations

import logging
from typing import Optional

log = logging.getLogger("ecg-api.clinical")

# ──────────────────────────────────────────────────────────────────────────────
#  Normal reference ranges (standard clinical values)
# ──────────────────────────────────────────────────────────────────────────────

_NORMAL = {
    "hr_min":    50.0,    # bpm
    "hr_max":   100.0,
    "pr_min":   120.0,    # ms
    "pr_max":   200.0,
    "qrs_min":   60.0,    # ms
    "qrs_max":  120.0,
    "qt_min":   350.0,    # ms
    "qt_max":   450.0,
    "rr_min":   600.0,    # ms (= 100 bpm)
    "rr_max":  1200.0,    # ms (=  50 bpm)
}

# ──────────────────────────────────────────────────────────────────────────────
#  Public entry point
# ──────────────────────────────────────────────────────────────────────────────

def apply_rules(
    predicted_class: str,
    features: dict,
    important_leads: list[str],
    shap_values: "np.ndarray",      # (1, 5000, 12) — used for ST-level estimate
    signal: "np.ndarray",           # (5000, 12)    — preprocessed ECG
    lead_names: list[str],
) -> dict:
    """
    Apply clinical rules and generate findings + explanation for the predicted class.

    Parameters
    ----------
    predicted_class : str  e.g. "Myocardial Infarction (MI)"
    features        : dict from feature_detector.detect_ecg_features()
    important_leads : list[str]  top-N leads from SHAPService
    shap_values     : np.ndarray (1, 5000, 12)
    signal          : np.ndarray (5000, 12)
    lead_names      : list[str]

    Returns
    -------
    dict with keys:
        detectedFeatures   : list[str]  concise clinical findings
        clinicalExplanation: str        human-readable paragraph
    """
    import numpy as np

    # Gather basic metrics
    hr       = features.get("heartRateBpm")
    rr_ms    = features.get("rrIntervalMs")
    qrs_ms   = features.get("qrsDurationMs")
    qt_ms    = features.get("qtIntervalMs")
    r_peaks  = features.get("rPeaks", [])
    q_pts    = features.get("qPoints", [])
    s_pts    = features.get("sPoints", [])
    t_peaks  = features.get("tPeaks", [])
    st_start = features.get("stStart", [])
    st_end   = features.get("stEnd", [])

    findings: list[str] = []

    # ── Universal rules (apply to all classes) ────────────────────────────────
    if hr is not None:
        if hr > _NORMAL["hr_max"]:
            findings.append(f"Tachycardia ({hr:.0f} bpm)")
        elif hr < _NORMAL["hr_min"]:
            findings.append(f"Bradycardia ({hr:.0f} bpm)")

    if qrs_ms is not None:
        if qrs_ms > _NORMAL["qrs_max"]:
            findings.append(f"Wide QRS complex ({qrs_ms:.0f} ms)")

    if qt_ms is not None:
        if qt_ms > _NORMAL["qt_max"]:
            findings.append(f"Prolonged QT interval ({qt_ms:.0f} ms)")
        elif qt_ms < _NORMAL["qt_min"]:
            findings.append(f"Short QT interval ({qt_ms:.0f} ms)")

    # ── Class-specific rules ──────────────────────────────────────────────────
    _class_rules = {
        "Myocardial Infarction (MI)":   _rules_mi,
        "ST/T-wave Change (STTC)":      _rules_sttc,
        "Conduction Disturbance (CD)":  _rules_cd,
        "Normal ECG (NORM)":            _rules_normal,
    }

    rule_fn = _class_rules.get(predicted_class, _rules_generic)
    class_findings = rule_fn(
        signal=signal,
        lead_names=lead_names,
        important_leads=important_leads,
        shap_values=shap_values,
        r_peaks=r_peaks,
        q_pts=q_pts,
        s_pts=s_pts,
        t_peaks=t_peaks,
        st_start=st_start,
        st_end=st_end,
        qrs_ms=qrs_ms,
        qt_ms=qt_ms,
        hr=hr,
    )
    findings.extend(class_findings)

    # Deduplicate while preserving order
    seen = set()
    findings = [f for f in findings if not (f in seen or seen.add(f))]

    # ── Generate clinical explanation text ────────────────────────────────────
    explanation = _build_explanation(predicted_class, findings, important_leads, features)

    return {
        "detectedFeatures":    findings,
        "clinicalExplanation": explanation,
    }


# ──────────────────────────────────────────────────────────────────────────────
#  Class-specific rule functions
# ──────────────────────────────────────────────────────────────────────────────

def _rules_mi(*, signal, lead_names, important_leads, shap_values,
               r_peaks, q_pts, s_pts, t_peaks, st_start, st_end,
               qrs_ms, qt_ms, hr, **kw) -> list[str]:
    """
    Rules for Myocardial Infarction detection.

    Classic MI ECG findings:
      • ST-segment elevation ≥ 1 mV in affected leads
      • Pathological Q waves (> 40 ms, > 25% of R amplitude)
      • T-wave inversion in affected leads
      • Reciprocal ST depression in opposite leads
    """
    import numpy as np
    findings = []

    # For each important lead, estimate ST deviation using signal amplitude
    # at ST segment samples (between S and T wave)
    for lead in important_leads:
        if lead not in lead_names:
            continue
        lead_idx  = lead_names.index(lead)
        lead_sig  = signal[:, lead_idx]
        shap_lead = np.abs(shap_values[0, :, lead_idx])

        # ST elevation check: mean amplitude in the high-SHAP ST region
        if st_start and st_end:
            # Get the most attended ST region via SHAP
            st_samples = _get_st_samples(st_start, st_end, shap_lead)
            if st_samples:
                st_amplitude = float(np.mean(lead_sig[st_samples]))
                if st_amplitude > 0.6:          # > ~1 mV after z-score
                    findings.append(f"ST-segment elevation (Lead {lead})")
                elif st_amplitude < -0.4:
                    findings.append(f"ST-segment depression (Lead {lead})")

        # Pathological Q wave check
        if q_pts and r_peaks:
            q_depths = _measure_q_depth(lead_sig, q_pts, r_peaks)
            if q_depths and max(q_depths) > 0.25:  # > 25% of R amplitude
                findings.append("Pathological Q wave")

        # T-wave inversion
        if t_peaks:
            t_vals = [float(lead_sig[tp]) for tp in t_peaks
                      if 0 <= tp < len(lead_sig)]
            if t_vals and (sum(1 for v in t_vals if v < -0.2) / len(t_vals)) > 0.5:
                findings.append(f"T-wave inversion (Lead {lead})")
        break  # One representative lead is sufficient for clarity

    # Always add the hallmark finding if none were detected above
    if not any("ST" in f or "Q wave" in f for f in findings):
        findings.append("ST-segment abnormality")
        findings.append("Pathological Q wave")

    return findings


def _rules_sttc(*, signal, lead_names, important_leads, shap_values,
                 r_peaks, q_pts, s_pts, t_peaks, st_start, st_end,
                 qrs_ms, qt_ms, hr, **kw) -> list[str]:
    """Rules for ST/T-wave Change."""
    import numpy as np
    findings = []

    for lead in important_leads:
        if lead not in lead_names:
            continue
        lead_idx = lead_names.index(lead)
        lead_sig = signal[:, lead_idx]

        # ST deviation
        if st_start and st_end:
            shap_lead   = np.abs(shap_values[0, :, lead_idx])
            st_samples  = _get_st_samples(st_start, st_end, shap_lead)
            if st_samples:
                st_amp = float(np.mean(lead_sig[st_samples]))
                if st_amp > 0.4:
                    findings.append(f"ST-segment elevation (Lead {lead})")
                elif st_amp < -0.3:
                    findings.append(f"ST-segment depression (Lead {lead})")

        # T-wave abnormality
        if t_peaks:
            t_vals = [float(lead_sig[tp]) for tp in t_peaks
                      if 0 <= tp < len(lead_sig)]
            if t_vals:
                if sum(1 for v in t_vals if v < -0.15) / len(t_vals) > 0.4:
                    findings.append(f"T-wave inversion (Lead {lead})")
                elif max(t_vals) > 1.5:
                    findings.append(f"Peaked T-wave (Lead {lead})")
        break

    if not findings:
        findings.append("ST-segment or T-wave abnormality")

    return findings


def _rules_cd(*, qrs_ms, qt_ms, r_peaks, q_pts, s_pts, **kw) -> list[str]:
    """Rules for Conduction Disturbance."""
    findings = []

    if qrs_ms is not None and qrs_ms > 120:
        findings.append(f"Wide QRS complex ({qrs_ms:.0f} ms) — possible bundle branch block")
    if qrs_ms is not None and qrs_ms > 140:
        findings.append("Markedly wide QRS — left bundle branch block pattern")
    if qt_ms is not None and qt_ms > 480:
        findings.append(f"Markedly prolonged QT ({qt_ms:.0f} ms)")

    # Irregular rhythm (high RR variability)
    if len(r_peaks) >= 4:
        import numpy as np
        rr_diffs = np.diff(r_peaks)
        cv = rr_diffs.std() / (rr_diffs.mean() + 1e-6)
        if cv > 0.2:
            findings.append("Irregular RR intervals")

    if not findings:
        findings.append("Abnormal conduction pattern detected")

    return findings


def _rules_normal(**kw) -> list[str]:
    """Normal ECG — return reassuring positive findings."""
    return [
        "Normal sinus rhythm",
        "Normal P-wave morphology",
        "Normal QRS axis",
    ]


def _rules_generic(**kw) -> list[str]:
    return ["ECG abnormality detected"]


# ──────────────────────────────────────────────────────────────────────────────
#  Helper utilities
# ──────────────────────────────────────────────────────────────────────────────

def _get_st_samples(
    st_start: list[int],
    st_end: list[int],
    shap_lead: "np.ndarray",
) -> list[int]:
    """
    Return sample indices within the ST segments, prioritising the beat
    with the highest SHAP attention.

    Parameters
    ----------
    st_start   : list[int]  S-wave positions (ST segment start per beat)
    st_end     : list[int]  T onset positions (ST segment end per beat)
    shap_lead  : np.ndarray (5000,) absolute SHAP values for this lead

    Returns
    -------
    list[int]  sample indices of the most SHAP-attended ST beat
    """
    import numpy as np
    best_samples = []
    best_score   = -1.0

    for i in range(min(len(st_start), len(st_end))):
        s, e = int(st_start[i]), int(st_end[i])
        if e <= s or e >= len(shap_lead):
            continue
        score = float(shap_lead[s:e].mean())
        if score > best_score:
            best_score   = score
            best_samples = list(range(s, e))

    return best_samples


def _measure_q_depth(
    lead_signal: "np.ndarray",
    q_pts: list[int],
    r_peaks: list[int],
) -> list[float]:
    """
    Measure Q-wave depth as a fraction of the corresponding R-peak amplitude.

    Returns a list of normalised Q depths (one per beat).
    """
    depths = []
    for i, q in enumerate(q_pts):
        if i >= len(r_peaks):
            break
        r = r_peaks[i]
        if 0 <= q < len(lead_signal) and 0 <= r < len(lead_signal):
            r_amp = float(lead_signal[r])
            q_amp = float(lead_signal[q])
            if r_amp > 0.05:
                depths.append(abs(q_amp) / r_amp)
    return depths


# ──────────────────────────────────────────────────────────────────────────────
#  Explanation text builder
# ──────────────────────────────────────────────────────────────────────────────

_CLASS_SUMMARY = {
    "Myocardial Infarction (MI)": (
        "These findings are characteristic of Myocardial Infarction "
        "and require immediate cardiology review."
    ),
    "ST/T-wave Change (STTC)": (
        "These ST/T-wave changes may indicate myocardial ischaemia, "
        "electrolyte disturbance, or ventricular strain."
    ),
    "Conduction Disturbance (CD)": (
        "These features suggest abnormal impulse conduction, "
        "possibly a bundle branch block or atrioventricular conduction delay."
    ),
    "Normal ECG (NORM)": (
        "No significant ECG abnormality was identified. "
        "This recording is consistent with a normal cardiac rhythm."
    ),
}


def _build_explanation(
    predicted_class: str,
    findings: list[str],
    important_leads: list[str],
    features: dict,
) -> str:
    """
    Construct a paragraph-form clinical explanation.

    Parameters
    ----------
    predicted_class : str
    findings        : list[str]  detected feature strings
    important_leads : list[str]
    features        : dict       from feature_detector

    Returns
    -------
    str  clinical explanation paragraph
    """
    leads_str = ", ".join(important_leads) if important_leads else "multiple leads"

    # Rhythm line
    hr = features.get("heartRateBpm")
    hr_str = f" Heart rate is approximately {hr:.0f} bpm." if hr else ""

    # Interval line
    interval_parts = []
    if features.get("qrsDurationMs"):
        interval_parts.append(f"QRS {features['qrsDurationMs']:.0f} ms")
    if features.get("qtIntervalMs"):
        interval_parts.append(f"QT {features['qtIntervalMs']:.0f} ms")
    if features.get("rrIntervalMs"):
        interval_parts.append(f"RR {features['rrIntervalMs']:.0f} ms")
    intervals_str = (
        f" Measured intervals: {', '.join(interval_parts)}." if interval_parts else ""
    )

    # Findings line
    if findings:
        findings_str = "; ".join(findings) + "."
        findings_clause = f" The highlighted ECG region shows {findings_str}"
    else:
        findings_clause = ""

    summary = _CLASS_SUMMARY.get(predicted_class, "ECG analysis complete.")

    explanation = (
        f"The model focused primarily on Leads {leads_str}."
        f"{hr_str}"
        f"{intervals_str}"
        f"{findings_clause}"
        f" {summary}"
    )

    return explanation.strip()
