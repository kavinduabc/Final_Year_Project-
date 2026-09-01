import { useState, useEffect, useRef, useCallback } from 'react';
import { Maximize, Minimize, Loader2, AlertCircle, Activity, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/axios';

const LEAD_ORDER    = ['I','II','III','aVR','aVL','aVF','V1','V2','V3','V4','V5','V6'];
const GAIN_OPTIONS  = ['5 mm/mV', '10 mm/mV', '20 mm/mV'];
const SPEED_OPTIONS = ['12.5 mm/s', '25 mm/s', '50 mm/s'];

/* ── Drop-down selector ─────────────────────────────────────── */
const CtrlSelect = ({ label, value, options, onChange }) => (
  <label className="flex items-center gap-1.5">
    <span className="text-[12px] font-medium text-slate-600">{label}:</span>
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="text-[12px] border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-800 outline-none focus:border-blue-400 cursor-pointer"
    >
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  </label>
);

/* ── Clinical ECG grid (light pink/red, matches paper ECG) ──── */
const ECGGrid = ({ width, height }) => {
  const small = 20, big = 100;
  const lines = [];
  for (let x = 0; x <= width; x += small) {
    const big_ = x % big === 0;
    lines.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={height}
      stroke="#f9a8d4" strokeWidth={big_ ? 0.7 : 0.25} strokeOpacity={big_ ? 0.6 : 0.35} />);
  }
  for (let y = 0; y <= height; y += small) {
    const big_ = y % big === 0;
    lines.push(<line key={`h${y}`} x1={0} y1={y} x2={width} y2={y}
      stroke="#f9a8d4" strokeWidth={big_ ? 0.7 : 0.25} strokeOpacity={big_ ? 0.6 : 0.35} />);
  }
  return <>{lines}</>;
};

/* ── Build SVG path ─────────────────────────────────────────── */
function buildPath(samples, width, height, gain = 1) {
  if (!samples || samples.length < 2) return '';
  const n   = samples.length;
  const mid = height / 2;
  let mn = Infinity, mx = -Infinity;
  for (const v of samples) { if (v < mn) mn = v; if (v > mx) mx = v; }
  const span  = Math.max(Math.abs(mx - mn), 0.01);
  const scale = (height * 0.38 * gain) / span;
  const ctr   = (mn + mx) / 2;
  const pts   = [];
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * width;
    const y = Math.max(1, Math.min(height - 1, mid - (samples[i] - ctr) * scale));
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return 'M ' + pts.join(' L ');
}

