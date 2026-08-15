import React from 'react';
import { ShieldCheck, ShieldX, AlertTriangle, Activity, Zap, Heart, GitBranch, BrainCircuit } from 'lucide-react';

const CLASS_CFG = {
  'Normal ECG (NORM)': {
    icon: ShieldCheck, accent: '#3fb950', label: 'NORMAL',
    bg: 'rgba(63,185,80,0.06)', border: 'rgba(63,185,80,0.2)',
  },
  'Myocardial Infarction (MI)': {
    icon: Heart, accent: '#f85149', label: 'CRITICAL',
    bg: 'rgba(248,81,73,0.06)', border: 'rgba(248,81,73,0.2)',
  },
  'ST/T-wave Change (STTC)': {
    icon: Zap, accent: '#e3b341', label: 'ABNORMAL',
    bg: 'rgba(227,179,65,0.06)', border: 'rgba(227,179,65,0.2)',
  },
  'Conduction Disturbance (CD)': {
    icon: GitBranch, accent: '#a371f7', label: 'ABNORMAL',
    bg: 'rgba(163,113,247,0.06)', border: 'rgba(163,113,247,0.2)',
  },
};

const FALLBACK = { icon: AlertTriangle, accent: '#e3b341', label: 'UNKNOWN', bg: 'rgba(227,179,65,0.06)', border: 'rgba(227,179,65,0.2)' };

const BAR_COLORS = ['#3fb950', '#f85149', '#e3b341', '#a371f7', '#8b949e'];

const PredictionResult = ({ prediction }) => {
  const noData = !prediction;
  const cfg    = prediction?.disease ? (CLASS_CFG[prediction.disease] ?? FALLBACK) : null;
  const probs  = prediction?.probabilities ? Object.entries(prediction.probabilities) : [];
  const conf   = prediction?.confidence ?? 0;
  const Icon   = cfg?.icon ?? Activity;

  return (
    <div className="flex flex-col gap-4">

      {/* ── Main result banner ── */}
      <div className="rounded-xl p-4"
        style={{ background: noData ? '#161b22' : cfg.bg, border: `1px solid ${noData ? '#21262d' : cfg.border}` }}>
        {noData ? (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: '#21262d' }}>
              <BrainCircuit size={18} style={{ color: '#484f58' }} />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: '#484f58' }}>Awaiting Analysis</p>
              <p className="text-xs" style={{ color: '#30363d' }}>Upload an ECG to get a prediction</p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${cfg.accent}20` }}>
              <Icon size={20} style={{ color: cfg.accent }} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded"
                  style={{ background: `${cfg.accent}20`, color: cfg.accent, letterSpacing: '0.08em' }}>
                  {cfg.label}
                </span>
              </div>
              <h2 className="text-sm font-bold leading-tight" style={{ color: '#e6edf3' }}>
                {prediction.disease}
              </h2>
              {prediction.description && (
                <p className="text-xs mt-1 leading-relaxed" style={{ color: '#8b949e' }}>
                  {prediction.description}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Confidence + Probabilities ── */}
      <div className="rounded-xl p-4" style={{ background: '#161b22', border: '1px solid #21262d' }}>

        {/* Confidence */}
        <div className="mb-4">
          <div className="flex items-end justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#8b949e' }}>
              Confidence Score
            </span>
            <span className="text-2xl font-black font-mono"
              style={{ color: noData ? '#30363d' : conf >= 80 ? '#3fb950' : conf >= 60 ? '#e3b341' : '#f85149' }}>
              {noData ? '—' : `${conf}%`}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: '#21262d' }}>
            <div className="h-full rounded-full transition-all duration-700"
              style={{
                width: noData ? '0%' : `${Math.min(conf, 100)}%`,
                background: noData ? '#30363d'
                  : conf >= 80 ? 'linear-gradient(90deg,#3fb950,#56d364)'
                  : conf >= 60 ? 'linear-gradient(90deg,#e3b341,#f0c060)'
                  : 'linear-gradient(90deg,#f85149,#ff7b72)',
              }} />
          </div>
          <p className="text-[10px] mt-1.5" style={{ color: '#484f58' }}>
            {noData ? 'Run an analysis to see confidence'
              : `${prediction.modelName ?? 'CNN+BiLSTM'} v${prediction.modelVersion ?? '1.0'}${prediction.processingTime ? ` · ${prediction.processingTime}s` : ''}`}
          </p>
        </div>

        <div className="h-px my-4" style={{ background: '#21262d' }} />

        {/* Probabilities */}
        <div>
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#8b949e', display: 'block', marginBottom: 12 }}>
            Class Probabilities
          </span>
          {noData ? (
            <p className="text-xs text-center py-3" style={{ color: '#30363d' }}>No data yet</p>
          ) : (
            <div className="space-y-3">
              {probs.map(([label, pct], i) => {
                const isTop = label === prediction.disease;
                const barColor = isTop ? (cfg?.accent ?? BAR_COLORS[i]) : BAR_COLORS[i % BAR_COLORS.length];
                return (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs truncate max-w-[170px]"
                        style={{ color: isTop ? '#e6edf3' : '#8b949e', fontWeight: isTop ? 700 : 400 }}>
                        {isTop && <span style={{ color: barColor }}>▸ </span>}{label}
                      </span>
                      <span className="text-xs font-bold font-mono ml-2 shrink-0"
                        style={{ color: isTop ? '#e6edf3' : '#484f58' }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1 rounded-full overflow-hidden" style={{ background: '#21262d' }}>
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${Math.max(pct, 0.2)}%`, background: barColor }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Raw debug */}
        {prediction?.rawOutput && (
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid #21262d' }}>
            <p className="text-[10px] font-mono break-all" style={{ color: '#30363d' }}>
              raw: [{prediction.rawOutput.map(v => v.toFixed(4)).join(', ')}]
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PredictionResult;
