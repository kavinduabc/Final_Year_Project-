import { Activity, ChevronRight, AlertCircle, CheckCircle } from 'lucide-react';

const METRICS = [
  { label: 'Heart Rate',   value: '87',  unit: 'bpm', status: 'Normal',   accent: '#00D084', isNormal: true  },
  { label: 'PR Interval',  value: '160', unit: 'ms',  status: 'Normal',   accent: '#00D084', isNormal: true  },
  { label: 'QRS Duration', value: '100', unit: 'ms',  status: 'Normal',   accent: '#00D084', isNormal: true  },
  { label: 'QT Interval',  value: '335', unit: 'ms',  status: 'Normal',   accent: '#00D084', isNormal: true  },
  { label: 'QTc (Bazett)', value: '385', unit: 'ms',  status: 'Normal',   accent: '#00D084', isNormal: true  },
  { label: 'RR Interval',  value: '696', unit: 'ms',  status: 'Normal',   accent: '#00D084', isNormal: true  },
  { label: 'P Axis',       value: '48',  unit: '°',   status: 'Normal',   accent: '#00D084', isNormal: true  },
  { label: 'QRS Axis',     value: '32',  unit: '°',   status: 'Normal',   accent: '#00D084', isNormal: true  },
  { label: 'T Axis',       value: '28',  unit: '°',   status: 'Normal',   accent: '#00D084', isNormal: true  },
];

const ECGMeasurements = () => (
  <div className="lc overflow-hidden">

    {/* Header */}
    <div className="lc-header">
      <div
        className="w-6 h-6 rounded-lg flex items-center justify-center"
        style={{ background: 'rgba(22,199,217,0.12)' }}
      >
        <Activity size={13} style={{ color: '#16C7D9' }} />
      </div>
      <span className="section-label" style={{ color: '#16C7D9' }}>ECG Measurements</span>
    </div>

    {/* Column headers */}
    <div
      className="grid grid-cols-3 px-4 py-2"
      style={{ background: '#FAFCFF', borderBottom: '1px solid #EEF3F9' }}
    >
      <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: '#98A8BA' }}>Parameter</span>
      <span className="text-[9px] font-bold uppercase tracking-wider text-center" style={{ color: '#98A8BA' }}>Value</span>
      <span className="text-[9px] font-bold uppercase tracking-wider text-right" style={{ color: '#98A8BA' }}>Status</span>
    </div>

    {/* Rows */}
    <div>
      {METRICS.map(({ label, value, unit, status, accent, isNormal }, i) => (
        <div
          key={label}
          className="stat-card grid grid-cols-3 items-center px-4 py-2.5"
          style={{
            background: i % 2 === 0 ? '#FFFFFF' : '#FAFCFF',
            borderBottom: '1px solid #EEF3F9',
          }}
        >
          {/* Parameter */}
          <span className="text-[11.5px] font-medium" style={{ color: '#63748A' }}>{label}</span>

          {/* Value */}
          <span className="text-[12px] font-bold font-mono text-center" style={{ color: '#10233F' }}>
            {value}
            <span className="text-[9px] font-semibold ml-0.5" style={{ color: accent }}> {unit}</span>
          </span>

          {/* Status badge */}
          <div className="flex justify-end">
            <span
              className="inline-flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-md"
              style={{
                background: isNormal ? 'rgba(0,208,132,0.09)' : 'rgba(255,77,79,0.09)',
                border: `1px solid ${isNormal ? 'rgba(0,208,132,0.22)' : 'rgba(255,77,79,0.22)'}`,
                color: isNormal ? '#00A86B' : '#FF4D4F',
                whiteSpace: 'nowrap',
              }}
            >
              {isNormal
                ? <CheckCircle size={8} />
                : <AlertCircle size={8} />
              }
              {status}
            </span>
          </div>
        </div>
      ))}
    </div>

    {/* Footer */}
    <div
      className="px-4 py-3 flex items-center justify-between"
      style={{ background: '#FAFCFF', borderTop: '1px solid #EEF3F9' }}
    >
      <span className="text-[10px]" style={{ color: '#98A8BA' }}>All intervals within range</span>
      <button
        className="flex items-center gap-1 text-[11px] font-semibold transition-all"
        style={{ color: '#1264E8' }}
        onMouseEnter={e => e.currentTarget.style.color = '#7C5CFC'}
        onMouseLeave={e => e.currentTarget.style.color = '#1264E8'}
      >
        View Full Report <ChevronRight size={12} />
      </button>
    </div>
  </div>
);

export default ECGMeasurements;
