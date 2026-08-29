import { useState } from 'react';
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

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen]     = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [ecgRecord, setEcgRecord]         = useState(null);
  const [prediction, setPrediction]       = useState(null);
  const [explainability, setExplainability] = useState(null);

  const handleUploadSuccess = ({ patient, ecgRecord, prediction, explainability }) => {
    setSelectedPatient(patient);
    setEcgRecord(ecgRecord);
    setPrediction(prediction);
    setExplainability(explainability || null);
  };

  return (
    <div
      className="app-shell flex min-h-screen"
      style={{ background: '#F4F8FC', fontFamily: 'Inter, sans-serif' }}
    >
      {/* ── Sidebar ── */}
      <div className={`sidebar-shell ${sidebarOpen ? 'is-open' : ''}`}>
        <Sidebar onNavigate={() => setSidebarOpen(false)} />
      </div>
      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main content ── */}
      <main className="flex-1 flex flex-col min-w-0">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        <div className="dashboard-content flex-1 overflow-y-auto p-4">
          <div className="dashboard-container max-w-[1600px] mx-auto flex flex-col gap-4">

            {/* ══ CLINICAL WORKSPACE: three aligned rails ══ */}
            <div className="dashboard-grid items-start">
              <aside className="dashboard-left-rail flex flex-col gap-3" aria-label="ECG intake">
                <section id="upload" aria-labelledby="upload-heading" className="dashboard-section scroll-mt-20">
                  <h2 id="upload-heading" className="sr-only">Upload ECG</h2>
                  <UploadSection onUploadSuccess={handleUploadSuccess} />
                </section>
                <section id="history" aria-labelledby="history-heading" className="dashboard-section scroll-mt-20">
                  <h2 id="history-heading" className="sr-only">ECG record history</h2>
                  <RecordInfo ecgRecord={ecgRecord} />
                </section>
              </aside>

              <section className="dashboard-center-rail flex flex-col gap-3" aria-label="ECG review">
                <section id="overview" aria-labelledby="patient-overview-heading" className="dashboard-section scroll-mt-20">
                  <h1 id="patient-overview-heading" className="sr-only">Patient overview</h1>
                  <div id="patients"><PatientDetails patient={selectedPatient} ecgRecord={ecgRecord} /></div>
                </section>
                <section aria-labelledby="ecg-visualization-heading" className="dashboard-section">
                  <h2 id="ecg-visualization-heading" className="sr-only">ECG visualization</h2>
                  <ECGChart ecgRecord={ecgRecord} />
                </section>
                <section aria-labelledby="measurements-heading" className="dashboard-section">
                  <h2 id="measurements-heading" className="sr-only">ECG measurements</h2>
                  <ECGMeasurements />
                </section>
              </section>

              <aside className="dashboard-right-rail flex flex-col gap-3" aria-label="AI interpretation">
                <section id="analysis" aria-labelledby="analysis-heading" className="dashboard-section scroll-mt-20">
                  <h2 id="analysis-heading" className="sr-only">AI analysis</h2>
                  <PredictionResult prediction={prediction} />
                </section>
                <section aria-labelledby="xai-heading" className="dashboard-section">
                  <h2 id="xai-heading" className="sr-only">Explainable AI</h2>
                  <ExplainableAI prediction={prediction} explainability={explainability} />
                </section>
              </aside>
            </div>

            {/* ══ ROW 4: Bottom Summary Bar ══ */}
            <section id="report" aria-labelledby="report-heading" className="dashboard-section scroll-mt-20">
              <h2 id="report-heading" className="sr-only">Analysis report</h2>
              <BottomBar
                patient={selectedPatient}
                ecgRecord={ecgRecord}
                prediction={prediction}
              />
            </section>

          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;