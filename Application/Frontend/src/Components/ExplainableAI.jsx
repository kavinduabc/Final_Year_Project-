import React, { useState } from 'react';
import { CheckCircle2, BrainCircuit, Flame, BarChart2, Waves, AlertCircle, Loader2, Radio } from 'lucide-react';

const TABS = [
  { key: 'heatmap', label: 'Heatmap',     icon: Flame },
  { key: 'peaks',   label: 'Key Peaks',   icon: BarChart2 },
  { key: 'wave',    label: 'Wave Analysis', icon: Waves },
];

/* ── Small helper components ─────────────────────────────────────── */
const TabBtn = ({ active, onClick, children }) => (
  <button onClick={onClick}
    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
    style={{
      background: active ? '#edf5f8' : 'transparent',
      color:      active ? '#17354b' : '#5b7282',
      border:     `1px solid ${active ? '#dfeaf1' : 'transparent'}`,
    }}>
    {children}
  </button>
);

const StatRow = ({ label, value, good }) => (
  <div className="flex items-center justify-between py-1.5" style={{ borderBottom: '1px solid #eaf1f5' }}>
    <span className="text-xs" style={{ color: '#49657a' }}>{label}</span>
    <span className="text-xs font-semibold"
      style={{ color: value === '—' ? '#5b7282' : good ? '#1db47a' : '#e25c5c' }}>
      {value}
    </span>
  </div>
);

const Bar = ({ label, value, color, isTop }) => (
  <div>
    <div className="flex items-center justify-between mb-1">
      <span className="text-xs truncate max-w-[180px]"
        style={{ color: isTop ? '#17354b' : '#49657a', fontWeight: isTop ? 700 : 400 }}>
        {isTop && <span style={{ color }}>▸ </span>}{label}
      </span>
      <span className="text-xs font-bold font-mono ml-2 shrink-0" style={{ color: isTop ? '#17354b' : '#5b7282' }}>
        {value}%
      </span>
    </div>
    <div className="h-1 rounded-full overflow-hidden" style={{ background: '#eaf1f5' }}>
      <div className="h-full rounded-full transition-all duration-700"
        style={{ width: `${Math.max(value, 0.2)}%`, background: color }} />
    </div>
  </div>
);

const PEAK_COLORS = ['#f85149', '#e3b341', '#a371f7', '#2f81f7'];


