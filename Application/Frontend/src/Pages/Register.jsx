import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Activity, Eye, EyeOff, UserPlus, Stethoscope,
  User, Lock, IdCard, Briefcase, Building2, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const DESIGNATIONS = [
  'Cardiologist', 'General Physician', 'Radiologist',
  'Nurse', 'Technician', 'Resident Doctor', 'Other'
];

const DEPARTMENTS = [
  'Cardiology', 'Emergency', 'ICU', 'Radiology',
  'General Medicine', 'Neurology', 'Other'
];

const Register = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    userID: '',
    name: '',
    password: '',
    confirmPassword: '',
    designation: '',
    department: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1); // 2-step form

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const validateStep1 = () => {
    if (!form.userID.trim()) return 'Please enter a User ID.';
    if (form.userID.length < 3) return 'User ID must be at least 3 characters.';
    if (!form.name.trim()) return 'Please enter your full name.';
    if (!form.password) return 'Please enter a password.';
    if (form.password.length < 6) return 'Password must be at least 6 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    return null;
  };

  const goToStep2 = () => {
    const err = validateStep1();
    if (err) { setError(err); return; }
    setError('');
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.designation) { setError('Please select a designation.'); return; }
    if (!form.department) { setError('Please select a department.'); return; }

    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/users/register', {
        userID: form.userID.trim(),
        name: form.name.trim(),
        password: form.password,
        designation: form.designation,
        department: form.department,
      });
      const { token, user } = res.data;
      login(token, user);
      navigate('/', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.';
      setError(msg);
      if (err.response?.status === 409) setStep(1); // go back to step 1 if ID taken
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">

      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
        <svg className="absolute bottom-10 left-0 w-full opacity-10" viewBox="0 0 1440 80" preserveAspectRatio="none">
          <path
            d="M0,40 L100,40 L130,40 L150,30 L170,50 L180,15 L195,65 L210,38 L240,42 L280,40 L360,40 L390,30 L410,50 L420,15 L435,65 L450,38 L480,42 L520,40 L600,40 L630,30 L650,50 L660,15 L675,65 L690,38 L720,42 L760,40 L840,40 L870,30 L890,50 L900,15 L915,65 L930,38 L960,42 L1000,40 L1080,40 L1110,30 L1130,50 L1140,15 L1155,65 L1170,38 L1200,42 L1240,40 L1440,40"
            fill="none" stroke="#818cf8" strokeWidth="2"
          />
        </svg>
      </div>

      <div className="w-full max-w-md relative z-10">

        {/* Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-18 h-18 w-[72px] h-[72px] rounded-3xl bg-gradient-to-br from-indigo-500 to-blue-600 shadow-2xl shadow-indigo-500/30 mb-4">
            <UserPlus size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Create Account</h1>
          <p className="text-blue-300/70 text-sm mt-1">Join the AI-ECG Smart Cardiac Analysis Platform</p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-3 mb-6">
          {[1, 2].map((s) => (
            <React.Fragment key={s}>
              <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-all duration-300 ${
                step >= s
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/40'
                  : 'bg-white/10 text-blue-300/50 border border-white/20'
              }`}>
                {step > s ? <CheckCircle2 size={14} /> : s}
              </div>
              {s < 2 && (
                <div className={`h-0.5 w-12 rounded-full transition-all duration-500 ${step > 1 ? 'bg-blue-500' : 'bg-white/15'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-blue-300/50 mb-6 px-4 font-medium">
          <span className={step === 1 ? 'text-blue-300' : ''}>Account Info</span>
          <span className={step === 2 ? 'text-blue-300' : ''}>Professional Details</span>
        </div>

        {/* Register Card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-7 shadow-2xl">

          {error && (
            <div className="bg-red-500/20 border border-red-400/40 rounded-xl px-4 py-3 text-sm text-red-200 font-medium mb-5">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={step === 1 ? (e) => { e.preventDefault(); goToStep2(); } : handleSubmit}>

            {/* ── STEP 1: Credentials ── */}
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-white mb-4">Account Credentials</h2>

                {/* User ID */}
                <div>
                  <label className="block text-xs font-medium text-blue-100 mb-1.5">
                    <IdCard size={11} className="inline mr-1" />Doctor / Staff ID
                  </label>
                  <input
                    id="reg-userID"
                    name="userID"
                    type="text"
                    autoComplete="username"
                    value={form.userID}
                    onChange={handleChange}
                    placeholder="e.g. DR001"
                    className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white placeholder-blue-300/50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition"
                  />
                </div>

                {/* Full Name */}
                <div>
                  <label className="block text-xs font-medium text-blue-100 mb-1.5">
                    <User size={11} className="inline mr-1" />Full Name
                  </label>
                  <input
                    id="reg-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Dr. John Smith"
                    className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white placeholder-blue-300/50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-medium text-blue-100 mb-1.5">
                    <Lock size={11} className="inline mr-1" />Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Min. 6 characters"
                      className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 pr-12 text-white placeholder-blue-300/50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition"
                    />
                    <button type="button" onClick={() => setShowPassword(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-300/70 hover:text-blue-200 transition">
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {/* Password strength */}
                  {form.password && (
                    <div className="mt-1.5 flex gap-1">
                      {[1,2,3,4].map(i => (
                        <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                          form.password.length >= i * 3
                            ? i <= 1 ? 'bg-red-500' : i <= 2 ? 'bg-orange-400' : i <= 3 ? 'bg-yellow-400' : 'bg-emerald-500'
                            : 'bg-white/15'
                        }`} />
                      ))}
                      <span className="text-[10px] text-blue-300/50 ml-1">
                        {form.password.length < 4 ? 'Weak' : form.password.length < 7 ? 'Fair' : form.password.length < 10 ? 'Good' : 'Strong'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs font-medium text-blue-100 mb-1.5">
                    <Lock size={11} className="inline mr-1" />Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirm"
                      name="confirmPassword"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter password"
                      className={`w-full bg-white/10 border rounded-xl px-4 py-3 pr-12 text-white placeholder-blue-300/50 text-sm focus:outline-none focus:ring-2 transition ${
                        form.confirmPassword && form.confirmPassword !== form.password
                          ? 'border-red-400/60 focus:ring-red-400/30'
                          : form.confirmPassword && form.confirmPassword === form.password
                          ? 'border-emerald-400/60 focus:ring-emerald-400/30'
                          : 'border-white/25 focus:border-blue-400 focus:ring-blue-400/30'
                      }`}
                    />
                    <button type="button" onClick={() => setShowConfirm(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-300/70 hover:text-blue-200 transition">
                      {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                    {form.confirmPassword && form.confirmPassword === form.password && (
                      <CheckCircle2 size={15} className="absolute right-9 top-1/2 -translate-y-1/2 text-emerald-400" />
                    )}
                  </div>
                </div>

                <button type="submit"
                  className="w-full py-3.5 px-6 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-all duration-200 text-sm mt-2">
                  Continue →
                </button>
              </div>
            )}

            {/* ── STEP 2: Professional Details ── */}
            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-white mb-4">Professional Details</h2>

                {/* Designation */}
                <div>
                  <label className="block text-xs font-medium text-blue-100 mb-1.5">
                    <Stethoscope size={11} className="inline mr-1" />Designation
                  </label>
                  <select
                    id="reg-designation"
                    name="designation"
                    value={form.designation}
                    onChange={handleChange}
                    className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition appearance-none"
                  >
                    <option value="" className="bg-slate-800">Select designation…</option>
                    {DESIGNATIONS.map(d => (
                      <option key={d} value={d} className="bg-slate-800">{d}</option>
                    ))}
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="block text-xs font-medium text-blue-100 mb-1.5">
                    <Building2 size={11} className="inline mr-1" />Department
                  </label>
                  <select
                    id="reg-department"
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30 transition appearance-none"
                  >
                    <option value="" className="bg-slate-800">Select department…</option>
                    {DEPARTMENTS.map(d => (
                      <option key={d} value={d} className="bg-slate-800">{d}</option>
                    ))}
                  </select>
                </div>

                {/* Summary Card */}
                <div className="bg-white/5 border border-white/15 rounded-xl p-4 text-xs space-y-2">
                  <p className="text-blue-200/60 font-medium mb-1">Account Summary</p>
                  <div className="flex justify-between"><span className="text-blue-300/60">User ID</span><span className="text-white font-medium">{form.userID}</span></div>
                  <div className="flex justify-between"><span className="text-blue-300/60">Name</span><span className="text-white font-medium">{form.name}</span></div>
                </div>

                <div className="flex gap-3 mt-2">
                  <button type="button" onClick={() => { setStep(1); setError(''); }}
                    className="flex-1 py-3 px-4 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-xl border border-white/20 transition">
                    ← Back
                  </button>
                  <button
                    id="register-submit-btn"
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-all duration-200 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Creating…</>
                    ) : (
                      <><UserPlus size={15} />Create Account</>
                    )}
                  </button>
                </div>
              </div>
            )}

          </form>

          <p className="text-center text-xs text-blue-300/50 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-400 hover:text-blue-300 font-semibold transition">
              Sign In
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-blue-300/30 mt-5">
          AI-ECG System v1.0 · Restricted to authorized medical personnel
        </p>
      </div>
    </div>
  );
};

export default Register;
