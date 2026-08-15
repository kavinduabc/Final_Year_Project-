import React from 'react';
import { Bell, ChevronDown, LogOut, Search, Activity } from "lucide-react";
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };
  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'DR';

  return (
    <div className="sticky top-0 z-20 px-6 py-3 flex items-center justify-between"
      style={{
        background: 'rgba(13,17,23,0.92)',
        borderBottom: '1px solid #21262d',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}>

      {/* Left — title */}
      <div className="flex items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-white tracking-tight">ECG Analysis Dashboard</h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
              style={{ background: 'rgba(63,185,80,0.12)', border: '1px solid rgba(63,185,80,0.3)', color: '#3fb950' }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#3fb950' }} />
              LIVE
            </span>
          </div>
          <p className="text-xs mt-0.5" style={{ color: '#8b949e' }}>
            CNN + BiLSTM + Mish · PTB-XL 4-class · 12-Lead Analysis
          </p>
        </div>
      </div>

      {/* Right — actions */}
      <div className="flex items-center gap-2">

        {/* Notification */}
        <button className="relative w-9 h-9 flex items-center justify-center rounded-lg transition-colors"
          style={{ background: '#161b22', border: '1px solid #21262d', color: '#8b949e' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#e6edf3'; e.currentTarget.style.borderColor = '#30363d'; }}
          onMouseLeave={e => { e.currentTarget.style.color = '#8b949e'; e.currentTarget.style.borderColor = '#21262d'; }}>
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ background: '#f85149', border: '1.5px solid #0d1117' }} />
        </button>

        {/* User */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
          style={{ background: '#161b22', border: '1px solid #21262d' }}>
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #1f6feb, #a371f7)' }}>
            {initials}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-white leading-tight">{user?.name || 'Doctor'}</p>
            <p className="text-[10px]" style={{ color: '#8b949e' }}>{user?.designation || 'Staff'}</p>
          </div>
          <ChevronDown size={14} style={{ color: '#484f58' }} />
        </div>

        {/* Logout */}
        <button id="logout-btn" onClick={handleLogout} title="Logout"
          className="w-9 h-9 flex items-center justify-center rounded-lg transition-colors"
          style={{ background: '#161b22', border: '1px solid #21262d', color: '#8b949e' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(248,81,73,0.08)'; e.currentTarget.style.color = '#f85149'; e.currentTarget.style.borderColor = 'rgba(248,81,73,0.3)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#161b22'; e.currentTarget.style.color = '#8b949e'; e.currentTarget.style.borderColor = '#21262d'; }}>
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
};

export default Navbar;