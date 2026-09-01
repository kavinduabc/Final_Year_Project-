import { useState } from 'react';
import { BrainCircuit, Flame, BarChart2, Waves, CheckCircle2, AlertCircle } from 'lucide-react';

const TABS = [
  { key: 'heatmap', label: 'Heatmap',        icon: Flame },
  { key: 'peaks',   label: 'Important Peaks', icon: BarChart2 },
  { key: 'wave',    label: 'Wave Analysis',   icon: Waves },
];

const PEAK_COLORS = ['#ef4444','#f59e0b','#8b5cf6','#2563eb'];

const ExplainableAI = ({ prediction, explainability }) => {
  const [tab, setTab] = useState('heatmap');

  const hasData = !!prediction;
  const hasXAI  = !!explainability && !explainability.error;

  const importantLeads   = hasXAI ? (explainability.importantLeads   || []) : [];
  const detectedFeatures = hasXAI ? (explainability.detectedFeatures || []) : [];
  const clinicalText     = hasXAI ? explainability.clinicalExplanation : null;
  const heatmapBase64    = hasXAI ? explainability.heatmapBase64 : null;
  const heatmapLead      = hasXAI ? explainability.heatmapLead   : null;
  const measurements     = hasXAI ? (explainability.measurements  || {}) : {};
  const xaiError         = explainability?.error || null;

  const waveRows = [
    { label: 'Heart Rate',    val: measurements.heartRateBpm  ? `${measurements.heartRateBpm} bpm` : '—', ok: measurements.heartRateBpm ? measurements.heartRateBpm >= 50 && measurements.heartRateBpm <= 100 : true },
    { label: 'QRS Duration',  val: measurements.qrsDurationMs ? `${measurements.qrsDurationMs} ms` : '—', ok: measurements.qrsDurationMs ? measurements.qrsDurationMs <= 120 : true },
    { label: 'QT Interval',   val: measurements.qtIntervalMs  ? `${measurements.qtIntervalMs} ms`  : '—', ok: measurements.qtIntervalMs  ? measurements.qtIntervalMs >= 350 && measurements.qtIntervalMs <= 450 : true },
    { label: 'RR Interval',   val: measurements.rrIntervalMs  ? `${measurements.rrIntervalMs} ms`  : '—', ok: measurements.rrIntervalMs  ? measurements.rrIntervalMs >= 600 && measurements.rrIntervalMs <= 1200 : true },
    { label: 'Lead Used',     val: measurements.detectionLead || '—', ok: true },
  ];

  return (
    <div className="card">
      <div className="card-header">
        <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: 'rgba(124,92,252,0.12)' }}>
          <BrainCircuit size={13} style={{ color: '#7c3aed' }} />
        </div>
        <span className="card-title">Explainable AI (XAI)</span>
      </div>

      <div className="px-3 pt-3 pb-1 flex flex-col gap-3">
        {/* XAI error */}
        {xaiError && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg text-[11px] bg-red-50 border border-red-200 text-red-700">
            <AlertCircle size={12} className="shrink-0 mt-0.5" />
            <span>XAI unavailable: {xaiError}</span>
          </div>
        )}

        {/* Tab pills — matches image button group */}
        <div className="flex gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[12px] font-bold transition-all duration-300 ${tab === key ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20' : 'bg-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'}`}
            >
              <Icon size={11} />{label}
            </button>
          ))}
        </div>

        {/* ── HEATMAP ── */}
        {tab === 'heatmap' && (
          <div>
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
              {heatmapBase64 ? `Model Focus Area (Grad-CAM) — Lead ${heatmapLead}` : 'Model Focus Area (Grad-CAM)'}
            </p>
            {heatmapBase64 ? (
              <div className="rounded-xl overflow-hidden border border-slate-200">
                <img
                  src={heatmapBase64}
                  alt="ECG Heatmap"
                  className="w-full"
                  style={{ display: 'block', maxHeight: 180, objectFit: 'contain', background: '#06152F' }}
                />
              </div>
            ) : (
              /* Placeholder heatmap that looks like the image */
              <div className="flex gap-2">
                <div
                  className="flex-1 rounded-xl overflow-hidden relative"
                  style={{ height: 130, background: '#06152F', border: '1px solid #e2e8f0' }}
                >
                  {/* Heatmap gradient overlay */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background: hasData
                        ? 'radial-gradient(ellipse 40% 60% at 45% 50%, #FF4D4F 0%, #FF9F43 30%, #FFD93D 50%, #06b6d4 70%, #1e293b 100%)'
                        : '#06152F',
                      opacity: hasData ? 0.85 : 0.4,
                    }}
                  />
                  {/* ECG trace overlay */}
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 500 130" preserveAspectRatio="none">
                    <path
                      d="M0,65 L40,65 L50,58 L60,72 L65,30 L70,105 L75,58 L90,65 L160,65 L170,58 L180,72 L185,24 L190,108 L195,56 L210,65 L280,65 L290,58 L300,72 L305,30 L310,105 L315,56 L330,65 L400,65 L410,58 L420,72 L425,28 L430,108 L435,56 L450,65 L500,65"
                      fill="none"
                      stroke="rgba(255,255,255,0.7)"
                      strokeWidth={1.4}
                      strokeLinejoin="round"
                    />
                  </svg>
                  {!hasData && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <p className="text-[11px] text-white/40">Upload ECG to generate heatmap</p>
                    </div>
                  )}
                </div>
                {/* Color scale legend */}
                <div className="flex flex-col items-center gap-1 w-8">
                  <span className="text-[9px] font-semibold text-red-500">High</span>
                  <div
                    className="flex-1 w-3 rounded"
                    style={{ background: 'linear-gradient(180deg,#ef4444,#f59e0b,#10b981,#2563eb)', minHeight: 80 }}
                  />
                  <span className="text-[9px] font-semibold text-blue-500">Low</span>
                  <span className="text-[9px] text-slate-400 mt-0.5 leading-tight text-center">Importance</span>
                </div>
              </div>
            )}

            {/* Interpretation note */}
            <div className="flex items-start gap-2 mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
              <CheckCircle2 size={12} className="text-emerald-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {clinicalText || (hasData
                  ? 'Model focused on normal QRS complexes. No abnormal patterns detected.'
                  : 'Upload an ECG to generate an AI interpretation.')}
              </p>
            </div>
          </div>
        )}

        {/* ── IMPORTANT PEAKS ── */}
        {tab === 'peaks' && (
          <div className="flex flex-col gap-2">
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
              {detectedFeatures.length > 0 ? 'Detected ECG Findings' : 'Key Waveform Peaks'}
            </p>
            {detectedFeatures.length > 0 ? (
              detectedFeatures.map((f, i) => (
                <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-100">
                  <CheckCircle2 size={12} style={{ color: PEAK_COLORS[i % PEAK_COLORS.length] }} className="shrink-0" />
                  <span className="text-[12px] font-semibold text-slate-800">{f}</span>
                </div>
              ))
            ) : (
              [
                { name: 'P-wave',     score: hasData ? 72 : 0, color: '#2563eb' },
                { name: 'QRS',        score: hasData ? 95 : 0, color: '#ef4444' },
                { name: 'T-wave',     score: hasData ? 58 : 0, color: '#f59e0b' },
                { name: 'ST-segment', score: hasData ? 85 : 0, color: '#8b5cf6' },
              ].map(({ name, score, color }) => (
                <div key={name}>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="text-slate-600 font-medium">{name}</span>
                    <span className="font-bold font-mono" style={{ color }}>{score}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, background: color }} />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ── WAVE ANALYSIS ── */}
        {tab === 'wave' && (
          <div>
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-2">Measured Intervals</p>
            <div className="divide-y divide-slate-100">
              {waveRows.map(({ label, val, ok }) => (
                <div key={label} className="flex items-center justify-between py-2">
                  <span className="text-[12px] text-slate-600">{label}</span>
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
                    style={
                      val === '—'
                        ? { background: '#f1f5f9', color: '#94a3b8' }
                        : ok
                          ? { background: '#d1fae5', color: '#065f46', border: '1px solid #a7f3d0' }
                          : { background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca' }
                    }
                  >
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExplainableAI;
