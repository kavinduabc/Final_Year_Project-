import { Activity, User, AlertTriangle, Download, Calendar, ChevronDown } from 'lucide-react';

const BottomBar = ({ patient, ecgRecord, prediction }) => {
  const handleDownload = () => {
    if (!patient || !prediction) { alert('Please upload and analyse an ECG first.'); return; }
    const lines = [
      '════════════════════════════════════════',
      '         AI-ECG ANALYSIS REPORT         ',
      '════════════════════════════════════════',
      '',
      '── PATIENT ───────────────────────────',
      `Patient ID   : ${patient.patientID || '—'}`,
      `Name         : ${patient.name || '—'}`,
      `Age          : ${patient.age || '—'} years`,
      `Gender       : ${patient.sex || '—'}`,
      `Weight       : ${patient.weight || '—'} kg`,
      '',
      '── ECG RECORD ────────────────────────',
      `Record Name  : ${ecgRecord?.recordName || '—'}`,
      `Status       : ${ecgRecord?.uploadStatus || '—'}`,
      '',
      '── AI RESULT ─────────────────────────',
      `Diagnosis    : ${prediction.disease}`,
      `Confidence   : ${prediction.confidence}%`,
      `Model        : ${prediction.modelName} v${prediction.modelVersion}`,
      `Inference    : ${prediction.processingTime}s`,
      '',
      '── PROBABILITIES ─────────────────────',
      ...Object.entries(prediction.probabilities || {}).map(([l, p]) => `  ${l.padEnd(32)}: ${p}%`),
      '',
      '════════════════════════════════════════',
      'DISCLAIMER: For research & education only.',
      'NOT a substitute for medical diagnosis.',
      '════════════════════════════════════════',
      `Generated: ${new Date().toLocaleString()}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = `ECG_Report_${patient.patientID}_${ecgRecord?.recordName || 'report'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const now     = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const conf        = prediction?.confidence ?? null;
  const isAbnormal  = prediction && prediction.disease !== 'Normal ECG (NORM)';
  const resultColor = isAbnormal ? '#FF4D4F' : '#00A86B';
  const resultBg    = isAbnormal ? 'rgba(255,77,79,0.09)' : 'rgba(0,208,132,0.09)';
  const resultBd    = isAbnormal ? 'rgba(255,77,79,0.22)' : 'rgba(0,208,132,0.22)';
  const resultLabel = isAbnormal ? 'Abnormal' : 'Normal';

  return (
    <div
      className="lc flex items-center gap-4 px-5 py-4"
      style={{ flexWrap: 'wrap' }}
    >
      {/* Pulse icon */}
      <div
        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 animate-float"
        style={{
          background: 'linear-gradient(135deg, #1264E8, #16C7D9)',
          boxShadow: '0 6px 18px rgba(18,100,232,0.28)',
        }}
      >
        <Activity size={20} style={{ color: '#ffffff' }} />
      </div>

      {/* Stat sections */}
      <div className="flex-1 min-w-0 grid grid-cols-2 md:grid-cols-5 gap-4 items-center">

        {/* Analysis Summary */}
        <div>
          <p className="text-[10px] uppercase tracking-wider font-bold mb-1" style={{ color: '#63748A' }}>
            Analysis Summary
          </p>
          <p className="text-xs font-bold" style={{ color: '#10233F' }}>
            ECG processed successfully
          </p>
          <p className="text-[10px]" style={{ color: '#98A8BA' }}>AI analysis completed</p>
        </div>

        {/* Patient */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(18,100,232,0.09)', border: '1px solid rgba(18,100,232,0.18)' }}
          >
            <User size={13} style={{ color: '#1264E8' }} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider" style={{ color: '#63748A' }}>Patient</p>
            <p className="text-xs font-bold truncate" style={{ color: '#10233F' }}>
              {patient?.patientID || '—'}
            </p>
            <p className="text-[10px] truncate font-medium" style={{ color: '#63748A' }}>
              {patient?.name || 'No patient'}
            </p>
          </div>
        </div>

        {/* Result */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(255,77,79,0.09)', border: '1px solid rgba(255,77,79,0.20)' }}
          >
            <AlertTriangle size={13} style={{ color: '#FF4D4F' }} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider" style={{ color: '#63748A' }}>Result</p>
            <p className="text-[11px] font-semibold truncate" style={{ color: '#10233F' }}>
              {prediction?.disease || 'Awaiting'}
            </p>
            {prediction && (
              <span
                className="text-[9px] font-bold px-2 py-0.5 rounded-md"
                style={{ background: resultBg, border: `1px solid ${resultBd}`, color: resultColor }}
              >
                {resultLabel}
              </span>
            )}
          </div>
        </div>

        {/* Confidence */}
        <div>
          <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#63748A' }}>Confidence</p>
          <p
            className="text-[26px] font-black font-mono leading-none"
            style={{ color: conf !== null ? '#FF9F43' : '#C8D9EE' }}
          >
            {conf !== null ? `${conf}%` : '—'}
          </p>
          {conf !== null && (
            <div
              className="h-1.5 rounded-full mt-1.5 overflow-hidden"
              style={{ background: '#EEF3F9', width: 72 }}
            >
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(conf, 100)}%`,
                  background: 'linear-gradient(90deg, #FF9F43, #FFD93D)',
                  boxShadow: '0 0 6px rgba(255,159,67,0.45)',
                }}
              />
            </div>
          )}
        </div>

        {/* Time */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'rgba(18,100,232,0.09)', border: '1px solid rgba(18,100,232,0.18)' }}
          >
            <Calendar size={13} style={{ color: '#1264E8' }} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider" style={{ color: '#63748A' }}>Time</p>
            <p className="text-xs font-bold" style={{ color: '#10233F' }}>{dateStr}</p>
            <p className="text-[10px]" style={{ color: '#98A8BA' }}>{timeStr}</p>
          </div>
        </div>
      </div>

      {/* Download Report Button */}
      <button
        id="download-report-btn"
        onClick={handleDownload}
        className="shrink-0 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all"
        style={{
          background: 'linear-gradient(135deg, #1264E8, #1677FF)',
          color: '#ffffff',
          boxShadow: '0 6px 20px rgba(18,100,232,0.30)',
          border: '1px solid rgba(18,100,232,0.20)',
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.boxShadow = '0 8px 26px rgba(18,100,232,0.45)';
          e.currentTarget.style.transform = 'translateY(-2px)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.boxShadow = '0 6px 20px rgba(18,100,232,0.30)';
          e.currentTarget.style.transform = 'translateY(0)';
        }}
      >
        <Download size={15} />
        Download Report
        <ChevronDown size={13} style={{ opacity: 0.7 }} />
      </button>
    </div>
  );
};

export default BottomBar;
