import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Upload, Users, Clock,
  BrainCircuit, FileText, Settings, HelpCircle, HeartPulse,
} from 'lucide-react';

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard',      path: '#overview' },
  { icon: Upload,          label: 'Upload ECG',     path: '#upload'   },
  { icon: Users,           label: 'Patients',       path: '#patients' },
  { icon: Clock,           label: 'History',        path: '#history'  },
  { icon: BrainCircuit,    label: 'AI Models',      path: '#analysis' },
  { icon: FileText,        label: 'Full Report',    path: '#report'   },
  { icon: Settings,        label: 'Settings',       path: '#settings' },
  { icon: HelpCircle,      label: 'Help & Support', path: '#help'     },
];

const Sidebar = ({ onNavigate }) => {
  const location   = useLocation();
  const activeHash = location.hash || '#overview';

  return (
    <div
      className="h-screen flex flex-col select-none overflow-hidden"
      style={{
        width: '100%',           /* fills .sidebar-shell which controls the actual width */
        background: '#040C23',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      {/* ── Logo ── */}
      <div
        className="flex items-center gap-3 px-5 py-5"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: 'linear-gradient(135deg,#ef4444,#f97316)',
            boxShadow: '0 4px 14px rgba(239,68,68,0.40)',
          }}
        >
          <HeartPulse size={28} className="text-white" strokeWidth={2.5} />
        </div>
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-white leading-tight tracking-tight">
            AI-ECG
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-tight">
            Smart Cardiac Analysis
          </p>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 ">
        <div className="flex flex-col gap-5">
          {NAV.map(({ icon: Icon, label, path }) => {
            const active = activeHash === path;

            return (
              <Link
                key={label}
                to={{ pathname: '/', hash: path }}
                onClick={onNavigate}
                className="flex items-center gap-5  px-3 py-2.5 rounded-lg transition-all duration-150 cursor-pointer"
                style={{
                  background:  active ? '#183065' : 'transparent',
                  color:       active ? '#ffffff' : 'rgba(255,255,255,0.60)',
                  fontWeight:  active ? 600 : 400,
                  borderLeft:  active
                    ? '3px solid #3b82f6'
                    : '3px solid transparent',
                }}
                onMouseEnter={e => {
                  if (!active) {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                    e.currentTarget.style.color      = '#fff';
                  }
                }}
                onMouseLeave={e => {
                  if (!active) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color      = 'rgba(255,255,255,0.60)';
                  }
                }}
              >
                <Icon
                  size={28}
                  strokeWidth={active ? 2.2 : 1.8}
                  style={{ flexShrink: 2 }}
                />
                <span className="text-[13px] leading-none">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ── System Status ── */}
      <div className="px-3 pb-4 ">
        <div
          className=" px-4 py-3 "
          style={{
            background: '#020a1fff',
            border: '1px solid ',
          }}
        >
          <div className="flex items-center justify-between  mb-2">
            <span className="text-[12px] font-semibold text-white">
              System Status
            </span>
            {/* Online badge */}
            <span
              className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold"
              style={{
                // background: 'rgba(74,222,128,0.12)',
                border: '1px solid rgba(74,222,128,0.25)',
                color: '#4ade80',
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full animate-pulse-dot"
                style={{ background: '#4ade80' }}
              />
              Online
            </span>
          </div>
          <p className="text-[11px] text-slate-400">All systems operational</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
