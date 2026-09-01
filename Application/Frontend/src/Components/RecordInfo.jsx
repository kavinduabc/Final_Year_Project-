import { CheckCircle, FileQuestion, Server } from 'lucide-react';

const ROWS = ecg => [
  { label: 'Record Name',   value: ecg?.recordName,                                          mono: true },
  { label: 'Leads',         value: `${ecg?.numberOfLeads ?? 12}` },
  { label: 'Sampling Rate', value: ecg?.samplingRate ? `${ecg.samplingRate} Hz` : '500 Hz' },
  { label: 'Samples',       value: ecg?.totalSamples  ? `${ecg.totalSamples}` : '5000' },
  { label: 'Duration',      value: ecg?.duration      ? `${ecg.duration}.00 sec` : '10.00 sec' },
  { label: 'Format',        value: 'WFDB (hea/dat)' },
];

const ST = {
  Completed:  { bg: '#d1fae5', color: '#065f46', border: '#a7f3d0' },
  Processing: { bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  Failed:     { bg: '#fee2e2', color: '#991b1b', border: '#fecaca' },
  Uploaded:   { bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe' },
};
const getST = s => ST[s] ?? { bg: '#f1f5f9', color: '#64748b', border: '#e2e8f0' };

const RecordInfo = ({ ecgRecord }) => {
  const empty = !ecgRecord;
  return (
    <div className="card">
      <div className="card-header">
        <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center">
          <Server size={13} className="text-blue-600" />
        </div>
        <span className="card-title">Record Information</span>
      </div>

      <div className="card-body">
        {empty ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
              <FileQuestion size={22} className="text-slate-400" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-slate-700">No record uploaded</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Upload an ECG to see details</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ROWS(ecgRecord).map(({ label, value, mono }) => (
              <div key={label} className="flex items-center justify-between py-2">
                <span className="text-[12px] text-slate-500">{label}</span>
                <span
                  className="text-[12px] font-semibold text-slate-900"
                  style={{ fontFamily: mono ? 'JetBrains Mono,monospace' : 'inherit' }}
                >
                  {value || '—'}
                </span>
              </div>
            ))}
            {/* Status row */}
            <div className="flex items-center justify-between py-2">
              <span className="text-[12px] text-slate-500">Status</span>
              {(() => {
                const st = getST(ecgRecord.uploadStatus);
                return (
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
                    style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}` }}
                  >
                    {ecgRecord.uploadStatus || '—'}
                  </span>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* Success notice */}
      {ecgRecord && (
        <div className="mx-3 mb-3 flex items-start gap-2 px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
          <CheckCircle size={14} className="text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-[12px] font-semibold text-emerald-800">File Loaded Successfully</p>
            <p className="text-[11px] text-emerald-600">ECG signal is ready for analysis</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecordInfo;
