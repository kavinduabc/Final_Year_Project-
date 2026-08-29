import { Bell, ChevronDown, LogOut, Menu } from "lucide-react";
import { useAuth } from '../context/useAuth';
import { useNavigate } from 'react-router-dom';

const Navbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };
  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'DR';

  return (
    <div
      className="app-navbar sticky top-0 z-20 flex items-center justify-between"
      style={{
        background: '#FFFFFF',
        borderBottom: '1px solid #DCE7F2',
        padding: '0 24px',
        height: '60px',
        minHeight: '60px',
        boxShadow: '0 1px 4px rgba(16,35,63,0.06)',
      }}
    >
      {/* Left */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile hamburger */}
        <button
          type="button"
          aria-label="Open navigation"
          className="mobile-menu-button"
          onClick={onMenuClick}
          style={{ color: '#63748A' }}
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
            <h2
              className="text-[15px] font-bold tracking-tight truncate"
              style={{ color: '#10233F' }}
            >
              ECG Analysis Dashboard
            </h2>
            {/* LIVE badge */}
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full badge-live"
              style={{ whiteSpace: 'nowrap' }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full animate-pulse-dot"
                style={{ background: '#00D084' }}
              />
              LIVE
            </span>
          </div>
          <p
            className="navbar-subtitle text-[11px] mt-0.5 truncate"
            style={{ color: '#63748A' }}
          >
            AI Powered ECG Interpretation using CNN + BiLSTM
          </p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2 shrink-0">

        {/* Notification bell */}
        <button
          className="relative w-9 h-9 flex items-center justify-center rounded-lg transition-all"
          style={{
            background: '#F4F8FC',
            border: '1px solid #DCE7F2',
            color: '#63748A',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(18,100,232,0.07)';
            e.currentTarget.style.borderColor = 'rgba(18,100,232,0.25)';
            e.currentTarget.style.color = '#1264E8';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = '#F4F8FC';
            e.currentTarget.style.borderColor = '#DCE7F2';
            e.currentTarget.style.color = '#63748A';
          }}
        >
          <Bell size={16} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ background: '#FF4D4F', border: '1.5px solid #ffffff' }}
          />
        </button>

        {/* User pill */}
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl cursor-pointer transition-all"
          style={{
            background: '#F4F8FC',
            border: '1px solid #DCE7F2',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(18,100,232,0.06)';
            e.currentTarget.style.borderColor = 'rgba(18,100,232,0.22)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = '#F4F8FC';
            e.currentTarget.style.borderColor = '#DCE7F2';
          }}
        >
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{
              background: 'linear-gradient(135deg, #1264E8, #16C7D9)',
              boxShadow: '0 3px 10px rgba(18,100,232,0.25)',
            }}
          >
            {initials}
          </div>
          <div className="hidden sm:block">
            <p className="text-[13px] font-semibold leading-tight" style={{ color: '#10233F' }}>
              {user?.name || 'Doctor'}
            </p>
            <p className="text-[10px]" style={{ color: '#63748A' }}>
              {user?.designation || 'Cardiologist'}
            </p>
          </div>
          <ChevronDown size={13} style={{ color: '#98A8BA' }} />
        </div>

        {/* Logout */}
        <button
          id="logout-btn"
          onClick={handleLogout}
          title="Logout"
          className="w-9 h-9 flex items-center justify-center rounded-lg transition-all"
          style={{
            background: '#F4F8FC',
            border: '1px solid #DCE7F2',
            color: '#63748A',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(255,77,79,0.07)';
            e.currentTarget.style.borderColor = 'rgba(255,77,79,0.25)';
            e.currentTarget.style.color = '#FF4D4F';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = '#F4F8FC';
            e.currentTarget.style.borderColor = '#DCE7F2';
            e.currentTarget.style.color = '#63748A';
          }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
};

export default Navbar;