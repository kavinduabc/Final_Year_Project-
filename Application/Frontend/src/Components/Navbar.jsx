import { Bell, LogOut, Menu, Moon } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useNavigate } from 'react-router-dom';

const Navbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };
  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'DS';

  return (
    <div className="app-navbar justify-between">
      {/* Left */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          aria-label="Open navigation"
          className="mobile-menu-button"
          onClick={onMenuClick}
        >
          <Menu size={17} />
        </button>
        <div className="min-w-0">
          <h1 className="text-[15px] font-bold text-slate-900 leading-tight truncate">
            ECG Analysis Dashboard
          </h1>
          <p className="text-[11px] text-slate-500 truncate navbar-sub">
            AI Powered ECG Interpretation using CNN + BiLSTM
          </p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Dark mode toggle (visual only) */}
        <button
          aria-label="Toggle theme"
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 border border-slate-200 transition-colors"
        >
          <Moon size={15} />
        </button>

        {/* Notification bell */}
        <button
          aria-label="Notifications"
          className="relative w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 border border-slate-200 transition-colors"
        >
          <Bell size={15} />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 border-2 border-white" />
          <span
            className="absolute -top-0.5 -right-0.5 text-[9px] font-bold text-white bg-red-500 rounded-full px-1 leading-4"
            style={{ minWidth: 14, textAlign: 'center' }}
          >3</span>
        </button>

        {/* User */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 ml-1">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
            style={{ background: 'linear-gradient(135deg,#2563eb,#7c3aed)' }}
          >
            {initials}
          </div>
          <div className="hidden sm:block leading-tight">
            <p className="text-[13px] font-semibold text-slate-900">{user?.name || 'Dr. Smith'}</p>
            <p className="text-[10px] text-slate-500">{user?.designation || 'Cardiologist'}</p>
          </div>
        </div>

        {/* Logout */}
        <button
          id="logout-btn"
          onClick={handleLogout}
          title="Logout"
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 border border-slate-200 transition-colors ml-1"
        >
          <LogOut size={14} />
        </button>
      </div>
    </div>
  );
};

export default Navbar;
