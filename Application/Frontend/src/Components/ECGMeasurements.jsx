import React from 'react';
import { Heart, Clock, Zap, Timer, Activity, TrendingUp } from 'lucide-react';

const METRICS = [
  {
    icon: Heart, label: 'Heart Rate', value: '72', unit: 'BPM',
    accent: '#f85149', bg: 'rgba(248,81,73,0.08)', border: 'rgba(248,81,73,0.18)',
    normal: '60–100',
  },
  {
    icon: Clock, label: 'PR Interval', value: '160', unit: 'ms',
    accent: '#2f81f7', bg: 'rgba(47,129,247,0.08)', border: 'rgba(47,129,247,0.18)',
    normal: '120–200',
  },
  {
    icon: Zap, label: 'QRS Duration', value: '92', unit: 'ms',
    accent: '#3fb950', bg: 'rgba(63,185,80,0.08)', border: 'rgba(63,185,80,0.18)',
    normal: '70–110',
  },
  {
    icon: Activity, label: 'QT Interval', value: '410', unit: 'ms',
    accent: '#a371f7', bg: 'rgba(163,113,247,0.08)', border: 'rgba(163,113,247,0.18)',
    normal: '350–450',
  },
  {
    icon: Timer, label: 'RR Interval', value: '832', unit: 'ms',
    accent: '#e3b341', bg: 'rgba(227,179,65,0.08)', border: 'rgba(227,179,65,0.18)',
    normal: '600–1000',
  },
  {
    icon: TrendingUp, label: 'QTc', value: '445', unit: 'ms',
    accent: '#26a6d1', bg: 'rgba(38,166,209,0.08)', border: 'rgba(38,166,209,0.18)',
    normal: '< 450',
  },
];

const ECGMeasurements = () => (
  <div className="rounded-2xl overflow-hidden" style={{ background: '#f9fbfd', border: '1px solid #dfeaf1', boxShadow: '0 10px 24px rgba(18, 42, 60, 0.05)' }}>
    <div className="flex items-center gap-2 px-3 py-3" style={{ borderBottom: '1px solid #dfeaf1', background: '#ffffff' }}>
      <Activity size={13} style={{ color: '#49657a' }} />
      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#49657a' }}>
        ECG Measurements
      </span>
    </div>
    <div className="grid grid-cols-1 gap-0">
      {METRICS.map(({ icon: Icon, label, value, unit, accent, bg, border, normal }) => (
        <div key={label}
          className="stat-card flex items-center justify-between px-3 py-2"
          style={{ background: '#ffffff', borderBottom: '1px solid #e5edf3' }}>
          <div className="flex items-center gap-1 min-w-0">
            <Icon size={11} style={{ color: accent }} />
            <span className="text-[10px] font-semibold truncate" style={{ color: '#49657a' }}>
              {label}
            </span>
          </div>
          <div className="text-xs font-black font-mono" style={{ color: '#17354b' }}>{value} <span className="text-[9px]" style={{ color: accent }}>{unit}</span></div>
        </div>
      ))}
    </div>
  </div>
);

export default ECGMeasurements;
