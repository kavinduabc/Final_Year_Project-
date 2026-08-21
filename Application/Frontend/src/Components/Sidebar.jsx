import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Upload, Users, Clock,
  BrainCircuit, FileText, Settings, HelpCircle,
  Activity, Cpu, HeartPulse
} from "lucide-react";

const navItems = [
  { icon: LayoutDashboard, text: "Dashboard",   to: "/", section: "main" },
  { icon: Upload,          text: "Upload ECG",  to: "/", section: "main" },
  { icon: Users,           text: "Patients",    to: "/", section: "main" },
  { icon: Clock,           text: "History",     to: "/", section: "main" },
  { icon: BrainCircuit,    text: "AI Models",   to: "/", section: "tools" },
  { icon: FileText,        text: "Reports",     to: "/", section: "tools" },
  { icon: Settings,        text: "Settings",    to: "/", section: "system" },
  { icon: HelpCircle,      text: "Help & Support", to: "/", section: "system" },
];

const sections = { main: "Navigation", tools: "Analytics", system: "System" };

const Sidebar = ({ onNavigate }) => {
  const location = useLocation();
  const grouped = Object.entries(sections).map(([key, label]) => ({
    label,
    items: navItems.filter(i => i.section === key),
  }));

  return (
    <div className="h-screen w-[10.75rem] flex flex-col"
      style={{ background: 'linear-gradient(180deg, #0d1b2a 0%, #12263d 100%)', borderRight: '1px solid rgba(148, 163, 184, 0.18)' }}>

      {/* Logo */}
      <div className="px-3 py-4 flex items-center gap-2"
        style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.14)' }}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center text-lg shrink-0"
          style={{
            background: 'linear-gradient(135deg, #1da1f2, #2b6ef6)',
            boxShadow: '0 10px 22px rgba(47, 129, 247, 0.45)'
          }}>
          <HeartPulse size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-[13px] font-bold text-white leading-tight tracking-tight">MediPulse</h1>
          <p className="text-[8px] font-medium whitespace-nowrap" style={{ color: '#9cb7cf' }}>Smart Cardiac Analysis</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 px-2 py-4 overflow-y-auto space-y-5">
        {grouped.map(({ label, items }) => (
          <div key={label}>
            <p className="text-[9px] font-bold uppercase tracking-widest px-2 mb-2"
              style={{ color: '#7b96b1' }}>
              {label}
            </p>
            <div className="space-y-0.5">
              {items.map(({ icon: Icon, text, to }) => {
                const active = location.pathname === to && text === "Dashboard";
                return (
                  <Link key={text} to={to} onClick={onNavigate}
                    className="relative flex items-center gap-2 px-2 py-2 rounded-lg transition-all group"
                    style={{
                      background: active ? 'linear-gradient(90deg, rgba(47,129,247,0.24), rgba(47,129,247,0.12))' : 'transparent',
                      color: active ? '#edf6ff' : '#c7d9ec',
                      border: active ? '1px solid rgba(103, 180, 255, 0.25)' : '1px solid transparent',
                    }}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(148, 163, 184, 0.08)'; e.currentTarget.style.color = '#edf6ff'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = active ? 'linear-gradient(90deg, rgba(47,129,247,0.24), rgba(47,129,247,0.12))' : 'transparent'; e.currentTarget.style.color = active ? '#edf6ff' : '#c7d9ec'; }}
                  >
                    {active && (
                      <div className="absolute inset-y-1 left-1 w-1 rounded-full"
                        style={{ background: '#63b3ff' }} />
                    )}
                    <Icon size={16} style={{ color: active ? '#63b3ff' : '#d7e8f7' }} />
                    <span className="text-[11px] font-medium whitespace-nowrap">{text}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Model status */}
      <div className="px-2.5 py-3 mx-2 mb-3 rounded-xl"
        style={{ background: 'rgba(14, 54, 79, 0.8)', border: '1px solid rgba(99, 179, 255, 0.18)' }}>
        <div className="flex items-center gap-2 mb-1">
          <Cpu size={13} style={{ color: '#71f0b8' }} />
          <span className="text-[9px] font-semibold whitespace-nowrap" style={{ color: '#71f0b8' }}>AI Service Online</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#71f0b8' }} />
          <span className="text-[8px] whitespace-nowrap" style={{ color: '#c7d9ec' }}>All systems operational</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;