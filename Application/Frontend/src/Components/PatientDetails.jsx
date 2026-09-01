import { User, IdCard, Activity, CalendarDays, Weight, Stethoscope, Hash } from 'lucide-react';

/* Matches the image: 6 inline "pill" detail cards in a single row */
const PatientDetails = ({ patient, ecgRecord }) => {
  const empty = !patient;

  const formatDate = d => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const DETAILS = [
    { icon: IdCard,       label: 'Patient ID', value: patient?.patientID,                               color: '#2563eb', bg: '#eff6ff' },
    { icon: User,         label: 'Name',        value: patient?.name,                                   color: '#7c3aed', bg: '#f5f3ff' },
    { icon: Activity,     label: 'Age',         value: patient?.age ? `${patient.age} Years` : null,    color: '#059669', bg: '#ecfdf5' },
    { icon: Stethoscope,  label: 'Gender',      value: patient?.sex,                                    color: '#0891b2', bg: '#ecfeff' },
    { icon: CalendarDays, label: 'Date',        value: formatDate(ecgRecord?.createdAt),                color: '#2563eb', bg: '#eff6ff' },
    { icon: Hash,         label: 'Record ID',   value: ecgRecord?.recordName,                           color: '#dc2626', bg: '#fef2f2' },
  ];

  return (
    <div className="card">
      <div className="card-header">
        <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center">
          <User size={13} className="text-blue-600" />
        </div>
        <span className="card-title">Patient Details</span>
      </div>

      <div className="card-body">
        {empty ? (
          <div className="flex items-center gap-3 py-2">
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
              <User size={20} className="text-slate-400" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-slate-800">No patient selected</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Upload an ECG to view patient details</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {DETAILS.map(({ icon: Icon, label, value, color, bg }) => (
              <div
                key={label}
                className="flex flex-col gap-1 px-3 py-2 rounded-lg"
                style={{ background: bg, border: `1px solid ${color}22` }}
              >
                <div className="flex items-center gap-1.5">
                  <Icon size={12} style={{ color }} />
                  <span className="text-[10px] font-semibold uppercase tracking-wide" style={{ color }}>
                    {label}
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-slate-900 leading-tight truncate">
                  {value || '—'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDetails;
