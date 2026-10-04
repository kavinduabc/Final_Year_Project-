import { X, Download, Mail, Printer, User, Activity, FileText } from 'lucide-react';

const FullReportModal = ({ patient, ecgRecord, prediction, onClose }) => {
  if (!patient || !prediction) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm print:hidden">
        <div className="bg-[#040C23] border border-slate-700 p-8 rounded-2xl max-w-md w-full text-center">
          <Activity className="mx-auto text-blue-500 mb-4" size={48} />
          <h2 className="text-xl font-bold text-white mb-2">No Data Available</h2>
          <p className="text-slate-400 mb-6">
            Please upload and analyze an ECG record before generating a report.
          </p>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(`AI-ECG Analysis Report - Patient: ${patient.patientID || 'Unknown'}`);
    const bodyText = `
AI-ECG ANALYSIS REPORT

--- Patient Details ---
ID: ${patient.patientID || 'N/A'}
Name: ${patient.name || 'N/A'}
Age: ${patient.age || 'N/A'}
Gender: ${patient.sex || 'N/A'}
Weight: ${patient.weight || 'N/A'} kg

--- Record Details ---
Record Name: ${ecgRecord?.recordName || 'N/A'}
Status: ${ecgRecord?.uploadStatus || 'N/A'}

--- Prediction Results ---
Diagnosis: ${prediction.disease}
Confidence: ${prediction.confidence}%
Model: ${prediction.modelName} v${prediction.modelVersion}

Disclaimer: This AI analysis is for research and educational purposes only and should not replace professional medical diagnosis.
    `.trim();

    const body = encodeURIComponent(bodyText);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 sm:p-8 report-modal-overlay">
      
      {/* Modal Container */}
      <div className="bg-[#0a1228] border border-slate-800 rounded-2xl w-full max-w-4xl max-h-full flex flex-col shadow-2xl relative report-modal-container">
        
        {/* Header - Hidden when printing */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
              <FileText className="text-blue-500" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Full Medical Report</h2>
              <p className="text-xs text-slate-400">Generated on {new Date().toLocaleString()}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 custom-scrollbar report-print-area bg-white text-black">
          
          {/* Printable Header */}
          <div className="hidden print:flex items-center justify-between border-b-2 border-slate-200 pb-6 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">AI-ECG Analysis Report</h1>
              <p className="text-sm text-slate-500 mt-1">Smart Cardiac Analysis System</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-700">Date: {new Date().toLocaleDateString()}</p>
              <p className="text-sm text-slate-500">Time: {new Date().toLocaleTimeString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Patient Info Section */}
            <div className="border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                <User className="text-blue-600" size={18} />
                <h3 className="text-base font-bold text-slate-800">Patient Details</h3>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Patient ID:</span> <span className="font-semibold">{patient.patientID || '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Name:</span> <span className="font-semibold">{patient.name || '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Age:</span> <span className="font-semibold">{patient.age || '—'} yrs</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Gender:</span> <span className="font-semibold">{patient.sex || '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Weight:</span> <span className="font-semibold">{patient.weight || '—'} kg</span></div>
              </div>
            </div>

            {/* Record Info Section */}
            <div className="border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                <Activity className="text-indigo-600" size={18} />
                <h3 className="text-base font-bold text-slate-800">Record Information</h3>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Record Name:</span> <span className="font-semibold">{ecgRecord?.recordName || '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Upload Status:</span> <span className="font-semibold">{ecgRecord?.uploadStatus || '—'}</span></div>
                {ecgRecord?.fileSize && (
                  <div className="flex justify-between"><span className="text-slate-500">File Size:</span> <span className="font-semibold">{(ecgRecord.fileSize / 1024).toFixed(2)} KB</span></div>
                )}
              </div>
            </div>
          </div>

          {/* AI Prediction Section */}
          <div className="mt-8 border border-slate-200 rounded-xl p-5 shadow-sm bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2">AI Diagnosis Results</h3>
            
            <div className="flex flex-col md:flex-row items-center gap-6 mb-6">
              <div className="w-full md:w-1/2 p-4 bg-white rounded-lg border border-slate-100 shadow-sm text-center">
                <p className="text-sm text-slate-500 uppercase tracking-wider font-semibold mb-1">Primary Diagnosis</p>
                <p className={`text-2xl font-bold ${prediction.disease === 'Normal' ? 'text-green-600' : 'text-rose-600'}`}>
                  {prediction.disease}
                </p>
              </div>
              
              <div className="w-full md:w-1/2 p-4 bg-white rounded-lg border border-slate-100 shadow-sm text-center">
                <p className="text-sm text-slate-500 uppercase tracking-wider font-semibold mb-1">Confidence Score</p>
                <div className="flex items-center justify-center gap-2">
                  <p className="text-2xl font-bold text-blue-600">{prediction.confidence}%</p>
                </div>
              </div>
            </div>

            {/* Probabilities */}
            {prediction.probabilities && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-slate-700 mb-3">Probability Distribution:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(prediction.probabilities).map(([label, prob]) => (
                    <div key={label} className="flex items-center justify-between text-sm p-2 bg-white rounded border border-slate-100">
                      <span className="text-slate-600">{label}</span>
                      <span className="font-medium">{prob}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 text-xs text-slate-400 flex flex-col gap-1">
              <p>Model Used: {prediction.modelName} v{prediction.modelVersion}</p>
              <p>Processing Time: {prediction.processingTime}s</p>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="mt-8 p-4 bg-amber-50 border-l-4 border-amber-500 rounded-r-lg text-amber-800 text-sm">
            <p className="font-bold mb-1">DISCLAIMER</p>
            <p>This AI-generated analysis is for research and educational purposes only. It is not a substitute for professional medical diagnosis, advice, or treatment.</p>
          </div>
          
        </div>

        {/* Footer Actions - Hidden when printing */}
        <div className="p-5 border-t border-slate-800 flex justify-end gap-4 shrink-0 print:hidden bg-[#0a1228] rounded-b-2xl">
          <button
            onClick={handleEmailShare}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white transition-colors"
          >
            <Mail size={16} />
            Share via Email
          </button>
          
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-500/20 transition-all"
          >
            <Printer size={16} />
            Download PDF / Print
          </button>
        </div>
        
      </div>
    </div>
  );
};

export default FullReportModal;
