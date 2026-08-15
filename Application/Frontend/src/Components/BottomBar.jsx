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
    <div className="flex flex-col sm:flex-row gap-3 items-center">
      {/* Disclaimer */}
      <div className="flex-1 w-full flex items-start gap-3 px-4 py-3 rounded-xl"
        style={{ background: 'rgba(47,129,247,0.06)', border: '1px solid rgba(47,129,247,0.15)' }}>
        <Shield size={15} style={{ color: '#2f81f7', flexShrink: 0, marginTop: 1 }} />
        <p className="text-xs leading-relaxed" style={{ color: '#8b949e' }}>
          <span className="font-bold" style={{ color: '#2f81f7' }}>Research Use Only.</span>{' '}
          This AI analysis is for research and educational purposes only and should not replace professional medical diagnosis.
        </p>
      </div>

      {/* Download */}
      <button id="download-report-btn" onClick={handleDownload}
        className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all"
        style={{
          background: 'linear-gradient(135deg, #1f6feb, #2f81f7)',
          color: '#fff',
          boxShadow: '0 0 20px rgba(47,129,247,0.25)',
          border: '1px solid rgba(47,129,247,0.4)',
        }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 0 28px rgba(47,129,247,0.4)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 0 20px rgba(47,129,247,0.25)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
        <Download size={16} />
        Download Report
      </button>
    </div>
  );
};

export default BottomBar;
