import { Info, Download } from 'lucide-react';

/* Matches image: blue info banner + download button at bottom */
const BottomBar = ({ patient, ecgRecord, prediction }) => {
  const handleDownload = () => {
    if (!patient || !prediction) { alert('Please upload and analyse an ECG first.'); return; }
    const lines = [
      '----------------------------------------',
      '         AI-ECG ANALYSIS REPORT         ',
      '----------------------------------------',
      '',
      `Patient ID   : ${patient.patientID || '-'}`,
      `Name         : ${patient.name      || '-'}`,
      `Age          : ${patient.age       || '-'} years`,
      `Gender       : ${patient.sex       || '-'}`,
      `Weight       : ${patient.weight    || '-'} kg`,
      '',
      `Record Name  : ${ecgRecord?.recordName   || '-'}`,
      `Status       : ${ecgRecord?.uploadStatus || '-'}`,
      '',
      `Diagnosis    : ${prediction.disease}`,
      `Confidence   : ${prediction.confidence}%`,
      `Model        : ${prediction.modelName} v${prediction.modelVersion}`,
      `Inference    : ${prediction.processingTime}s`,
      '',
      ...Object.entries(prediction.probabilities || {}).map(([l,p]) => `  ${l.padEnd(32)}: ${p}%`),
      '',
      'DISCLAIMER: For research & education only.',
      'NOT a substitute for medical diagnosis.',
      '----------------------------------------',
      `Generated: ${new Date().toLocaleString()}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `ECG_Report_${patient.patientID}_${ecgRecord?.recordName || 'report'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="flex items-center justify-between gap-4 px-5 py-3 rounded-xl"
      style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
          <Info size={14} className="text-blue-600" />
        </div>
        <p className="text-[12px] font-medium text-blue-800 leading-snug">
          This AI analysis is for research and educational purposes only and should not replace professional medical diagnosis.
        </p>
      </div>
      <button
        onClick={handleDownload}
        className="flex items-center justify-center gap-2 px-8 py-2.5 rounded-lg text-[13px] font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:-translate-y-0.5 transition-all duration-300 shrink-0"
      >
        <Download size={13} />
        Download Report (TXT)
      </button>
    </div>
  );
};

export default BottomBar;
