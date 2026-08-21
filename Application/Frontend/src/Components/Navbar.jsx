import React from 'react';
import { Bell, ChevronDown, LogOut, Menu } from "lucide-react";
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Navbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };
  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'DR';

  return (
    <div className="app-navbar sticky top-0 z-20 px-5 py-2.5 flex items-center justify-between"
      style={{
        background: 'rgba(255,255,255,0.96)',
        borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}>

      {/* Left — title */}
      <div className="flex items-center gap-3 min-w-0">
        <button type="button" aria-label="Open navigation" className="mobile-menu-button" onClick={onMenuClick}>
          <Menu size={18} />
        </button>
        <div>
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-[15px] font-bold text-slate-800 tracking-tight truncate">Cardiac Care Command Center</h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
              style={{ background: 'rgba(29,180,122,0.12)', border: '1px solid rgba(29,180,122,0.25)', color: '#1db47a' }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#1db47a' }} />
              LIVE
            </span>
          </div>
          <p className="navbar-subtitle text-xs mt-0.5 truncate" style={{ color: '#5b7282' }}>
            AI-Powered ECG Analysis · 12-Lead Interpretation
          </p>
        </div>
      </div>

      {/* Right — actions */}
      <div className="flex items-center gap-2">

        {/* Notification */}
        <button className="relative w-9 h-9 flex items-center justify-center rounded-lg transition-colors"
          style={{ background: '#f3f7fb', border: '1px solid #dfeaf1', color: '#49657a' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#103d5f'; e.currentTarget.style.borderColor = '#bfd9e8'; }}
          onMouseLeave={e => { e.currentTarget.style.color = '#49657a'; e.currentTarget.style.borderColor = '#dfeaf1'; }}>
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ background: '#f85149', border: '1.5px solid #0d1117' }} />
        </button>

        {/* User */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl cursor-pointer transition-colors"
          style={{ background: '#f3f7fb', border: '1px solid #dfeaf1' }}>
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #2d9cdb, #0f5ed7)' }}>
            {initials}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-800 leading-tight">{user?.name || 'Doctor'}</p>
            <p className="text-[10px]" style={{ color: '#5b7282' }}>{user?.designation || 'Cardiology Team'}</p>
          </div>
          <ChevronDown size={14} style={{ color: '#484f58' }} />
        </div>

        {/* Logout */}
        <button id="logout-btn" onClick={handleLogout} title="Logout"
          className="w-9 h-9 flex items-center justify-center rounded-lg transition-colors"
          style={{ background: '#edf5f8', border: '1px solid #dfeaf1', color: '#49657a' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(235,93,103,0.08)'; e.currentTarget.style.color = '#eb5d67'; e.currentTarget.style.borderColor = 'rgba(235,93,103,0.2)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#edf5f8'; e.currentTarget.style.color = '#49657a'; e.currentTarget.style.borderColor = '#dfeaf1'; }}>
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
};

export default Navbar;