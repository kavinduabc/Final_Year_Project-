import { useState, useEffect, useRef } from 'react';
import {
  CloudUpload, FileText, CheckCircle2, X, Loader2,
  AlertCircle, User, ChevronDown, Upload,
} from 'lucide-react';
import api from '../api/axios';

const UploadSection = ({ onUploadSuccess }) => {
  const [heaFile, setHeaFile]           = useState(null);
  const [datFile, setDatFile]           = useState(null);
  const [isDragging, setIsDragging]     = useState(false);
  const [recordName, setRecordName]     = useState('');
  const [patients, setPatients]         = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [uploading, setUploading]       = useState(false);
  const [error, setError]               = useState('');
  const [success, setSuccess]           = useState('');
  const heaInputRef = useRef(null);
  const datInputRef = useRef(null);

  useEffect(() => {
    api.get('/api/patients')
      .then(r => {
        const pts = r.data.patients || [];
        setPatients(pts);
        if (pts.length) setSelectedPatientId(pts[0]._id);
      })
      .catch(() => setError('Could not load patients.'))
      .finally(() => setLoadingPatients(false));
  }, []);

  const assign = files => {
    files.forEach(f => {
      if (f.name.toLowerCase().endsWith('.hea')) setHeaFile(f);
      else if (f.name.toLowerCase().endsWith('.dat')) setDatFile(f);
    });
    setError('');
  };

  const clearFile = t => {
    if (t === 'hea') { setHeaFile(null); }
    else             { setDatFile(null); }
    const inputRef = t === 'hea' ? heaInputRef : datInputRef;
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleSubmit = async () => {
    setError(''); setSuccess('');
    if (!heaFile || !datFile)    return setError('Upload both .hea and .dat files.');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('heaFile', heaFile); fd.append('datFile', datFile);
      // Automatically select first patient and use file name for record name
      const pId = selectedPatientId || (patients.length > 0 ? patients[0]._id : 'P-00001');
      fd.append('patientId', pId); 
      fd.append('recordName', heaFile.name.split('.')[0] || '00001_hr');
      
      const up = await api.post('/api/ecg/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const { ecgRecord, prediction } = up.data;
      const patient = patients.find(p => p._id === pId) || null;
      let explainability = null;
      try {
        const xai = await api.post(`/api/ecg/${ecgRecord._id}/explain`);
        explainability = xai.data?.data?.explainability || xai.data?.explainability || null;
      } catch {}
      setSuccess('ECG uploaded and analysed!');
      onUploadSuccess({ patient, ecgRecord, prediction, explainability });
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Upload failed.');
    } finally { setUploading(false); }
  };

  // Automatically submit when both files are present
  useEffect(() => {
    if (heaFile && datFile && !uploading && !success) {
      handleSubmit();
    }
  }, [heaFile, datFile]);

  return (
    <div className="flex flex-col gap-5">
      <div className="card">
        <div className="card-header">
          <span className="card-title">Upload ECG Signal</span>
        </div>

        <div className="card-body">
          {/* Drop zone */}
          <div
          onDrop={e => { e.preventDefault(); setIsDragging(false); assign(Array.from(e.dataTransfer.files)); }}
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          className="rounded-xl border-2 border-dashed flex flex-col items-center gap-2 py-6 px-4 text-center transition-all cursor-pointer"
          style={{
            borderColor: isDragging ? '#2563eb' : '#cbd5e1',
            background: isDragging ? '#eff6ff' : '#f8fafc',
          }}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDragging ? 'bg-blue-100' : 'bg-slate-100'}`}>
            <CloudUpload size={20} className={isDragging ? 'text-blue-600' : 'text-slate-400'} />
          </div>
          <p className="text-[12px] font-medium text-slate-700">
            Drag &amp; drop your <strong className="text-blue-600">.hea</strong> and <strong className="text-blue-600">.dat</strong> files here
          </p>
          <p className="text-[11px] text-slate-400">or</p>
          <input ref={heaInputRef} type="file" accept=".hea" className="hidden" onChange={e => assign(Array.from(e.target.files))} />
          <input ref={datInputRef} type="file" accept=".dat" className="hidden" onChange={e => assign(Array.from(e.target.files))} />
          <div className="flex flex-wrap justify-center gap-2 w-full">
            <button
              type="button"
              onClick={() => { heaInputRef.current?.click(); }}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 transition-colors"
            >
              <Upload size={12} /> Choose .hea
            </button>
            <button
              type="button"
              onClick={() => { datInputRef.current?.click(); }}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-bold text-white bg-red-500 hover:bg-red-600 shadow-md shadow-red-500/20 transition-colors"
            >
              <Upload size={12} /> Choose .dat
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Uploaded Files Section */}
      {(heaFile || datFile) && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Uploaded Files</span>
          </div>
          <div className="card-body flex flex-col gap-3">
            {heaFile && <FilePill file={heaFile} label="Header File" color="#2563eb" onClear={() => clearFile('hea')} />}
            {datFile  && <FilePill file={datFile}  label="Data File"   color="#ef4444" onClear={() => clearFile('dat')} />}
            
            {uploading && (
               <div className="flex items-center gap-2 text-[12px] text-blue-600 font-semibold p-2 bg-blue-50 rounded-lg">
                 <Loader2 size={14} className="animate-spin" /> Analysing…
               </div>
            )}
            
            {error && (
              <div className="flex items-start gap-2 p-2.5 rounded-lg text-[12px] bg-red-50 border border-red-200 text-red-700">
                <AlertCircle size={13} className="shrink-0 mt-0.5" />{error}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const FilePill = ({ file, label, color, onClear }) => (
  <div
    className="flex items-center justify-between px-3 py-2 rounded-lg"
    style={{ background: '#f8fafc', border: `1px solid ${color}33`, borderLeft: `3px solid ${color}` }}
  >
    <div className="flex items-center gap-2 min-w-0">
      <div className="w-6 h-6 rounded flex items-center justify-center shrink-0" style={{ background: `${color}14` }}>
        <FileText size={12} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-slate-800 truncate">{file.name}</p>
        <p className="text-[10px] text-slate-400">{label} · {(file.size / 1024).toFixed(1)} KB</p>
      </div>
    </div>
    <div className="flex items-center gap-1.5 shrink-0">
      <CheckCircle2 size={13} className="text-emerald-500" />
      <button onClick={onClear} className="text-slate-300 hover:text-red-400 transition-colors">
        <X size={13} />
      </button>
    </div>
  </div>
);

export default UploadSection;
