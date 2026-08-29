import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Upload, Users, Clock,
  BrainCircuit, FileText,
  Activity, HeartPulse
} from "lucide-react";

const navItems = [
  { icon: LayoutDashboard, text: "Dashboard",     to: "#overview", section: "main" },
  { icon: Upload,          text: "Upload ECG",    to: "#upload", section: "main" },
  { icon: Users,           text: "Patients",      to: "#patients", section: "main" },
  { icon: Clock,           text: "History",       to: "#history", section: "main" },
  { icon: BrainCircuit,    text: "AI Analysis",   to: "#analysis", section: "tools" },
  { icon: FileText,        text: "Reports",       to: "#report", section: "tools" },
];

const SECTIONS = {
  main:   "Navigation",
  tools:  "Analytics",
  system: "System",
};

const Sidebar = ({ onNavigate }) => {
  const location = useLocation();
  const activeHash = location.hash || '#overview';
  const grouped = Object.entries(SECTIONS).map(([key, label]) => ({
    label,
    items: navItems.filter(i => i.section === key),
  }));

  return (
    <div
      className="h-screen w-[160px] flex flex-col select-none"
      style={{
        background: "linear-gradient(180deg, #071B3A 0%, #06152F 100%)",
        borderRight: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {/* ── Logo ── */}
      <div
        className="flex items-center gap-3 px-5 py-5"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 animate-float"
          style={{
            background: "linear-gradient(135deg, #1264E8, #16C7D9)",
            boxShadow: "0 6px 18px rgba(18,100,232,0.45)",
          }}
        >
          <HeartPulse size={19} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1
            className="text-[14px] font-bold leading-tight tracking-tight"
            style={{ color: "#ffffff" }}
          >
            AI-ECG
          </h1>
          <p className="text-[9px] font-medium whitespace-nowrap" style={{ color: "rgba(255,255,255,0.38)" }}>
            Smart Cardiac Analysis
          </p>
        </div>
      </div>

      {/* ── Navigation ── */}
      <div className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {grouped.map(({ label, items }) => (
          <div key={label}>
            {/* Section heading */}
            <p
              className="text-[9px] font-bold uppercase tracking-[0.16em] px-2 mb-2"
              style={{ color: "rgba(255,255,255,0.30)" }}
            >
              {label}
            </p>

            <div className="space-y-0.5">
              {items.map(({ icon: Icon, text, to }) => {
                const active = activeHash === to;
                return (
                  <Link
                    key={text}
                    to={{ pathname: '/', hash: to }}
                    aria-current={active ? 'page' : undefined}
                    onClick={onNavigate}
                    className="relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all duration-150 group"
                    style={{
                      background: active
                        ? "linear-gradient(90deg, rgba(18,100,232,0.30), rgba(18,100,232,0.10))"
                        : "transparent",
                      border: active
                        ? "1px solid rgba(18,100,232,0.35)"
                        : "1px solid transparent",
                      color: active ? "#ffffff" : "rgba(255,255,255,0.55)",
                    }}
                    onMouseEnter={e => {
                      if (!active) {
                        e.currentTarget.style.background = "rgba(255,255,255,0.06)";
                        e.currentTarget.style.color = "#ffffff";
                      }
                    }}
                    onMouseLeave={e => {
                      if (!active) {
                        e.currentTarget.style.background = "transparent";
                        e.currentTarget.style.color = "rgba(255,255,255,0.55)";
                      }
                    }}
                  >
                    {/* Active indicator */}
                    {active && (
                      <div
                        className="absolute left-0 inset-y-2 w-[3px] rounded-r-full"
                        style={{ background: "#16C7D9" }}
                      />
                    )}
                    <div
                      className="w-[30px] h-[30px] rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        background: active
                          ? "rgba(18,100,232,0.35)"
                          : "rgba(255,255,255,0.06)",
                      }}
                    >
                      <Icon
                        size={15}
                        style={{ color: active ? "#16C7D9" : "rgba(255,255,255,0.45)" }}
                      />
                    </div>
                    <span className="text-[12.5px] font-medium">{text}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* ── AI Status ── */}
      <div className="px-3 mb-3">
        <div
          className="px-3 py-3 rounded-xl"
          style={{
            background: "rgba(0,208,132,0.08)",
            border: "1px solid rgba(0,208,132,0.18)",
          }}
        >
          <div className="flex items-center gap-2 mb-1">
            <span
              className="w-2 h-2 rounded-full animate-pulse-dot shrink-0"
              style={{ background: "#00D084" }}
            />
            <span
              className="text-[11px] font-bold"
              style={{ color: "#00D084" }}
            >
              AI Service Online
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Activity size={10} style={{ color: "rgba(255,255,255,0.30)" }} />
            <span className="text-[10px]" style={{ color: "rgba(255,255,255,0.35)" }}>
              All systems operational
            </span>
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <div
        className="px-5 py-3"
        style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
      >
        <p className="text-[9px] text-center" style={{ color: "rgba(255,255,255,0.22)" }}>
          © 2026 MediPulse v1.0.0
        </p>
      </div>
    </div>
  );
};

export default Sidebar;