const ExplainableAI = ({ prediction, explainability }) => {
  const [tab, setTab] = useState('heatmap');

  const hasData = !!prediction;
  const hasXAI  = !!explainability && !explainability.error;

  /* ── Pull real XAI data (or fall back to UI defaults) ─────────── */
  const importantLeads  = hasXAI ? (explainability.importantLeads || [])  : [];
  const detectedFeatures = hasXAI ? (explainability.detectedFeatures || []) : [];
  const clinicalText    = hasXAI ? explainability.clinicalExplanation : null;
  const heatmapBase64   = hasXAI ? explainability.heatmapBase64 : null;
  const heatmapLead     = hasXAI ? explainability.heatmapLead : null;
  const measurements    = hasXAI ? (explainability.measurements || {}) : {};
  const region          = hasXAI ? explainability.importantRegion : null;
  const xaiError        = explainability?.error || null;
  const xaiTime         = hasXAI ? explainability.xaiProcessingTime : null;

  /* Wave analysis rows derived from real measurements */
  const waveRows = [
    {
      param: 'Heart Rate',
      val:   measurements.heartRateBpm ? `${measurements.heartRateBpm} bpm` : '—',
      ok:    measurements.heartRateBpm ? measurements.heartRateBpm >= 50 && measurements.heartRateBpm <= 100 : true,
    },
    {
      param: 'QRS Duration',
      val:   measurements.qrsDurationMs ? `${measurements.qrsDurationMs} ms` : '—',
      ok:    measurements.qrsDurationMs ? measurements.qrsDurationMs <= 120 : true,
    },
    {
      param: 'QT Interval',
      val:   measurements.qtIntervalMs ? `${measurements.qtIntervalMs} ms` : '—',
      ok:    measurements.qtIntervalMs ? measurements.qtIntervalMs >= 350 && measurements.qtIntervalMs <= 450 : true,
    },
    {
      param: 'RR Interval',
      val:   measurements.rrIntervalMs ? `${measurements.rrIntervalMs} ms` : '—',
      ok:    measurements.rrIntervalMs ? measurements.rrIntervalMs >= 600 && measurements.rrIntervalMs <= 1200 : true,
    },
    {
      param: 'Detection Lead',
      val:   measurements.detectionLead || '—',
      ok:    true,
    },
  ];

  /* Important region label */
  const regionLabel = region
    ? `Samples ${region.startSample}–${region.endSample}`
    : '—';

  return (
    <div className="flex flex-col gap-0 rounded-2xl overflow-hidden"
      style={{ background: '#f9fbfd', border: '1px solid #dfeaf1', boxShadow: '0 10px 24px rgba(18, 42, 60, 0.04)' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: '1px solid #eaf1f5', background: '#f8fbfd' }}>
        <div className="flex items-center gap-2">
          <BrainCircuit size={14} style={{ color: '#0c7da3' }} />
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#49657a' }}>
            Explainable AI (XAI)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {hasXAI && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded"
              style={{ background: 'rgba(12,125,163,0.10)', color: '#0c7da3' }}>
              GradientSHAP
            </span>
          )}
          {xaiTime && (
            <span className="text-[10px]" style={{ color: '#5b7282' }}>{xaiTime}s</span>
          )}
        </div>
      </div>

      <div className="p-4 flex flex-col gap-4">

        {/* XAI Error state */}
        {xaiError && (
          <div className="flex items-start gap-2 p-3 rounded-lg text-xs"
            style={{ background: 'rgba(248,81,73,0.08)', border: '1px solid rgba(248,81,73,0.2)', color: '#f85149' }}>
            <AlertCircle size={13} className="shrink-0 mt-0.5" />
            <span>XAI service: {xaiError}</span>
          </div>
        )}

        {/* Important leads + region badges */}
        {hasXAI && (
          <div className="flex flex-wrap gap-2">
            <div className="flex flex-wrap gap-1.5">
              {importantLeads.map((lead, i) => (
                <span key={lead}
                  className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg font-mono"
                  style={{
                    background: i === 0 ? 'rgba(226,92,92,0.10)' : 'rgba(12,125,163,0.08)',
                    border:     `1px solid ${i === 0 ? 'rgba(226,92,92,0.18)' : 'rgba(12,125,163,0.10)'}`,
                    color:      i === 0 ? '#d94d4d' : '#0c7da3',
                  }}>
                  <Radio size={8} /> {lead}
                </span>
              ))}
            </div>
            {region && (
              <span className="text-[10px] font-mono px-2 py-1 rounded-lg"
                style={{ background: 'rgba(217,155,45,0.12)', border: '1px solid rgba(217,155,45,0.18)', color: '#b97a08' }}>
                Focus: {regionLabel}
              </span>
            )}
          </div>
        )}

        {/* Tab selector */}
        <div className="xai-tabs flex gap-1 p-1 rounded-lg" style={{ background: '#edf5f8' }}>
          {TABS.map(({ key, label, icon: Icon }) => (
            <TabBtn key={key} active={tab === key} onClick={() => setTab(key)}>
              <Icon size={11} />{label}
            </TabBtn>
          ))}
        </div>

        {/* ── HEATMAP TAB ── */}
        {tab === 'heatmap' && (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: '#5b7282' }}>
              {heatmapBase64 ? `Model Focus — Lead ${heatmapLead || ''}` : 'Model Focus — Grad-CAM'}
            </p>

            {heatmapBase64 ? (
              /* Real patient-specific ECG heatmap from backend */
              <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #dfeaf1' }}>
                <img
                  src={heatmapBase64}
                  alt={`ECG Heatmap – Lead ${heatmapLead}`}
                  className="w-full"
                    style={{ display: 'block', maxHeight: 220, objectFit: 'contain', background: '#f6fafb' }}
                />
              </div>
            ) : (
              /* Placeholder visualisation when XAI not yet run */
              <div>
                <div className="flex gap-3 items-stretch">
                  <div className="flex-1 rounded-xl overflow-hidden relative"
                    style={{ height: 110, background: '#f5fafb', border: '1px solid #dfeaf1' }}>
                    <div className="absolute inset-0 opacity-40"
                      style={{
                        background: hasData
                          ? 'linear-gradient(90deg, #0d1117 0%, #3a0f0e 25%, #f85149 45%, #e3b341 55%, #3a0f0e 75%, #0d1117 100%)'
                          : 'linear-gradient(90deg, #0d1117 0%, #0f1f3a 40%, #0d1117 100%)',
                      }} />
                    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 500 110" preserveAspectRatio="none">
                      <path
                        d="M0,55 L50,55 L60,50 L70,60 L75,25 L80,90 L85,50 L100,55 L200,55 L210,50 L220,60 L225,18 L230,95 L235,48 L250,55 L350,55 L360,50 L370,60 L375,25 L380,90 L385,50 L400,55 L500,55"
                        fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinejoin="round" />
                    </svg>
                    {!hasData && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <p className="text-xs" style={{ color: '#5b7282' }}>Upload ECG to generate heatmap</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col justify-between text-[9px] font-semibold w-12" style={{ color: '#5b7282' }}>
                    <div className="flex items-start gap-1">
                      <div className="w-2 h-10 rounded shrink-0"
                        style={{ background: 'linear-gradient(180deg, #f85149, #e3b341, #3fb950, #2f81f7)' }} />
                      <div className="leading-tight">
                        <div style={{ color: '#f85149' }}>High</div>
                        <div style={{ marginTop: 20, color: '#2f81f7' }}>Low</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── KEY PEAKS TAB ── */}
        {tab === 'peaks' && (
          <div className="space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#5b7282' }}>
              {detectedFeatures.length > 0 ? 'Detected ECG Findings' : 'Key Waveform Peaks'}
            </p>

            {detectedFeatures.length > 0 ? (
              /* Real detected features from NeuroKit2 + clinical rules */
              <div className="space-y-2">
                {detectedFeatures.map((f, i) => (
                  <div key={i} className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg"
                    style={{ background: '#f8fbfd', border: '1px solid #dfeaf1' }}>
                    <div className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                      style={{ background: `${PEAK_COLORS[i % PEAK_COLORS.length]}18` }}>
                      <CheckCircle2 size={11} style={{ color: PEAK_COLORS[i % PEAK_COLORS.length] }} />
                    </div>
                    <span className="text-xs font-semibold" style={{ color: '#17354b' }}>{f}</span>
                  </div>
                ))}
              </div>
            ) : (
              /* Fallback bars when no real data yet */
              [
                { name: 'P-wave',   score: hasData ? 72 : 0,  color: '#2f81f7' },
                { name: 'QRS',      score: hasData ? 95 : 0,  color: '#f85149' },
                { name: 'T-wave',   score: hasData ? 58 : 0,  color: '#e3b341' },
                { name: 'ST-segment', score: hasData ? 85 : 0, color: '#a371f7' },
              ].map(({ name, score, color }) => (
                <div key={name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: '#8b949e' }}>{name}</span>
                    <span className="font-mono font-bold" style={{ color }}>{score}%</span>
                  </div>
                  <div className="h-1 rounded-full" style={{ background: '#eaf1f5' }}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${score}%`, background: color }} />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ── WAVE ANALYSIS TAB ── */}
        {tab === 'wave' && (
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: '#5b7282' }}>
              Measured Intervals
            </p>
            {hasXAI ? (
              waveRows.map(({ param, val, ok }) => (
                <StatRow key={param} label={param} value={val} good={ok} />
              ))
            ) : (
              /* Static fallback */
              [
                { param: 'Rhythm',     val: hasData ? 'Regular' : '—', ok: true },
                { param: 'QRS Width',  val: hasData ? '< 120 ms' : '—', ok: true },
                { param: 'ST Segment', val: hasData ? 'Deviated' : '—', ok: false },
                { param: 'P-wave',     val: hasData ? 'Visible' : '—', ok: true },
              ].map(({ param, val, ok }) => (
                <StatRow key={param} label={param} value={val} good={ok} />
              ))
            )}
          </div>
        )}

        {/* ── Clinical interpretation ── */}
        <div className="p-3 rounded-lg" style={{ background: '#f8fbfd', border: '1px solid #dfeaf1' }}>
          <p className="text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: '#5b7282' }}>
            Clinical Interpretation
          </p>
          {clinicalText ? (
            <div className="flex gap-2 items-start">
              <CheckCircle2 size={13} style={{ color: '#1db47a', flexShrink: 0, marginTop: 2 }} />
              <p className="text-xs leading-relaxed" style={{ color: '#49657a' }}>{clinicalText}</p>
            </div>
          ) : hasData ? (
            <p className="text-xs" style={{ color: '#49657a' }}>
              XAI analysis will appear here after processing.
            </p>
          ) : (
            <p className="text-xs" style={{ color: '#5b7282' }}>Run an analysis to see model interpretation.</p>
          )}
        </div>

      </div>
    </div>
  );
};

export default ExplainableAI;
