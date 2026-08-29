import { useState, useEffect, useRef } from 'react';
import {
  CloudUpload, FileText, CheckCircle2, X, Loader2,
  AlertCircle, ChevronDown, User, Zap, Upload
} from 'lucide-react';
import api from '../api/axios';

/* ── Shared input style ── */
const inputSt = {
  width: '100%',
  background: '#FFFFFF',
  border: '1px solid #DCE7F2',
  borderRadius: 8,
  padding: '9px 12px',
  fontSize: 13,
  color: '#10233F',
  outline: 'none',
  transition: 'border-color 0.15s, box-shadow 0.15s',
  fontFamily: 'Inter, sans-serif',
};

const labelSt = {
  display: 'block',
  fontSize: 10,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.10em',
  color: '#63748A',
  marginBottom: 6,
};

const focusIn  = e => { e.target.style.borderColor = '#1264E8'; e.target.style.boxShadow = '0 0 0 3px rgba(18,100,232,0.10)'; };
const focusOut = e => { e.target.style.borderColor = '#DCE7F2'; e.target.style.boxShadow = 'none'; };

const UploadSection = ({ onUploadSuccess }) => {
  const [heaFile, setHeaFile]                   = useState(null);
  const [datFile, setDatFile]                   = useState(null);
  const [isDragging, setIsDragging]             = useState(false);
  const [recordName, setRecordName]             = useState('');
  const [patients, setPatients]                 = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [loadingPatients, setLoadingPatients]   = useState(true);
  const [uploading, setUploading]               = useState(false);
  const [error, setError]                       = useState('');
  const [success, setSuccess]                   = useState('');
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

  const assignFiles = files => {
    files.forEach(f => {
      const n = f.name.toLowerCase();
      if (n.endsWith('.hea')) setHeaFile(f);
      else if (n.endsWith('.dat')) setDatFile(f);
    });
    setError('');
  };

  const handleDrop = e => {
    e.preventDefault(); setIsDragging(false);
    assignFiles(Array.from(e.dataTransfer.files));
  };

  const clearFile = type => {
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
      const fd = new FormData();
      fd.append('heaFile', heaFile); fd.append('datFile', datFile);
      fd.append('patientId', selectedPatientId); fd.append('recordName', recordName.trim());
      const uploadRes = await api.post('/api/ecg/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const { ecgRecord, prediction } = uploadRes.data;
      const patient = patients.find(p => p._id === selectedPatientId) || null;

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
    <div
      className="lc flex flex-col"
      style={{ overflow: 'hidden' }}
    >
      {/* Card header */}
      <div className="lc-header">
        <div
          className="w-6 h-6 rounded-lg flex items-center justify-center"
          style={{ background: 'rgba(18,100,232,0.10)' }}
        >
          <Upload size={13} style={{ color: '#1264E8' }} />
        </div>
        <span className="section-label">Clinical Intake</span>
      </div>

      <div className="p-4 flex flex-col gap-4">

        {/* Patient Selector */}
        <div>
          <span style={labelSt}>Select Patient</span>
          {loadingPatients ? (
            <div
              className="flex items-center gap-2 p-3 rounded-lg text-sm"
              style={{ background: '#F4F8FC', border: '1px solid #DCE7F2', color: '#63748A' }}
            >
              <Loader2 size={14} className="animate-spin" style={{ color: '#1264E8' }} />
              Loading patients…
            </div>
          ) : (
            <div className="relative">
              <User size={13} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#98A8BA' }} />
              <select
                id="patient-select"
                value={selectedPatientId}
                onChange={e => setSelectedPatientId(e.target.value)}
                style={{ ...inputSt, paddingLeft: 32, appearance: 'none', cursor: 'pointer' }}
                onFocus={focusIn}
                onBlur={focusOut}
              >
                {patients.length === 0
                  ? <option value="">No patients found</option>
                  : patients.map(p => <option key={p._id} value={p._id}>{p.patientID} — {p.name}</option>)
                }
              </select>
              <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#98A8BA' }} />
            </div>
          )}
        </div>

        {/* Record Name */}
        <div>
          <span style={labelSt}>Record Name</span>
          <input
            id="record-name-input"
            type="text"
            placeholder="e.g. 00001_hr"
            value={recordName}
            onChange={e => { setRecordName(e.target.value); setError(''); }}
            style={inputSt}
            onFocus={focusIn}
            onBlur={focusOut}
          />
        </div>

        {/* Drop Zone */}
        <div>
          <span style={labelSt}>Upload ECG Files</span>
          <div
            onDrop={handleDrop}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            style={{
              border: `2px dashed ${isDragging ? '#1264E8' : '#C8D9EE'}`,
              borderRadius: 12,
              padding: '22px 16px',
              background: isDragging ? 'rgba(18,100,232,0.04)' : '#FAFCFF',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center mb-3"
              style={{
                background: isDragging ? 'rgba(18,100,232,0.12)' : '#EEF3F9',
                transition: 'background 0.2s',
              }}
            >
              <CloudUpload size={22} style={{ color: isDragging ? '#1264E8' : '#63748A' }} />
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: '#10233F' }}>
              Drop <strong style={{ color: '#1264E8' }}>.hea</strong> &{' '}
              <strong style={{ color: '#1264E8' }}>.dat</strong> files
            </p>
            <p className="text-xs mb-4" style={{ color: '#98A8BA' }}>or browse below</p>

            <input ref={heaInputRef} type="file" accept=".hea" className="hidden" id="hea-input"
              onChange={e => assignFiles(Array.from(e.target.files))} />
            <input ref={datInputRef} type="file" accept=".dat" className="hidden" id="dat-input"
              onChange={e => assignFiles(Array.from(e.target.files))} />

            <div className="flex gap-2">
              <button
                onClick={() => heaInputRef.current?.click()}
                className="text-xs px-4 py-2 rounded-lg font-semibold transition-all"
                style={{
                  background: 'rgba(18,100,232,0.08)',
                  color: '#1264E8',
                  border: '1px solid rgba(18,100,232,0.20)',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(18,100,232,0.14)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(18,100,232,0.08)'}
              >
                Browse .hea
              </button>
              <button
                onClick={() => datInputRef.current?.click()}
                className="text-xs px-4 py-2 rounded-lg font-semibold transition-all"
                style={{
                  background: 'rgba(0,208,132,0.08)',
                  color: '#00A86B',
                  border: '1px solid rgba(0,208,132,0.22)',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,208,132,0.14)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,208,132,0.08)'}
              >
                Browse .dat
              </button>
            </div>
          </div>
        </div>

        {/* File Previews */}
        {(heaFile || datFile) && (
          <div className="flex flex-col gap-2">
            {heaFile && <FileRow file={heaFile} label="Header (.hea)" accent="#1264E8" onClear={() => clearFile('hea')} />}
            {datFile  && <FileRow file={datFile}  label="Signal (.dat)"  accent="#00D084" onClear={() => clearFile('dat')} />}
          </div>
        )}

        {/* Error / Success */}
        {error && (
          <div
            className="flex items-start gap-2 px-3 py-2.5 rounded-lg text-xs"
            style={{ background: 'rgba(255,77,79,0.07)', border: '1px solid rgba(255,77,79,0.22)', color: '#FF4D4F' }}
          >
            <AlertCircle size={13} className="shrink-0 mt-0.5" />{error}
          </div>
        )}
        {success && (
          <div
            className="flex items-start gap-2 px-3 py-2.5 rounded-lg text-xs"
            style={{ background: 'rgba(0,208,132,0.07)', border: '1px solid rgba(0,208,132,0.22)', color: '#00A86B' }}
          >
            <CheckCircle2 size={13} className="shrink-0 mt-0.5" />{success}
          </div>
        )}

        {/* Analyse Button */}
        <button
          id="analyse-ecg-btn"
          onClick={handleSubmit}
          disabled={uploading || !heaFile || !datFile}
          className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
          style={{
            background: uploading || !bothReady
              ? '#EEF3F9'
              : 'linear-gradient(135deg, #1264E8, #1677FF)',
            color: uploading || !bothReady ? '#98A8BA' : '#ffffff',
            border: `1px solid ${uploading || !bothReady ? '#DCE7F2' : 'transparent'}`,
            boxShadow: uploading || !bothReady ? 'none' : '0 6px 20px rgba(18,100,232,0.30)',
            cursor: uploading || !bothReady ? 'not-allowed' : 'pointer',
          }}
          onMouseEnter={e => { if (!uploading && bothReady) e.currentTarget.style.boxShadow = '0 8px 24px rgba(18,100,232,0.42)'; }}
          onMouseLeave={e => { if (!uploading && bothReady) e.currentTarget.style.boxShadow = '0 6px 20px rgba(18,100,232,0.30)'; }}
        >
          {uploading ? (
            <><Loader2 size={15} className="animate-spin" /> Analysing ECG…</>
          ) : (
            <><Zap size={15} /> Upload & Analyse</>
          )}
        </button>
      </div>
    </div>
  );
};

/* ── File row ── */
const FileRow = ({ file, label, accent, onClear }) => (
  <div
    className="flex items-center justify-between px-3 py-2.5 rounded-xl"
    style={{
      background: '#FAFCFF',
      border: `1px solid ${accent}30`,
      borderLeft: `3px solid ${accent}`,
    }}
  >
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: `${accent}14` }}
      >
        <FileText size={13} style={{ color: accent }} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold truncate" style={{ color: '#10233F' }}>{file.name}</p>
        <p className="text-[10px]" style={{ color: '#98A8BA' }}>{label} · {(file.size / 1024).toFixed(1)} KB</p>
      </div>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      <CheckCircle2 size={14} style={{ color: '#00D084' }} />
      <button
        onClick={onClear}
        style={{ color: '#98A8BA' }}
        onMouseEnter={e => e.currentTarget.style.color = '#FF4D4F'}
        onMouseLeave={e => e.currentTarget.style.color = '#98A8BA'}
      >
        <X size={14} />
      </button>
    </div>
  </div>
);

export default UploadSection;
