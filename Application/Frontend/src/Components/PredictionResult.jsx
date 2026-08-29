import { ShieldCheck, AlertTriangle, Zap, Heart, GitBranch, BrainCircuit, TrendingUp } from 'lucide-react';

/* ── Per-class configuration ── */
const CLASS_CFG = {
  'Normal ECG (NORM)': {
    icon: ShieldCheck,
    accent: '#00D084',
    label: 'NORMAL',
    bannerBg: 'linear-gradient(135deg, rgba(0,208,132,0.10), rgba(32,201,151,0.06))',
    bannerBorder: 'rgba(0,208,132,0.25)',
    badgeBg: 'rgba(0,208,132,0.12)',
    badgeColor: '#00A86B',
    badgeBorder: 'rgba(0,208,132,0.28)',
    iconBg: 'rgba(0,208,132,0.14)',
    barGradient: 'linear-gradient(90deg, #00D084, #20C997)',
    barGlow: 'rgba(0,208,132,0.40)',
  },
  'Myocardial Infarction (MI)': {
    icon: Heart,
    accent: '#FF4D4F',
    label: 'CRITICAL',
    bannerBg: 'linear-gradient(135deg, rgba(255,77,79,0.10), rgba(255,107,107,0.06))',
    bannerBorder: 'rgba(255,77,79,0.28)',
    badgeBg: 'rgba(255,77,79,0.12)',
    badgeColor: '#FF4D4F',
    badgeBorder: 'rgba(255,77,79,0.30)',
    iconBg: 'rgba(255,77,79,0.14)',
    barGradient: 'linear-gradient(90deg, #FF4D4F, #FF6B6B)',
    barGlow: 'rgba(255,77,79,0.40)',
  },
  'ST/T-wave Change (STTC)': {
    icon: Zap,
    accent: '#FF9F43',
    label: 'ABNORMAL',
    bannerBg: 'linear-gradient(135deg, rgba(255,159,67,0.10), rgba(255,159,67,0.05))',
    bannerBorder: 'rgba(255,159,67,0.28)',
    badgeBg: 'rgba(255,159,67,0.12)',
    badgeColor: '#E08700',
    badgeBorder: 'rgba(255,159,67,0.30)',
    iconBg: 'rgba(255,159,67,0.14)',
    barGradient: 'linear-gradient(90deg, #FF9F43, #FFBE76)',
    barGlow: 'rgba(255,159,67,0.40)',
  },
  'Conduction Disturbance (CD)': {
    icon: GitBranch,
    accent: '#7C5CFC',
    label: 'ABNORMAL',
    bannerBg: 'linear-gradient(135deg, rgba(124,92,252,0.10), rgba(124,92,252,0.05))',
    bannerBorder: 'rgba(124,92,252,0.28)',
    badgeBg: 'rgba(124,92,252,0.12)',
    badgeColor: '#7C5CFC',
    badgeBorder: 'rgba(124,92,252,0.30)',
    iconBg: 'rgba(124,92,252,0.14)',
    barGradient: 'linear-gradient(90deg, #7C5CFC, #A48AFB)',
    barGlow: 'rgba(124,92,252,0.40)',
  },
};

const FALLBACK = {
  icon: AlertTriangle, accent: '#FF9F43', label: 'UNKNOWN',
  bannerBg: 'rgba(255,159,67,0.08)', bannerBorder: 'rgba(255,159,67,0.22)',
  badgeBg: 'rgba(255,159,67,0.12)', badgeColor: '#E08700', badgeBorder: 'rgba(255,159,67,0.28)',
  iconBg: 'rgba(255,159,67,0.14)',
  barGradient: 'linear-gradient(90deg, #FF9F43, #FFBE76)', barGlow: 'rgba(255,159,67,0.35)',
};

const BAR_PALETTE = ['#00D084', '#FF4D4F', '#FF9F43', '#7C5CFC', '#16C7D9'];

