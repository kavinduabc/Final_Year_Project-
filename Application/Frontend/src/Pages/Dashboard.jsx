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
  <p className="text-[10px] font-bold uppercase tracking-widest mb-2.5"
    style={{ color: '#484f58' }}>
    {children}
  </p>
);

const Card = ({ children, className = '' }) => (
  <div className={`rounded-xl p-4 ${className}`}
    style={{ background: '#161b22', border: '1px solid #21262d' }}>
    {children}
  </div>
);

const Dashboard = () => {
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
    <div className="flex min-h-screen" style={{ background: '#0d1117', fontFamily: 'Inter, sans-serif' }}>

      {/* Sidebar */}
      <div className="hidden lg:block w-64 shrink-0">
        <Sidebar />
      </div>

      <main className="flex-1 flex flex-col min-w-0">
        <Navbar />

        <div className="flex-1 p-5 md:p-6 overflow-y-auto">
          <div className="max-w-[1800px] mx-auto space-y-5">

            {/* ── Row 1: Upload panel | Patient details ──────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

              {/* Left column: Upload + Record Info */}
              <div className="lg:col-span-3 space-y-4">
                <SectionLabel>Upload & Configure</SectionLabel>
                <Card>
                  <UploadSection onUploadSuccess={handleUploadSuccess} />
                </Card>
                <RecordInfo ecgRecord={ecgRecord} />
              </div>

              {/* Right column: Patient + AI Results */}
              <div className="lg:col-span-9 space-y-5">

                {/* Patient details strip */}
                <div>
                  <SectionLabel>Patient Information</SectionLabel>
                  <PatientDetails patient={selectedPatient} ecgRecord={ecgRecord} />
                </div>

                {/* AI Prediction + XAI side-by-side */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  <div>
                    <SectionLabel>AI Prediction Result</SectionLabel>
                    <PredictionResult prediction={prediction} />
                  </div>
                  <div>
                    <SectionLabel>Explainable AI</SectionLabel>
                    <ExplainableAI prediction={prediction} explainability={explainability} />
                  </div>
                </div>

              </div>
            </div>

            {/* ── Row 2: ECG Visualization (full width) ─────────── */}
            <div>
              <SectionLabel>12-Lead ECG Signal</SectionLabel>
              <div className="rounded-xl" style={{ background: '#161b22', border: '1px solid #21262d' }}>
                <div className="p-4">
                  <ECGChart ecgRecord={ecgRecord} />
                </div>
              </div>
            </div>

            {/* ── Row 3: ECG Measurements ───────────────────────── */}
            <div>
              <ECGMeasurements />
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