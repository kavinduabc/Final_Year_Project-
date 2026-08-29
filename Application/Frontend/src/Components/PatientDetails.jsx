import { User, IdCard, Activity, CalendarDays, Weight, Stethoscope, Users } from 'lucide-react';

const PatientDetails = ({ patient, ecgRecord }) => {
  const noData = !patient;

  const formatDate = dateStr => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  };

  const details = [
    { icon: IdCard,       label: 'Patient ID', value: patient?.patientID,                              accent: '#1264E8',   bg: 'rgba(18,100,232,0.09)' },
    { icon: User,         label: 'Name',        value: patient?.name,                                   accent: '#7C5CFC',   bg: 'rgba(124,92,252,0.09)' },
    { icon: Activity,     label: 'Age',         value: patient?.age ? `${patient.age} yrs` : null,      accent: '#00D084',   bg: 'rgba(0,208,132,0.09)' },
    { icon: Stethoscope,  label: 'Gender',      value: patient?.sex,                                    accent: '#16C7D9',   bg: 'rgba(22,199,217,0.09)' },
    { icon: Weight,       label: 'Weight',      value: patient?.weight ? `${patient.weight} kg` : null, accent: '#FF9F43',   bg: 'rgba(255,159,67,0.09)' },
    { icon: CalendarDays, label: 'Date',        value: formatDate(ecgRecord?.createdAt),                accent: '#1264E8',   bg: 'rgba(18,100,232,0.09)' },
  ];

  return (
    <div className="lc overflow-hidden">
      {/* Header */}
      <div className="lc-header">
        <div
          className="w-6 h-6 rounded-lg flex items-center justify-center"
          style={{ background: 'rgba(18,100,232,0.10)' }}
        >
          <Users size={13} style={{ color: '#1264E8' }} />
        </div>
        <span className="section-label">Patient Overview</span>
      </div>

      <div className="p-4">
        {noData ? (
          /* ── Empty state ── */
          <div className="flex items-center gap-4 py-1">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: '#EEF3F9' }}
            >
              <User size={18} style={{ color: '#98A8BA' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: '#63748A' }}>
                No patient selected
              </p>
              <p className="text-xs mt-0.5" style={{ color: '#98A8BA' }}>
                Upload an ECG to view patient details
              </p>
            </div>
          </div>
        ) : (
          /* ── Patient info grid ── */
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
            {details.map(d => {
              const Icon = d.icon;
              return (
                <div
                  key={d.label}
                  className="stat-card flex items-center gap-3 rounded-xl px-3 py-3"
                  style={{
                    background: '#FAFCFF',
                    border: '1px solid #DCE7F2',
                  }}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: d.bg }}
                  >
                    <Icon size={14} style={{ color: d.accent }} />
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-[10px] font-semibold uppercase tracking-wide"
                      style={{ color: '#98A8BA' }}
                    >
                      {d.label}
                    </p>
                    <p
                      className="text-[13px] font-bold truncate mt-0.5"
                      style={{ color: '#10233F' }}
                    >
                      {d.value || '—'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDetails;
