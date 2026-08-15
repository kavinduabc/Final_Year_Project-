import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Upload, Users, Clock,
  BrainCircuit, FileText, Settings, HelpCircle,
  Activity, Cpu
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

const Sidebar = () => {
  const location = useLocation();
  const grouped = Object.entries(sections).map(([key, label]) => ({
    label,
    items: navItems.filter(i => i.section === key),
  }));

  return (
    <div className="h-screen w-64 flex flex-col"
      style={{ background: '#0d1117', borderRight: '1px solid #21262d' }}>

      {/* Logo */}
      <div className="px-5 py-5 flex items-center gap-3"
        style={{ borderBottom: '1px solid #21262d' }}>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
          style={{
            background: 'linear-gradient(135deg, #1f6feb, #a371f7)',
            boxShadow: '0 0 16px rgba(47,129,247,0.35)'
          }}>
          <Activity size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-[15px] font-bold text-white leading-tight tracking-tight">AI-ECG</h1>
          <p className="text-[11px] font-medium" style={{ color: '#8b949e' }}>Smart Cardiac Analysis</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {grouped.map(({ label, items }) => (
          <div key={label}>
            <p className="text-[10px] font-bold uppercase tracking-widest px-2 mb-2"
              style={{ color: '#484f58' }}>
              {label}
            </p>
            <div className="space-y-0.5">
              {items.map(({ icon: Icon, text, to }) => {
                const active = location.pathname === to && text === "Dashboard";
                return (
                  <Link key={text} to={to}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group"
                    style={{
                      background: active ? 'rgba(47,129,247,0.15)' : 'transparent',
                      color: active ? '#2f81f7' : '#8b949e',
                    }}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#e6edf3'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = active ? 'rgba(47,129,247,0.15)' : 'transparent'; e.currentTarget.style.color = active ? '#2f81f7' : '#8b949e'; }}
                  >
                    {active && (
                      <div className="absolute left-0 w-0.5 h-6 rounded-r-full"
                        style={{ background: '#2f81f7' }} />
                    )}
                    <Icon size={16} style={{ color: active ? '#2f81f7' : 'currentColor' }} />
                    <span className="text-sm font-medium">{text}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Model status */}
      <div className="px-4 py-4 mx-3 mb-3 rounded-xl"
        style={{ background: '#161b22', border: '1px solid #21262d' }}>
        <div className="flex items-center gap-2 mb-1">
          <Cpu size={13} style={{ color: '#3fb950' }} />
          <span className="text-[11px] font-semibold" style={{ color: '#3fb950' }}>CNN+BiLSTM Online</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#3fb950' }} />
          <span className="text-[10px]" style={{ color: '#484f58' }}>All systems operational</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;