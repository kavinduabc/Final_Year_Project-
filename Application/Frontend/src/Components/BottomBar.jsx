import React from 'react';
import { Info, Download, Shield } from 'lucide-react';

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

  return (
    <div className="flex items-center gap-3 rounded-2xl px-4 py-3"
      style={{ background: 'linear-gradient(180deg, #ffffff 0%, #eef7fb 100%)', border: '1px solid #dfeaf1', boxShadow: '0 10px 24px rgba(30, 72, 95, 0.04)' }}>
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #0ca0c8, #2d8df7)', boxShadow: '0 12px 22px rgba(45, 141, 247, 0.20)' }}>
          <Shield size={18} style={{ color: '#fff' }} />
        </div>
        <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-4 gap-3 items-center text-xs">
          <div>
            <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: '#5b7282' }}>Analysis Summary</p>
            <p className="text-sm font-bold mt-1" style={{ color: '#17354b' }}>ECG processed successfully</p>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#eef5f9', color: '#0c7da3' }}>
              <Info size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: '#5b7282' }}>Patient</p>
              <p className="font-semibold truncate" style={{ color: '#17354b' }}>{patient?.name || '—'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#fff0f0', color: '#e35a5a' }}>
              <Shield size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: '#5b7282' }}>Result</p>
              <p className="font-semibold truncate" style={{ color: '#e35a5a' }}>{prediction?.disease || 'Awaiting'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#ebf9f5', color: '#1db47a' }}>
              <Download size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: '#5b7282' }}>Time</p>
              <p className="font-semibold truncate" style={{ color: '#17354b' }}>{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            </div>
          </div>
        </div>
      </div>

      <button id="download-report-btn" onClick={handleDownload}
        className="shrink-0 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all"
        style={{
          background: 'linear-gradient(135deg, #0c7da3, #17a2b8)',
          color: '#fff',
          boxShadow: '0 12px 26px rgba(12,125,163,0.22)',
          border: '1px solid rgba(12,125,163,0.25)',
        }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 16px 30px rgba(12,125,163,0.3)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 12px 26px rgba(12,125,163,0.22)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
        <Download size={16} />
        Download Report
      </button>
    </div>
  );
};

export default BottomBar;