const PredictionResult = ({ prediction }) => {
  const noData = !prediction;
  const cfg    = prediction?.disease ? (CLASS_CFG[prediction.disease] ?? FALLBACK) : null;
  const probs  = prediction?.probabilities ? Object.entries(prediction.probabilities) : [];
  const conf   = prediction?.confidence ?? 0;
  const Icon   = cfg?.icon ?? BrainCircuit;

  return (
    <div className="lc overflow-hidden flex flex-col">

      {/* ── Section header ── */}
      <div className="lc-header">
        <div
          className="w-6 h-6 rounded-lg flex items-center justify-center"
          style={{ background: 'rgba(18,100,232,0.10)' }}
        >
          <TrendingUp size={13} style={{ color: '#1264E8' }} />
        </div>
        <span className="section-label">Diagnostic Summary</span>
      </div>

      {/* ── Result banner ── */}
      <div
        className="p-4"
        style={{
          background: noData ? 'transparent' : cfg.bannerBg,
          borderBottom: `1px solid ${noData ? '#EEF3F9' : cfg.bannerBorder}`,
        }}
      >
        {noData ? (
          <div className="flex items-center gap-3 py-1">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: '#EEF3F9' }}
            >
              <BrainCircuit size={22} style={{ color: '#98A8BA' }} />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: '#63748A' }}>Awaiting Analysis</p>
              <p className="text-xs mt-0.5" style={{ color: '#98A8BA' }}>Upload an ECG to get a prediction</p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-4">
            {/* Diagnosis icon */}
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 animate-float"
              style={{
                background: cfg.iconBg,
                border: `1.5px solid ${cfg.accent}35`,
                boxShadow: `0 6px 18px ${cfg.accent}28`,
              }}
            >
              <Icon size={27} style={{ color: cfg.accent }} />
            </div>

            <div className="min-w-0 flex-1">
              {/* Status badge */}
              <span
                className="inline-block text-[11px] font-black px-3 py-1 rounded-lg tracking-wide mb-2"
                style={{
                  background: cfg.badgeBg,
                  color: cfg.badgeColor,
                  border: `1px solid ${cfg.badgeBorder}`,
                }}
              >
                {cfg.label}
              </span>

              {/* Diagnosis name */}
              <h2 className="text-[16px] font-extrabold leading-tight" style={{ color: '#10233F' }}>
                {prediction.disease}
              </h2>

              {/* Description */}
              {prediction.description && (
                <p className="text-xs mt-1.5 leading-relaxed" style={{ color: '#63748A' }}>
                  {prediction.description}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Confidence + Probabilities ── */}
      <div className="p-4 flex flex-col gap-4 flex-1">

        {/* Confidence score */}
        <div>
          <div className="flex items-end justify-between mb-2">
            <div>
              <span
                className="text-[10px] font-bold uppercase tracking-wider block mb-1"
                style={{ color: '#63748A' }}
              >
                Confidence Score
              </span>
              <p className="text-[10px]" style={{ color: '#98A8BA' }}>
                {noData
                  ? 'Run an analysis to see confidence'
                  : `${prediction.modelName ?? 'CNN+Mish+BiLSTM'} v${prediction.modelVersion ?? '1.0'}${prediction.processingTime ? ` · ${prediction.processingTime}s` : ''}`
                }
              </p>
            </div>
            <span
              className="text-[40px] font-black font-mono leading-none"
              style={{ color: noData ? '#C8D9EE' : cfg?.accent ?? '#FF9F43' }}
            >
              {noData ? '—' : `${conf}%`}
            </span>
          </div>

          {/* Progress bar */}
          <div
            className="h-2.5 w-full rounded-full overflow-hidden"
            style={{ background: '#EEF3F9' }}
          >
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: noData ? '0%' : `${Math.min(conf, 100)}%`,
                background: noData ? '#DCE7F2' : (cfg?.barGradient ?? 'linear-gradient(90deg,#FF9F43,#FFD93D)'),
                boxShadow: noData ? 'none' : `0 2px 8px ${cfg?.barGlow ?? 'transparent'}`,
              }}
            />
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: '#EEF3F9' }} />

        {/* Class probabilities */}
        <div>
          <span
            className="text-[10px] font-bold uppercase tracking-wider block mb-3"
            style={{ color: '#63748A' }}
          >
            Class Probabilities
          </span>

          {noData ? (
            <p className="text-xs text-center py-4" style={{ color: '#98A8BA' }}>
              No data yet
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {probs.map(([label, pct], i) => {
                const isTop = label === prediction.disease;
                const barColor = isTop
                  ? (cfg?.accent ?? BAR_PALETTE[i])
                  : BAR_PALETTE[i % BAR_PALETTE.length];
                return (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className="text-xs truncate max-w-[200px]"
                        style={{
                          color: isTop ? '#10233F' : '#63748A',
                          fontWeight: isTop ? 700 : 500,
                        }}
                      >
                        {isTop && (
                          <span style={{ color: barColor, marginRight: 4 }}>▸</span>
                        )}
                        {label}
                      </span>
                      <span
                        className="text-xs font-black font-mono ml-2 shrink-0"
                        style={{ color: isTop ? barColor : '#98A8BA' }}
                      >
                        {pct}%
                      </span>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ background: '#EEF3F9' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.max(pct, 0.2)}%`,
                          background: barColor,
                          boxShadow: isTop ? `0 0 8px ${barColor}55` : 'none',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Raw debug (kept as-is) */}
        {prediction?.rawOutput && (
          <div className="pt-3" style={{ borderTop: '1px solid #EEF3F9' }}>
            <p className="text-[10px] font-mono break-all" style={{ color: '#98A8BA' }}>
              raw: [{prediction.rawOutput.map(v => v.toFixed(4)).join(', ')}]
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PredictionResult;
