import React, { useState } from 'react';
import Sidebar from '../Components/Sidebar';
import Navbar from '../Components/Navbar';
import UploadSection from '../Components/UploadSection';
import RecordInfo from '../Components/RecordInfo';
import PatientDetails from '../Components/PatientDetails';
import ECGChart from '../Components/ECGChart';
import ECGMeasurements from '../Components/ECGMeasurements';
import PredictionResult from '../Components/PredictionResult';
import ExplainableAI from '../Components/ExplainableAI';
import BottomBar from '../Components/BottomBar';

const SectionLabel = ({ children }) => (
  <p className="text-[10px] font-bold uppercase tracking-[0.20em] mb-2.5"
    style={{ color: '#647c8d', letterSpacing: '0.18em' }}>
    {children}
  </p>
);

const Card = ({ children, className = '' }) => (
  <div className={`rounded-2xl p-4 ${className}`}
    style={{ background: '#f7fbfe', border: '1px solid #dfeaf1', boxShadow: '0 10px 24px rgba(18, 42, 60, 0.05)' }}>
    {children}
  </div>
);

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [ecgRecord, setEcgRecord]             = useState(null);
  const [prediction, setPrediction]           = useState(null);
  const [explainability, setExplainability]   = useState(null);

  const handleUploadSuccess = ({ patient, ecgRecord, prediction, explainability }) => {
    setSelectedPatient(patient);
    setEcgRecord(ecgRecord);
    setPrediction(prediction);
    setExplainability(explainability || null);
  };

  return (
    <div className="app-shell flex min-h-screen" style={{ background: '#eef3f6', fontFamily: 'Inter, sans-serif' }}>

      {/* Sidebar */}
      <div className={`sidebar-shell ${sidebarOpen ? 'is-open' : ''}`}>
        <Sidebar onNavigate={() => setSidebarOpen(false)} />
      </div>
      {sidebarOpen && <button aria-label="Close navigation" className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}

      <main className="flex-1 flex flex-col min-w-0">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        <div className="dashboard-content flex-1 p-3 md:p-4 overflow-y-auto">
          <div className="max-w-[1480px] mx-auto space-y-3">

            {/* ── Row 1: Upload panel | Patient details ──────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">

              {/* Left column: Upload + Record Info */}
              <div className="xl:col-span-3 space-y-3">
                <SectionLabel>Clinical Intake</SectionLabel>
                <Card>
                  <UploadSection onUploadSuccess={handleUploadSuccess} />
                </Card>
                <RecordInfo ecgRecord={ecgRecord} />
              </div>

              {/* Right column: Patient + AI Results */}
              <div className="xl:col-span-9 space-y-3">

                {/* Patient details strip */}
                <div>
                  <SectionLabel>Patient Overview</SectionLabel>
                  <PatientDetails patient={selectedPatient} ecgRecord={ecgRecord} />
                </div>

                {/* AI Prediction + XAI side-by-side */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <div>
                    <SectionLabel>Diagnostic Summary</SectionLabel>
                    <PredictionResult prediction={prediction} />
                  </div>
                  <div>
                    <SectionLabel>Clinical Interpretation</SectionLabel>
                    <ExplainableAI prediction={prediction} explainability={explainability} />
                  </div>
                </div>

              </div>
            </div>

            {/* ── Row 2: Monitor + measurements ─────────────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-9 gap-4 items-start">
              <div className="xl:col-span-7 rounded-2xl" style={{ background: '#ffffff', border: '1px solid #dfeaf1', boxShadow: '0 10px 24px rgba(18, 42, 60, 0.06)' }}>
                <div className="p-3">
                  <ECGChart ecgRecord={ecgRecord} />
                </div>
              </div>
              <div className="xl:col-span-2">
                <ECGMeasurements />
              </div>
            </div>

            {/* ── Bottom bar ────────────────────────────────────── */}
            <BottomBar patient={selectedPatient} ecgRecord={ecgRecord} prediction={prediction} />

          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;