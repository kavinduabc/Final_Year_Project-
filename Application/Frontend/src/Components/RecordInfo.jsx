import { CheckCircle, FileQuestion, Server } from 'lucide-react';

const rows = ecgRecord => [
  { label: 'Record Name',   value: ecgRecord?.recordName,                                    mono: true },
  { label: 'Leads',         value: `${ecgRecord?.numberOfLeads ?? 12} leads` },
  { label: 'Sampling Rate', value: ecgRecord?.samplingRate ? `${ecgRecord.samplingRate} Hz` : '500 Hz' },
  { label: 'Duration',      value: ecgRecord?.duration ? `${ecgRecord.duration} s` : '10.0 s' },
  { label: 'Format',        value: 'WFDB (.hea / .dat)' },
  { label: 'Status',        value: ecgRecord?.uploadStatus || '—', status: true },
];

const statusColor = s => ({
  Completed:  '#00D084',
  Processing: '#FF9F43',
  Failed:     '#FF4D4F',
  Uploaded:   '#1264E8',
}[s] || '#98A8BA');

const statusBg = s => ({
  Completed:  'rgba(0,208,132,0.09)',
  Processing: 'rgba(255,159,67,0.09)',
  Failed:     'rgba(255,77,79,0.09)',
  Uploaded:   'rgba(18,100,232,0.09)',
}[s] || 'rgba(0,0,0,0.04)');

const RecordInfo = ({ ecgRecord }) => {
  const noData = !ecgRecord;

  return (
    <div className="flex flex-col gap-3">
      {/* Info Card */}
      <div className="lc overflow-hidden">
        {/* Header */}
        <div className="lc-header">
          <div
            className="w-6 h-6 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(18,100,232,0.10)' }}
          >
            <Server size={13} style={{ color: '#1264E8' }} />
          </div>
          <span className="section-label">Record Information</span>
        </div>

        <div className="p-4">
          {noData ? (
            <div className="flex flex-col items-center gap-3 py-5 text-center">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: '#EEF3F9' }}
              >
                <FileQuestion size={22} style={{ color: '#98A8BA' }} />
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: '#63748A' }}>No record uploaded</p>
                <p className="text-xs mt-0.5" style={{ color: '#98A8BA' }}>Upload an ECG to see details</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-0">
              {rows(ecgRecord).map(({ label, value, mono, status }, i) => (
                <div
                  key={label}
                  className="flex items-center justify-between py-2.5"
                  style={{
                    borderBottom: i < rows(ecgRecord).length - 1 ? '1px solid #EEF3F9' : 'none',
                  }}
                >
                  <span className="text-xs" style={{ color: '#63748A' }}>{label}</span>
                  {status ? (
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                      style={{
                        background: statusBg(value),
                        color: statusColor(value),
                        border: `1px solid ${statusColor(value)}30`,
                      }}
                    >
                      {value}
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#10233F',
                        fontFamily: mono ? "'JetBrains Mono', monospace" : 'inherit',
                      }}
                    >
                      {value || '—'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Loaded badge */}
      {ecgRecord && (
        <div
          className="flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{
            background: 'rgba(0,208,132,0.07)',
            border: '1px solid rgba(0,208,132,0.22)',
          }}
        >
          <CheckCircle size={16} style={{ color: '#00D084', flexShrink: 0 }} />
          <div>
            <p className="text-xs font-bold" style={{ color: '#00A86B' }}>
              ECG uploaded and analysed successfully!
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: '#63748A' }}>
              Record is ready for clinical review
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecordInfo;
