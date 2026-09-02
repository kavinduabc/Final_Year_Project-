import { useState } from 'react';
import Sidebar         from '../Components/Sidebar';
import Navbar          from '../Components/Navbar';
import UploadSection   from '../Components/UploadSection';
import RecordInfo      from '../Components/RecordInfo';
import PatientDetails  from '../Components/PatientDetails';
import ECGChart        from '../Components/ECGChart';
import ECGMeasurements from '../Components/ECGMeasurements';
import PredictionResult from '../Components/PredictionResult';
import ExplainableAI   from '../Components/ExplainableAI';
import BottomBar       from '../Components/BottomBar';

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen]           = useState(false);
  const [selectedPatient, setSelectedPatient]   = useState(null);
  const [ecgRecord, setEcgRecord]               = useState(null);
  const [prediction, setPrediction]             = useState(null);
  const [explainability, setExplainability]     = useState(null);

  const handleUploadSuccess = ({ patient, ecgRecord, prediction, explainability }) => {
    setSelectedPatient(patient);
    setEcgRecord(ecgRecord);
    setPrediction(prediction);
    setExplainability(explainability || null);
  };

  return (
    <div className="app-shell" style={{ fontFamily: 'Inter, sans-serif' }}>

      {/* ── Sidebar ── */}
      <div className={`sidebar-shell${sidebarOpen ? ' is-open' : ''}`}>
        <Sidebar onNavigate={() => setSidebarOpen(false)} />
      </div>
      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main ── */}
      <div className="main-area">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        {/* ── Three-column dashboard grid ── */}
        <div className="dashboard-body">

          {/* ══ LEFT COLUMN ══ */}
          <div className="col-left">
            <section aria-label="Upload ECG">
              <UploadSection onUploadSuccess={handleUploadSuccess} />
            </section>
            <section aria-label="Record information">
              <RecordInfo ecgRecord={ecgRecord} />
            </section>
          </div>

          {/* ══ CENTER COLUMN ══ */}
          <div className="col-center">
            <section id="patients" aria-label="Patient details">
              <PatientDetails patient={selectedPatient} ecgRecord={ecgRecord} />
            </section>
            <section aria-label="ECG visualization">
              <ECGChart ecgRecord={ecgRecord} />
            </section>
            <section aria-label="ECG measurements">
              <ECGMeasurements measurements={explainability?.measurements} />
            </section>
          </div>

          {/* ══ RIGHT COLUMN ══ */}
          <div className="col-right">
            <section id="analysis" aria-label="AI prediction">
              <PredictionResult prediction={prediction} />
            </section>
            <section aria-label="Explainable AI">
              <ExplainableAI prediction={prediction} explainability={explainability} />
            </section>
          </div>

          {/* ══ BOTTOM DISCLAIMER BAR ══ */}
          <div className="col-full" id="report">
            <BottomBar
              patient={selectedPatient}
              ecgRecord={ecgRecord}
              prediction={prediction}
            />
          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;
