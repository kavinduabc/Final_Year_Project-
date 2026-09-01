import { ShieldCheck, Heart, Zap, GitBranch, BrainCircuit, TrendingUp, AlertTriangle } from 'lucide-react';

/* Matches image: "AI Prediction Result" panel */

const CLASS_CFG = {
  'Normal ECG (NORM)': {
    icon: ShieldCheck,
    accent: '#10b981', bg: '#ecfdf5', border: '#a7f3d0',
    textColor: '#065f46', label: 'NORMAL',
    badgeBg: '#d1fae5', badgeText: '#065f46',
    bar: 'linear-gradient(90deg,#10b981,#34d399)',
    healthLabel: 'Healthy',
    healthBg: '#d1fae5', healthColor: '#065f46',
  },
  'Myocardial Infarction (MI)': {
    icon: Heart,
    accent: '#ef4444', bg: '#fef2f2', border: '#fecaca',
    textColor: '#991b1b', label: 'CRITICAL',
    badgeBg: '#fee2e2', badgeText: '#991b1b',
    bar: 'linear-gradient(90deg,#ef4444,#f87171)',
    healthLabel: 'Critical',
    healthBg: '#fee2e2', healthColor: '#991b1b',
  },
  'ST/T-wave Change (STTC)': {
    icon: Zap,
    accent: '#f59e0b', bg: '#fffbeb', border: '#fde68a',
    textColor: '#78350f', label: 'ABNORMAL',
    badgeBg: '#fef3c7', badgeText: '#92400e',
    bar: 'linear-gradient(90deg,#f59e0b,#fbbf24)',
    healthLabel: 'Abnormal',
    healthBg: '#fef3c7', healthColor: '#92400e',
  },
  'Conduction Disturbance (CD)': {
    icon: GitBranch,
    accent: '#8b5cf6', bg: '#faf5ff', border: '#ddd6fe',
    textColor: '#581c87', label: 'ABNORMAL',
    badgeBg: '#f3e8ff', badgeText: '#6b21a8',
    bar: 'linear-gradient(90deg,#8b5cf6,#a78bfa)',
    healthLabel: 'Abnormal',
    healthBg: '#f3e8ff', healthColor: '#6b21a8',
  },
};

const FALLBACK = {
  icon: AlertTriangle,
  accent: '#f59e0b', bg: '#fffbeb', border: '#fde68a',
  textColor: '#78350f', label: 'UNKNOWN',
  badgeBg: '#fef3c7', badgeText: '#92400e',
  bar: 'linear-gradient(90deg,#f59e0b,#fbbf24)',
  healthLabel: 'Unknown',
  healthBg: '#fef3c7', healthColor: '#92400e',
};

const PROB_COLORS = ['#10b981','#ef4444','#f59e0b','#8b5cf6','#3b82f6'];

const PredictionResult = ({ prediction }) => {
  const noData = !prediction;
  const cfg    = prediction?.disease ? (CLASS_CFG[prediction.disease] ?? FALLBACK) : null;
  const probs  = prediction?.probabilities ? Object.entries(prediction.probabilities) : [];
  const conf   = prediction?.confidence ?? 0;
  const Icon   = cfg?.icon ?? BrainCircuit;

  return (
    <div className="card">
      <div className="card-header">
        <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center">
          <TrendingUp size={13} className="text-blue-600" />
        </div>
        <span className="card-title">AI Prediction Result</span>
      </div>

      {/* Result block */}
      <div
        className="mx-3 mt-3 mb-2 rounded-xl p-4 flex items-start gap-3"
        style={{
          background: noData ? '#f8fafc' : cfg.bg,
          border:     `1px solid ${noData ? '#e2e8f0' : cfg.border}`,
        }}
      >
        {noData ? (
          <>
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
              <BrainCircuit size={20} className="text-slate-400" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-slate-800">Awaiting Analysis</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Upload an ECG to get a prediction</p>
            </div>
          </>
        ) : (
          <>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border-2"
              style={{ background: cfg.bg, borderColor: cfg.accent }}
            >
              <Icon size={20} style={{ color: cfg.accent }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold leading-tight" style={{ color: cfg.textColor }}>
                {prediction.disease}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">{prediction.description || 'No abnormality detected'}</p>
              <span
                className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: cfg.healthBg, color: cfg.healthColor }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.healthColor }} />
                {cfg.healthLabel}
              </span>
            </div>
          </>
        )}
      </div>

      <div className="px-3 pb-3 flex flex-col gap-3">
        {/* Confidence */}
        <div>
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">Confidence Score</p>
          <p className="text-3xl font-black font-mono" style={{ color: noData ? '#cbd5e1' : cfg?.accent }}>
            {noData ? '—' : `${conf}%`}
          </p>
          <div className="h-2 rounded-full bg-slate-200 overflow-hidden mt-1.5">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: noData ? '0%' : `${Math.min(conf,100)}%`, background: noData ? '#cbd5e1' : cfg?.bar }}
            />
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            Model: {prediction?.modelName || 'CNN + BiLSTM'}
          </p>
        </div>

        <div className="h-px bg-slate-100" />

        {/* Probabilities */}
        <div>
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Prediction Probabilities
          </p>
          {noData ? (
            <p className="text-[11px] text-center text-slate-400 py-2">No data yet</p>
          ) : (
            <div className="flex flex-col gap-2">
              {probs.map(([lbl, pct], i) => {
                const isTop   = lbl === prediction.disease;
                const barClr  = isTop ? cfg?.accent : PROB_COLORS[i % PROB_COLORS.length];
                return (
                  <div key={lbl}>
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="text-[12px] truncate max-w-[170px]"
                        style={{ color: isTop ? cfg?.textColor : '#64748b', fontWeight: isTop ? 700 : 500 }}
                      >
                        {lbl}
                      </span>
                      <span className="text-[12px] font-bold font-mono ml-2 shrink-0" style={{ color: barClr }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${Math.max(pct, 0.5)}%`, background: barClr }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PredictionResult;
