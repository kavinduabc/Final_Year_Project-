import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Eye, EyeOff, Stethoscope, ShieldCheck, Cpu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({ userID: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.userID.trim() || !form.password.trim()) {
      setError('Please enter your User ID and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/users/login', {
        userID: form.userID.trim(),
        password: form.password,
      });
      const { token, user } = res.data;
      login(token, user);
      navigate('/', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Please check your credentials.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-3xl" />
        {/* Animated ECG line */}
        <svg className="absolute bottom-10 left-0 w-full opacity-10" viewBox="0 0 1440 80" preserveAspectRatio="none">
          <path
            d="M0,40 L100,40 L130,40 L150,30 L170,50 L180,15 L195,65 L210,38 L240,42 L280,40 L360,40 L390,30 L410,50 L420,15 L435,65 L450,38 L480,42 L520,40 L600,40 L630,30 L650,50 L660,15 L675,65 L690,38 L720,42 L760,40 L840,40 L870,30 L890,50 L900,15 L915,65 L930,38 L960,42 L1000,40 L1080,40 L1110,30 L1130,50 L1140,15 L1155,65 L1170,38 L1200,42 L1240,40 L1440,40"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="2"
          />
        </svg>
      </div>

      <div className="w-full max-w-md relative z-10">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-2xl shadow-blue-500/30 mb-5">
            <Activity size={36} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">AI-ECG System</h1>
          <p className="text-blue-300/80 text-sm mt-2 font-medium">Smart Cardiac Analysis Platform</p>
        </div>

        {/* Feature Pills */}
        <div className="flex justify-center gap-3 mb-8 flex-wrap">
          {[
            { icon: <Cpu size={12} />, label: 'CNN + BiLSTM' },
            { icon: <ShieldCheck size={12} />, label: 'HIPAA Aware' },
            { icon: <Stethoscope size={12} />, label: '12-Lead ECG' },
          ].map(({ icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur border border-white/20 rounded-full px-3 py-1 text-xs text-blue-200 font-medium"
            >
              {icon}
              {label}
            </span>
          ))}
        </div>

        {/* Login Card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          <h2 className="text-xl font-semibold text-white mb-1">Sign In</h2>
          <p className="text-sm text-blue-200/70 mb-7">Access your clinical dashboard</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Error Message */}
            {error && (
              <div className="bg-red-500/20 border border-red-400/40 rounded-xl px-4 py-3 text-sm text-red-200 font-medium">
                ⚠️ {error}
              </div>
            )}

            {/* User ID */}
            <div>
              <label htmlFor="userID" className="block text-sm font-medium text-blue-100 mb-2">
                Doctor / Staff ID
              </label>
              <input
                id="userID"
                name="userID"
                type="text"
                autoComplete="username"
                value={form.userID}
                onChange={handleChange}
                placeholder="e.g. DR001"
                className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white placeholder-blue-300/50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-blue-100 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 pr-12 text-white placeholder-blue-300/50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-300/70 hover:text-blue-200 transition"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              id="login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-all duration-200 flex items-center justify-center gap-2 text-sm mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Authenticating...
                </>
              ) : (
                'Sign In to Dashboard'
              )}
            </button>

          </form>

          <p className="text-center text-xs text-blue-300/50 mt-6">
            Access restricted to authorized medical personnel only.
          </p>

          <p className="text-center text-xs text-blue-300/60 mt-3">
            Don't have an account?{' '}
            <a href="/register" className="text-blue-400 hover:text-blue-300 font-semibold transition">
              Create Account
            </a>
          </p>
        </div>

        <p className="text-center text-xs text-blue-300/30 mt-6">
          AI-ECG System v1.0 · CNN + BiLSTM + Mish Activation
        </p>
      </div>
    </div>
  );
};

export default Login;
