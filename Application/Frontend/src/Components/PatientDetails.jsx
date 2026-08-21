import React from 'react';
import { User, FileDigit, IdCard, Activity, CalendarDays, Weight, Stethoscope } from 'lucide-react';

const PatientDetails = ({ patient, ecgRecord }) => {
  const noData = !patient;

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const details = [
    { icon: IdCard,       label: 'Patient ID', value: patient?.patientID,                     accent: '#f85149' },
    { icon: User,         label: 'Name',        value: patient?.name,                          accent: '#2f81f7' },
    { icon: Activity,     label: 'Age',         value: patient?.age ? `${patient.age} yrs` : null, accent: '#3fb950' },
    { icon: Stethoscope,  label: 'Gender',      value: patient?.sex,                           accent: '#a371f7' },
    { icon: Weight,       label: 'Weight',      value: patient?.weight ? `${patient.weight} kg` : null, accent: '#e3b341' },
    { icon: CalendarDays, label: 'Date',        value: formatDate(ecgRecord?.createdAt),       accent: '#2f81f7' },
    { icon: FileDigit,    label: 'Record',      value: ecgRecord?.recordName,                  accent: '#8b949e' },
  ];

  return (
    <div className="rounded-2xl p-4" style={{ background: '#f9fbfd', border: '1px solid #dfeaf1', boxShadow: '0 10px 24px rgba(18, 42, 60, 0.05)' }}>
      {noData ? (
        <div className="flex items-center gap-3 py-1">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: '#edf5f8' }}>
            <User size={15} style={{ color: '#5b7282' }} />
          </div>
          <p className="text-sm" style={{ color: '#5b7282' }}>Upload an ECG to see patient details</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-6 gap-3 items-center">
          {details.map((d, i) => {
            const Icon = d.icon;
            return (
              <React.Fragment key={d.label}>
                <div className="flex items-center gap-2.5 rounded-xl px-3 py-2.5"
                  style={{ background: '#ffffff', border: '1px solid #e5edf3' }}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `${d.accent}14` }}>
                    <Icon size={14} style={{ color: d.accent }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: '#5b7282' }}>{d.label}</p>
                    <p className="text-sm font-bold truncate" style={{ color: '#17354b' }}>{d.value || '—'}</p>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PatientDetails;