/* ═══════════════════════════════════════════════════════════════ */
const ECGChart = ({ ecgRecord }) => {
  const [signalData, setSignalData] = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [activeLead, setActiveLead] = useState('II');
  const [gainIdx,    setGainIdx]    = useState(1);
  const [speedIdx,   setSpeedIdx]   = useState(1);
  const [showGrid,   setShowGrid]   = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [winStart,   setWinStart]   = useState(0);
  const [winEnd,     setWinEnd]     = useState(1);   /* show full signal by default */

  const gainFactor = [0.5, 1, 2][gainIdx];

  /* Fetch */
  useEffect(() => {
    if (!ecgRecord?._id) { setSignalData(null); return; }
    let cancelled = false;
    (async () => {
      setLoading(true); setError('');
      try {
        const res = await api.get(`/api/ecg/${ecgRecord._id}/signal`);
        if (!cancelled) { setSignalData(res.data?.data ?? res.data); setWinStart(0); setWinEnd(1); }
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.message || 'Failed to load signal.');
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [ecgRecord?._id]);

  /* Windowed samples */
  const getWin = useCallback(lead => {
    if (!signalData?.signal?.[lead]) return null;
    const all = signalData.signal[lead];
    const n   = all.length;
    return all.slice(Math.floor(winStart * n), Math.max(Math.floor(winStart * n) + 10, Math.floor(winEnd * n)));
  }, [signalData, winStart, winEnd]);

  /* ESC */
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') setFullscreen(false); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  /* Scrubber */
  const scrubRef  = useRef(null);
  const dragging  = useRef(null);
  const dragX0    = useRef(0);
  const dragV0    = useRef([0, 1]);
  const onUpRef   = useRef(null);

  const onMove = useCallback(e => {
    if (!scrubRef.current || !dragging.current) return;
    const dx = (e.clientX - dragX0.current) / scrubRef.current.getBoundingClientRect().width;
    const [s, en] = dragV0.current;
    const sp = en - s;
    if      (dragging.current === 'left')  setWinStart(Math.max(0, Math.min(en - 0.05, s + dx)));
    else if (dragging.current === 'right') setWinEnd(Math.min(1, Math.max(s + 0.05, en + dx)));
    else { const ns = Math.max(0, Math.min(1 - sp, s + dx)); setWinStart(ns); setWinEnd(ns + sp); }
  }, []);

  const onUp = useCallback(() => {
    dragging.current = null;
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUpRef.current);
  }, [onMove]);
  useEffect(() => { onUpRef.current = onUp; }, [onUp]);

  const onDown = (e, handle) => {
    e.preventDefault();
    dragging.current = handle; dragX0.current = e.clientX; dragV0.current = [winStart, winEnd];
    window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
  };

  const navLead = dir => {
    const leads = signalData?.leadNames || LEAD_ORDER;
    const i = leads.indexOf(activeLead);
    setActiveLead(leads[(i + dir + leads.length) % leads.length]);
  };

  const hasData = !!signalData;
  const leads   = hasData ? (signalData.leadNames || LEAD_ORDER) : LEAD_ORDER;
  const samples = getWin(activeLead);

  /* ── Time axis ticks ── */
  const dur  = signalData?.durationSeconds || 10;
  const s0   = winStart * dur;
  const s1   = winEnd   * dur;
  const ticks = Array.from({ length: 11 }, (_, i) => +(s0 + i * (s1 - s0) / 10).toFixed(1));

  return (
    <div style={fullscreen ? { position: 'fixed', inset: 0, zIndex: 50, background: '#fff', display: 'flex', flexDirection: 'column', padding: 12, overflow: 'auto' } : {}}>
      <div className="card">
        {/* Controls bar */}
        <div
          className="flex flex-wrap items-center gap-3 px-4 py-2.5 border-b border-slate-100 bg-slate-50"
          style={{ borderRadius: '12px 12px 0 0' }}
        >
          <CtrlSelect label="Lead"  value={activeLead}          options={leads}          onChange={v => setActiveLead(v)} />
          <CtrlSelect label="Gain"  value={GAIN_OPTIONS[gainIdx]}  options={GAIN_OPTIONS}  onChange={v => setGainIdx(GAIN_OPTIONS.indexOf(v))} />
          <CtrlSelect label="Speed" value={SPEED_OPTIONS[speedIdx]} options={SPEED_OPTIONS} onChange={v => setSpeedIdx(SPEED_OPTIONS.indexOf(v))} />

          <div className="ml-auto flex items-center gap-2">
            {/* 3-in-1 toggle from image */}
            <div className="flex rounded-lg border border-slate-200 overflow-hidden shadow-sm">
              {['3-in-1','6-in-1'].map(m => (
                <button
                  key={m}
                  className="px-4 py-1.5 text-[12px] font-bold transition-all duration-300"
                  style={{ background: m === '3-in-1' ? '#2563eb' : '#fff', color: m === '3-in-1' ? '#fff' : '#64748b' }}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              onClick={() => setFullscreen(f => !f)}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[12px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 shadow-sm transition-all duration-300"
            >
              {fullscreen ? <Minimize size={11} /> : <Maximize size={11} />}
              {fullscreen ? 'Exit' : 'Full Screen'}
            </button>
          </div>
        </div>

        {/* Chart body */}
        <div className="relative">
          {/* Loading */}
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3">
                <Loader2 size={22} className="animate-spin text-blue-600" />
                <p className="text-[12px] font-medium text-slate-600">Loading ECG signal…</p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="flex items-start gap-2 m-4 p-3 rounded-lg text-[12px] bg-red-50 border border-red-200 text-red-700">
              <AlertCircle size={13} className="shrink-0 mt-0.5" />{error}
            </div>
          )}

          {/* Empty */}
          {!hasData && !loading && !error && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                <Activity size={22} className="text-slate-400" />
              </div>
              <p className="text-[13px] font-semibold text-slate-700">Upload ECG files to visualise signal</p>
              <p className="text-[11px] text-slate-400">All 12 leads will render here</p>
            </div>
          )}

          {/* ── Main ECG chart — light theme with pink grid ── */}
          {hasData && !loading && (
            <>
              {/* Y-axis labels + chart side by side */}
              <div className="flex items-stretch" style={{ background: '#fffbfb' }}>
                {/* Y axis */}
                <div
                  className="flex flex-col justify-between items-end pr-2 py-3 select-none shrink-0"
                  style={{ width: 32, fontSize: 10, color: '#94a3b8', fontFamily: 'JetBrains Mono,monospace' }}
                >
                  {['2','1','0','-1','-2'].map(v => <span key={v}>{v}</span>)}
                </div>

                {/* Signal */}
                <div className="flex-1 overflow-hidden relative" style={{ height: 220 }}>
                  <svg className="w-full h-full" viewBox="0 0 1000 220" preserveAspectRatio="none">
                    {/* Pink clinical grid */}
                    {showGrid && <ECGGrid width={1000} height={220} />}
                    {/* Zero line */}
                    <line x1={0} y1={110} x2={1000} y2={110} stroke="#fca5a5" strokeWidth={0.8} strokeOpacity={0.5} />
                    {/* ECG trace */}
                    {samples && samples.length >= 2 && (
                      <path
                        d={buildPath(samples, 1000, 220, gainFactor)}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth={1.6}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                  {/* mV label */}
                  <div
                    className="absolute left-1 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400"
                    style={{ writingMode: 'vertical-rl', transform: 'translateY(-50%) rotate(180deg)' }}
                  >
                    mV
                  </div>
                </div>
              </div>

              {/* X-axis */}
              <div
                className="flex justify-between px-10 pb-2 pt-1 text-[10px] font-mono text-slate-400"
                style={{ borderTop: '1px solid #f1f5f9', background: '#fffbfb' }}
              >
                {ticks.map((t, i) => <span key={i}>{t}</span>)}
              </div>
              <p className="text-center text-[10px] text-slate-400 pb-2">Time (s)</p>

              {/* ── Scrubber / Navigator ── */}
              <div
                className="mx-4 mb-3 relative rounded-lg overflow-hidden select-none cursor-crosshair"
                style={{ height: 36, background: '#fafafa', border: '1px solid #e2e8f0' }}
                ref={scrubRef}
              >
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1000 36" preserveAspectRatio="none">
                  {(() => {
                    const all = signalData.signal?.[activeLead];
                    if (!all) return null;
                    return <path d={buildPath(all, 1000, 36, 1)} fill="none" stroke="#ef4444" strokeOpacity={0.4} strokeWidth={1.2} strokeLinejoin="round" />;
                  })()}
                </svg>
                {/* Window highlight */}
                <div
                  className="absolute top-0 bottom-0 cursor-grab"
                  style={{
                    left: `${winStart * 100}%`, right: `${(1 - winEnd) * 100}%`,
                    background: 'rgba(37,99,235,0.10)',
                    borderLeft: '2px solid #2563eb', borderRight: '2px solid #2563eb',
                  }}
                  onMouseDown={e => onDown(e, 'window')}
                >
                  {[['left','-translate-x-1/2 left-0'],['right','translate-x-1/2 right-0']].map(([side, cls]) => (
                    <div
                      key={side}
                      className={`absolute top-1/2 -translate-y-1/2 ${cls} w-2 h-5 rounded cursor-col-resize`}
                      style={{ background: '#2563eb' }}
                      onMouseDown={e => { e.stopPropagation(); onDown(e, side); }}
                    />
                  ))}
                </div>
              </div>

              {/* ── Lead selector toggle group ── */}
              <div className="flex flex-wrap gap-1.5 px-4 pb-4">
                {leads.map(lead => (
                  <button
                    key={lead}
                    onClick={() => setActiveLead(lead)}
                    className="px-3 py-1.5 rounded-md text-[12px] font-semibold font-mono transition-all"
                    style={{
                      background: lead === activeLead ? '#2563eb' : '#ffffff',
                      color:      lead === activeLead ? '#ffffff' : '#64748b',
                      border:     lead === activeLead ? '1px solid #2563eb' : '1px solid #d1d5db',
                      boxShadow:  lead === activeLead ? '0 1px 6px rgba(37,99,235,0.25)' : 'none',
                    }}
                  >
                    {lead}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer metadata */}
        {hasData && (
          <div
            className="flex flex-wrap items-center gap-x-4 px-4 py-2 text-[10px] font-mono text-slate-400 border-t border-slate-100 bg-slate-50"
            style={{ borderRadius: '0 0 12px 12px' }}
          >
            <span className="text-emerald-500 font-bold">●</span>
            <span>{signalData.samplingRate} Hz</span>
            <span>·</span><span>{signalData.durationSeconds}s</span>
            <span>·</span><span>{signalData.numberOfLeads} leads</span>
            <span>·</span><span>{signalData.displaySamples} pts/lead</span>
            <span className="ml-auto">{GAIN_OPTIONS[gainIdx]} · {SPEED_OPTIONS[speedIdx]}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ECGChart;
