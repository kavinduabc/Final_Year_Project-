import React, { useState, useEffect, useRef } from 'react';
import { CloudUpload, FileText, CheckCircle2, X, Loader2, AlertCircle, ChevronDown, User, Zap } from 'lucide-react';
import api from '../api/axios';

const S = {
  card: { background: '#f8fbfd', border: '1px solid #dfeaf1', borderRadius: 14 },
  label: { color: '#5b7282', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6, display: 'block' },
  input: {
    width: '100%', background: '#ffffff', border: '1px solid #cfe1eb',
    borderRadius: 10, padding: '9px 12px', fontSize: 13, color: '#17354b',
    outline: 'none', transition: 'border-color 0.15s',
    fontFamily: 'Inter, sans-serif',
  },
  select: {
    width: '100%', background: '#ffffff', border: '1px solid #cfe1eb',
    borderRadius: 10, padding: '9px 12px', fontSize: 13, color: '#17354b',
    outline: 'none', appearance: 'none', cursor: 'pointer',
    fontFamily: 'Inter, sans-serif',
  },
};

const UploadSection = ({ onUploadSuccess }) => {
  const [heaFile, setHeaFile]             = useState(null);
  const [datFile, setDatFile]             = useState(null);
  const [isDragging, setIsDragging]       = useState(false);
  const [recordName, setRecordName]       = useState('');
  const [patients, setPatients]           = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [loadingPatients, setLoadingPatients]      = useState(true);
  const [uploading, setUploading]         = useState(false);
  const [error, setError]                 = useState('');
  const [success, setSuccess]             = useState('');
  const heaInputRef = useRef(null);
  const datInputRef = useRef(null);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await api.get('/api/patients');
        setPatients(res.data.patients || []);
        if (res.data.patients?.length > 0) setSelectedPatientId(res.data.patients[0]._id);
      } catch { setError('Could not load patients. Is the backend running?'); }
      finally { setLoadingPatients(false); }
    };
    fetchPatients();
  }, []);

  const assignFiles = (files) => {
    files.forEach(f => {
      const n = f.name.toLowerCase();
      if (n.endsWith('.hea')) setHeaFile(f);
      else if (n.endsWith('.dat')) setDatFile(f);
    });
    setError('');
  };

  const handleDrop = (e) => {
    e.preventDefault(); setIsDragging(false);
    assignFiles(Array.from(e.dataTransfer.files));
  };

  const clearFile = (type) => {
    if (type === 'hea') { setHeaFile(null); if (heaInputRef.current) heaInputRef.current.value = ''; }
    else { setDatFile(null); if (datInputRef.current) datInputRef.current.value = ''; }
  };

  const handleSubmit = async () => {
    setError(''); setSuccess('');
    if (!heaFile || !datFile) { setError('Please upload both the .hea and .dat files.'); return; }
    if (!selectedPatientId) { setError('Please select a patient.'); return; }
    if (!recordName.trim()) { setError('Please enter a record name.'); return; }

    setUploading(true);
    try {
      // Step 1: Upload ECG files
      const fd = new FormData();
      fd.append('heaFile', heaFile); fd.append('datFile', datFile);
      fd.append('patientId', selectedPatientId); fd.append('recordName', recordName.trim());
      const uploadRes = await api.post('/api/ecg/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const { ecgRecord, prediction } = uploadRes.data;
      const patient = patients.find(p => p._id === selectedPatientId) || null;

      // Step 2: Call /predict-explain for XAI results (non-blocking on failure)
      let explainability = null;
      try {
        const xaiRes = await api.post(`/api/ecg/${ecgRecord._id}/explain`);
        explainability = xaiRes.data?.data?.explainability || xaiRes.data?.explainability || null;
      } catch (xaiErr) {
        console.warn('XAI pipeline failed (non-critical):', xaiErr.message);
      }

      setSuccess('ECG uploaded and analysed successfully!');
      onUploadSuccess({ patient, ecgRecord, prediction, explainability });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Upload failed. Please try again.');
    } finally { setUploading(false); }
  };

  const bothReady = heaFile && datFile;

  return (
    <div className="flex flex-col gap-4">

      {/* Patient Selector */}
      <div>
        <span style={S.label}>Patient</span>
        {loadingPatients ? (
          <div className="flex items-center gap-2 p-3 rounded-lg text-sm" style={{ background: '#edf5f8', border: '1px solid #dfeaf1', color: '#49657a' }}>
            <Loader2 size={14} className="animate-spin" /> Loading patients…
          </div>
        ) : (
          <div className="relative">
            <User size={13} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#5b7282' }} />
            <select id="patient-select" value={selectedPatientId}
              onChange={e => setSelectedPatientId(e.target.value)}
              style={{ ...S.select, paddingLeft: 30 }}>
              {patients.length === 0
                ? <option value="">No patients found</option>
                : patients.map(p => <option key={p._id} value={p._id}>{p.patientID} — {p.name}</option>)
              }
            </select>
            <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#5b7282' }} />
          </div>
        )}
      </div>

      {/* Record Name */}
      <div>
        <span style={S.label}>Record Name</span>
        <input id="record-name-input" type="text" placeholder="e.g. 00001_hr"
          value={recordName} onChange={e => { setRecordName(e.target.value); setError(''); }}
          style={S.input}
          onFocus={e => e.target.style.borderColor = '#2f81f7'}
          onBlur={e => e.target.style.borderColor = '#30363d'} />
      </div>

      {/* Drop Zone */}
      <div>
        <span style={S.label}>Upload Signal Files</span>
        <div
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          style={{
            border: `1.5px dashed ${isDragging ? '#0c7da3' : '#cfe1eb'}`,
            borderRadius: 14, padding: '20px 16px',
            background: isDragging ? 'rgba(12,125,163,0.07)' : '#f8fbfd',
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s',
          }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-2.5"
            style={{ background: isDragging ? 'rgba(12,125,163,0.12)' : '#edf5f8' }}>
            <CloudUpload size={20} style={{ color: isDragging ? '#0c7da3' : '#49657a' }} />
          </div>
          <p className="text-sm mb-1" style={{ color: '#49657a' }}>
            Drop <strong style={{ color: '#17354b' }}>.hea</strong> & <strong style={{ color: '#17354b' }}>.dat</strong> files
          </p>
          <p className="text-xs mb-3" style={{ color: '#5b7282' }}>or browse below</p>
          <input ref={heaInputRef} type="file" accept=".hea" className="hidden" id="hea-input"
            onChange={e => assignFiles(Array.from(e.target.files))} />
          <input ref={datInputRef} type="file" accept=".dat" className="hidden" id="dat-input"
            onChange={e => assignFiles(Array.from(e.target.files))} />
          <div className="flex gap-2">
            <button onClick={() => heaInputRef.current?.click()}
              className="text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors"
              style={{ background: 'rgba(12,125,163,0.10)', color: '#0c7da3', border: '1px solid rgba(12,125,163,0.20)' }}>
              Browse .hea
            </button>
            <button onClick={() => datInputRef.current?.click()}
              className="text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors"
              style={{ background: 'rgba(40,167,69,0.10)', color: '#1aa86c', border: '1px solid rgba(40,167,69,0.20)' }}>
              Browse .dat
            </button>
          </div>
        </div>
      </div>

      {/* File Previews */}
      {(heaFile || datFile) && (
        <div className="space-y-2">
          {heaFile && <FileRow file={heaFile} label="Header (.hea)" accent="#2f81f7" onClear={() => clearFile('hea')} />}
          {datFile  && <FileRow file={datFile}  label="Signal (.dat)"  accent="#f85149" onClear={() => clearFile('dat')} />}
        </div>
      )}

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg text-xs"
          style={{ background: 'rgba(248,81,73,0.08)', border: '1px solid rgba(248,81,73,0.25)', color: '#f85149' }}>
          <AlertCircle size={13} className="shrink-0 mt-0.5" />{error}
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg text-xs"
          style={{ background: 'rgba(63,185,80,0.08)', border: '1px solid rgba(63,185,80,0.25)', color: '#3fb950' }}>
          <CheckCircle2 size={13} className="shrink-0 mt-0.5" />{success}
        </div>
      )}

      {/* Analyse Button */}
      <button id="analyse-ecg-btn" onClick={handleSubmit}
        disabled={uploading || !heaFile || !datFile}
        className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
        style={{
          background: uploading || !bothReady
            ? '#edf5f8'
            : 'linear-gradient(135deg, #0c7da3, #16a7ba)',
          color: uploading || !bothReady ? '#5b7282' : '#fff',
          border: `1px solid ${uploading || !bothReady ? '#dfeaf1' : 'transparent'}`,
          boxShadow: uploading || !bothReady ? 'none' : '0 12px 28px rgba(12,125,163,0.22)',
          cursor: uploading || !bothReady ? 'not-allowed' : 'pointer',
        }}>
        {uploading ? (
          <><Loader2 size={15} className="animate-spin" /> Analysing ECG…</>
        ) : (
          <><Zap size={15} /> Upload & Analyse</>
        )}
      </button>
    </div>
  );
};

const FileRow = ({ file, label, accent, onClear }) => (
  <div className="flex items-center justify-between px-3 py-2.5 rounded-lg"
    style={{ background: '#0d1117', border: `1px solid ${accent}28` }}>
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: `${accent}18` }}>
        <FileText size={13} style={{ color: accent }} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold truncate" style={{ color: '#17354b' }}>{file.name}</p>
        <p className="text-[10px]" style={{ color: '#5b7282' }}>{label} · {(file.size / 1024).toFixed(1)} KB</p>
      </div>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      <CheckCircle2 size={13} style={{ color: '#3fb950' }} />
      <button onClick={onClear} style={{ color: '#5b7282' }}
        onMouseEnter={e => e.currentTarget.style.color = '#eb5d67'}
        onMouseLeave={e => e.currentTarget.style.color = '#5b7282'}>
        <X size={14} />
      </button>
    </div>
  </div>
);

export default UploadSection;
