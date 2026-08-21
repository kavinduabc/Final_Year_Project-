import React from 'react';
import { CheckCircle, FileQuestion, Server, Zap } from 'lucide-react';

const rows = (ecgRecord) => [
  { label: 'Record Name',    value: ecgRecord?.recordName,                                  mono: true },
  { label: 'Leads',          value: `${ecgRecord?.numberOfLeads ?? 12} leads` },
  { label: 'Sampling Rate',  value: ecgRecord?.samplingRate ? `${ecgRecord.samplingRate} Hz` : '500 Hz' },
  { label: 'Duration',       value: ecgRecord?.duration ? `${ecgRecord.duration} s` : '10.0 s' },
  { label: 'Format',         value: 'WFDB (.hea / .dat)' },
  { label: 'Status',         value: ecgRecord?.uploadStatus || '—', status: true },
];

const statusColor = (s) => ({
  'Completed': '#3fb950', 'Processing': '#e3b341',
  'Failed': '#f85149', 'Uploaded': '#2f81f7',
}[s] || '#8b949e');

const RecordInfo = ({ ecgRecord }) => {
  const noData = !ecgRecord;

  return (
    <div className="flex flex-col gap-3">
      {/* Info Card */}
      <div className="rounded-2xl overflow-hidden" style={{ background: '#ffffff', border: '1px solid #dfeaf1', boxShadow: '0 12px 30px rgba(30, 72, 95, 0.04)' }}>
        <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid #dfeaf1', background: '#f8fbfd' }}>
          <Server size={13} style={{ color: '#0c7da3' }} />
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#49657a' }}>Record Information</span>
        </div>
        <div className="p-4">
          {noData ? (
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <FileQuestion size={22} style={{ color: '#30363d' }} />
              <p className="text-sm" style={{ color: '#5b7282' }}>No record uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rows(ecgRecord).map(({ label, value, mono, status }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: '#49657a' }}>{label}</span>
                  <span
                    className={mono ? 'font-mono' : ''}
                    style={{
                      fontSize: 12, fontWeight: 600,
                      color: status ? statusColor(value) : '#17354b',
                    }}>
                    {value || '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Loaded badge */}
      {ecgRecord && (
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
          style={{ background: 'rgba(29,180,122,0.08)', border: '1px solid rgba(29,180,122,0.2)' }}>
          <CheckCircle size={15} style={{ color: '#1db47a', flexShrink: 0 }} />
          <div>
            <p className="text-xs font-bold" style={{ color: '#1db47a' }}>Signal Ready</p>
            <p className="text-[10px]" style={{ color: '#49657a' }}>ECG record is ready for analysis</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecordInfo;
