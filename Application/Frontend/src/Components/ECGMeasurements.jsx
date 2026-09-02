import { Heart, Activity, CheckCircle, AlertCircle } from 'lucide-react';

const Tile = ({ icon: Icon, label, value, unit, color, bg, border }) => (
  <div
    className="flex flex-col items-center gap-1 py-3 px-2 rounded-xl flex-1 min-w-[80px] text-center"
    style={{ background: bg, border: `1px solid ${border}` }}
  >
    <div className="flex items-center gap-1">
      <Icon size={12} style={{ color }} />
      <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide leading-tight">
        {label}
      </span>
    </div>
    <span className="text-2xl font-bold font-mono leading-none" style={{ color }}>{value}</span>
    <span className="text-[10px] font-medium text-slate-400">{unit}</span>
  </div>
);

const ECGMeasurements = ({ measurements }) => {
  const hasData = measurements?.detectionSuccess === true;
  const metrics = [
    { icon: Heart, label: 'Heart Rate', value: measurements?.heartRateBpm, unit: 'BPM', color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0' },
    { icon: Activity, label: 'QRS Duration', value: measurements?.qrsDurationMs, unit: 'ms', color: '#8b5cf6', bg: '#faf5ff', border: '#ddd6fe' },
    { icon: Activity, label: 'QT Interval', value: measurements?.qtIntervalMs, unit: 'ms', color: '#ec4899', bg: '#fdf2f8', border: '#fbcfe8' },
    { icon: Activity, label: 'RR Interval', value: measurements?.rrIntervalMs, unit: 'ms', color: '#f59e0b', bg: '#fffbeb', border: '#fde68a' },
  ];

  return (
    <div className="card">
      <div className="card-header">
        <div className="w-6 h-6 rounded-md bg-emerald-50 flex items-center justify-center">
          <Activity size={13} className="text-emerald-600" />
        </div>
        <span className="card-title">ECG Measurements</span>
        <div className={`ml-auto flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg ${hasData ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' : 'text-slate-500 bg-slate-50 border border-slate-200'}`}>
          {hasData ? <CheckCircle size={11} className="text-emerald-500" /> : <AlertCircle size={11} className="text-slate-400" />}
          {hasData ? `Measured from signal${measurements.detectionLead ? ` · Lead ${measurements.detectionLead}` : ''}` : 'Upload an ECG to measure intervals'}
        </div>
      </div>
      <div className="card-body">
        <div className="flex gap-3 flex-wrap">
          {metrics.map(m => <Tile key={m.label} {...m} value={m.value ?? '—'} />)}
        </div>
      </div>
    </div>
  );
};

export default ECGMeasurements;
