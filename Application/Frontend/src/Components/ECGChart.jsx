import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Maximize, Minimize, Grid3X3, Activity, Layers, ChevronLeft,
  ChevronRight, Loader2, AlertCircle, ZoomIn, ZoomOut, Radio
} from 'lucide-react';
import api from '../api/axios';

/* ── Constants ─────────────────────────────────────────────────── */
const LEAD_ORDER    = ['I','II','III','aVR','aVL','aVF','V1','V2','V3','V4','V5','V6'];
const GAIN_OPTIONS  = ['5 mm/mV','10 mm/mV','20 mm/mV'];
const SPEED_OPTIONS = ['12.5 mm/s','25 mm/s','50 mm/s'];

const BtnOutline = ({ children, active, onClick, title }) => (
  <button onClick={onClick} title={title}
    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
    style={{
      background: active ? 'rgba(79, 196, 255, 0.14)' : 'rgba(12, 25, 35, 0.54)',
      color: active ? '#dff7ff' : '#b7d2ec',
      border: `1px solid ${active ? 'rgba(99, 179, 255, 0.28)' : 'rgba(148, 163, 184, 0.16)'}`,
    }}>
    {children}
  </button>
);

/* ── ECG paper grid (clinical navy / cyan) ─────────────────────── */
const ECGGrid = ({ width, height, opacity = 0.16 }) => {
  const small = 20, big = 100;
  const lines = [];
  for (let x = 0; x <= width; x += small) {
    const isBig = x % big === 0;
    lines.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={height}
      stroke="#5bc0d8" strokeWidth={isBig ? 0.9 : 0.22}
      strokeOpacity={isBig ? opacity * 2.2 : opacity} />);
  }
  for (let y = 0; y <= height; y += small) {
    const isBig = y % big === 0;
    lines.push(<line key={`h${y}`} x1={0} y1={y} x2={width} y2={y}
      stroke="#5bc0d8" strokeWidth={isBig ? 0.9 : 0.22}
      strokeOpacity={isBig ? opacity * 2.2 : opacity} />);
  }
  return <>{lines}</>;
};

/* ── Build SVG path ─────────────────────────────────────────────── */
function buildPath(samples, width, height, gain = 1) {
  if (!samples || samples.length < 2) return '';
  const n = samples.length;
  const mid = height / 2;
  let min = Infinity, max = -Infinity;
  for (const v of samples) { if (v < min) min = v; if (v > max) max = v; }
  const span  = Math.max(Math.abs(max - min), 0.01);
  const scale = (height * 0.38 * gain) / span;
  const center = (min + max) / 2;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * width;
    const y = Math.max(1, Math.min(height - 1, mid - (samples[i] - center) * scale));
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return 'M ' + pts.join(' L ');
}

/* ══════════════════════════════════════════════════════════════════ */
const ECGChart = ({ ecgRecord }) => {

  const [signalData,  setSignalData]  = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [viewMode,    setViewMode]    = useState('twelve');
  const [activeLead,  setActiveLead]  = useState('II');
  const [gainIdx,     setGainIdx]     = useState(1);
  const [speedIdx,    setSpeedIdx]    = useState(1);
  const [showGrid,    setShowGrid]    = useState(true);
  const [fullscreen,  setFullscreen]  = useState(false);
  const [windowStart, setWindowStart] = useState(0);
  const [windowEnd,   setWindowEnd]   = useState(0.3);

  const gainFactor = [0.5, 1, 2][gainIdx];

  /* Fetch signal */
  useEffect(() => {
    if (!ecgRecord?._id) {
      queueMicrotask(() => setSignalData(null));
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true); setError('');
      try {
        const res = await api.get(`/api/ecg/${ecgRecord._id}/signal`);
        if (!cancelled) { setSignalData(res.data?.data ?? res.data); setWindowStart(0); setWindowEnd(0.3); }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load ECG signal.');
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [ecgRecord?._id]);

  /* Windowed samples */
  const getWindowedSamples = useCallback((lead) => {
    if (!signalData?.signal?.[lead]) return null;
    const all = signalData.signal[lead];
    const n   = all.length;
    return all.slice(Math.floor(windowStart * n), Math.max(Math.floor(windowStart * n) + 10, Math.floor(windowEnd * n)));
  }, [signalData, windowStart, windowEnd]);

  /* ESC to exit fullscreen */
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') setFullscreen(false); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  /* Scrubber */
  const scrubberRef = useRef(null);
  const dragging    = useRef(null);
  const dragStartX  = useRef(0);
  const dragStartV  = useRef([0, 0]);
  const onUpRef     = useRef(null);

  const onMove = useCallback(e => {
    if (!scrubberRef.current || !dragging.current) return;
    const dx   = (e.clientX - dragStartX.current) / scrubberRef.current.getBoundingClientRect().width;
    const [s, en] = dragStartV.current;
    const span = en - s;
    if (dragging.current === 'left')   setWindowStart(Math.max(0, Math.min(en - 0.05, s + dx)));
    else if (dragging.current === 'right') setWindowEnd(Math.min(1, Math.max(s + 0.05, en + dx)));
    else { const ns = Math.max(0, Math.min(1 - span, s + dx)); setWindowStart(ns); setWindowEnd(ns + span); }
  }, []);

  const onUp = useCallback(() => {
    dragging.current = null;
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUpRef.current);
  }, [onMove]);
  useEffect(() => {
    onUpRef.current = onUp;
  }, [onUp]);

  const onDown = (e, handle) => {
    e.preventDefault();
    dragging.current = handle; dragStartX.current = e.clientX; dragStartV.current = [windowStart, windowEnd];
    window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
  };

  const navLead = dir => {
    const leads = signalData?.leadNames || LEAD_ORDER;
    const i = leads.indexOf(activeLead);
    setActiveLead(leads[(i + dir + leads.length) % leads.length]);
  };

  const hasData = !!signalData;
  const leads   = hasData ? (signalData.leadNames || LEAD_ORDER) : LEAD_ORDER;

  return (
    <div style={fullscreen ? { position: 'fixed', inset: 0, zIndex: 50, background: '#0d1117', display: 'flex', flexDirection: 'column', padding: 16, overflow: 'auto' } : {}}>

      {/* Section header */}
      <div className="ecg-chart-header flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <Radio size={14} style={{ color: '#66d9ff' }} />
          <span className="text-sm font-bold" style={{ color: '#17354b' }}>12-Lead ECG Signal</span>
          {hasData && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold"
              style={{ background: 'rgba(29,180,122,0.1)', border: '1px solid rgba(29,180,122,0.22)', color: '#1db47a' }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#1db47a' }} />
              {signalData.recordName || ecgRecord?.recordName}
            </span>
          )}
        </div>
        <div className="ecg-view-toggle flex items-center gap-1.5">
          <BtnOutline active={viewMode === 'twelve'} onClick={() => setViewMode('twelve')}>
            <Layers size={12} /> 12-Lead
          </BtnOutline>
          <BtnOutline active={viewMode === 'single'} onClick={() => setViewMode('single')}>
            <Activity size={12} /> Single
          </BtnOutline>
        </div>
      </div>

      {/* Card */}
      <div className={`rounded-2xl overflow-hidden ${fullscreen ? 'flex-1 flex flex-col' : ''}`}
        style={{ background: 'linear-gradient(180deg, #051b2d 0%, #0b2c46 100%)', border: '1px solid rgba(103, 180, 255, 0.18)', boxShadow: '0 18px 35px rgba(11, 44, 70, 0.28)' }}>

        {/* Controls */}
        <div className="ecg-controls flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
          style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.12)', background: 'rgba(7, 28, 43, 0.78)' }}>

          {viewMode === 'single' && (
            <div className="flex flex-wrap items-center gap-3">
              {[
                { label: 'Lead', val: activeLead, opts: leads, set: v => setActiveLead(v) },
                { label: 'Gain', val: GAIN_OPTIONS[gainIdx], opts: GAIN_OPTIONS, set: v => setGainIdx(GAIN_OPTIONS.indexOf(v)) },
                { label: 'Speed', val: SPEED_OPTIONS[speedIdx], opts: SPEED_OPTIONS, set: v => setSpeedIdx(SPEED_OPTIONS.indexOf(v)) },
              ].map(({ label, val, opts, set }) => (
                <label key={label} className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold" style={{ color: '#484f58' }}>{label}:</span>
                  <select value={val} onChange={e => set(e.target.value)}
                    style={{ background: 'rgba(12, 25, 35, 0.7)', border: '1px solid rgba(148, 163, 184, 0.18)', borderRadius: 6, padding: '4px 8px', fontSize: 12, color: '#dff7ff', outline: 'none', cursor: 'pointer' }}>
                    {opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                </label>
              ))}
            </div>
          )}

          {viewMode === 'twelve' && (
            <div className="flex items-center gap-2">
              <button onClick={() => setGainIdx(i => Math.max(0, i - 1))}
                className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                style={{ background: '#161b22', border: '1px solid #21262d', color: '#8b949e' }}>
                <ZoomOut size={13} />
              </button>
              <span className="text-xs font-semibold min-w-[72px] text-center" style={{ color: '#8b949e' }}>
                {GAIN_OPTIONS[gainIdx]}
              </span>
              <button onClick={() => setGainIdx(i => Math.min(2, i + 1))}
                className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
                style={{ background: '#161b22', border: '1px solid #21262d', color: '#8b949e' }}>
                <ZoomIn size={13} />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button onClick={() => setShowGrid(g => !g)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: showGrid ? 'rgba(79, 196, 255, 0.14)' : 'rgba(12, 25, 35, 0.54)',
                color: showGrid ? '#dff7ff' : '#b7d2ec',
                border: `1px solid ${showGrid ? 'rgba(99, 179, 255, 0.28)' : 'rgba(148, 163, 184, 0.16)'}`,
              }}>
              <Grid3X3 size={12} /> Grid
            </button>
            <button onClick={() => setFullscreen(f => !f)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
              style={{ background: 'rgba(12, 25, 35, 0.54)', border: '1px solid rgba(148, 163, 184, 0.16)', color: '#b7d2ec' }}>
              {fullscreen ? <Minimize size={12} /> : <Maximize size={12} />}
              {fullscreen ? 'Exit' : 'Full Screen'}
            </button>
          </div>
        </div>

        {/* Chart body */}
        <div className={`relative ${fullscreen ? 'flex-1 overflow-y-auto' : ''}`}>

          {/* Loading */}
          {loading && (
            <div className="absolute inset-0 z-20 flex items-center justify-center"
              style={{ background: 'rgba(13,17,23,0.85)', backdropFilter: 'blur(4px)' }}>
              <div className="flex flex-col items-center gap-3">
                <Loader2 size={24} className="animate-spin" style={{ color: '#2f81f7' }} />
                <p className="text-sm font-medium" style={{ color: '#8b949e' }}>Loading ECG signal…</p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="flex items-start gap-3 m-4 p-3.5 rounded-xl text-xs"
              style={{ background: 'rgba(248,81,73,0.08)', border: '1px solid rgba(248,81,73,0.2)', color: '#f85149' }}>
              <AlertCircle size={14} className="shrink-0 mt-0.5" /> {error}
            </div>
          )}

          {/* Empty */}
          {!hasData && !loading && !error && (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: '#161b22', border: '1px solid #21262d' }}>
                <Activity size={24} style={{ color: '#30363d' }} />
              </div>
              <p className="text-sm font-semibold" style={{ color: '#484f58' }}>Upload ECG files to visualise signal</p>
              <p className="text-xs" style={{ color: '#30363d' }}>All 12 leads will render here</p>
            </div>
          )}

          {/* ── 12-LEAD VIEW ── */}
          {hasData && !loading && viewMode === 'twelve' && (
            <div>
              {leads.map((lead, idx) => {
                const samples = signalData.signal?.[lead] ?? null;
                return (
                  <div key={lead}
                    className="flex items-stretch cursor-pointer transition-colors"
                    style={{ borderBottom: '1px solid #21262d', background: idx % 2 === 0 ? '#161b22' : '#0d1117' }}
                    onClick={() => { setActiveLead(lead); setViewMode('single'); }}
                    title={`Click to open ${lead} in single-lead view`}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(47,129,247,0.04)'}
                    onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? '#161b22' : '#0d1117'}>

                    {/* Lead label */}
                    <div className="w-12 shrink-0 flex items-center justify-center text-xs font-bold select-none"
                      style={{ color: '#484f58', borderRight: '1px solid #21262d', fontFamily: 'JetBrains Mono, monospace' }}>
                      {lead}
                    </div>

                    {/* Signal */}
                    <div className="flex-1 overflow-hidden">
                      <svg className="w-full" height={70} viewBox="0 0 1000 70"
                        preserveAspectRatio="none" style={{ display: 'block' }}>
                        {showGrid && <ECGGrid width={1000} height={70} opacity={0.12} />}
                        <line x1={0} y1={35} x2={1000} y2={35}
                          stroke="rgba(248,81,73,0.12)" strokeWidth={0.8} />
                        {samples && (
                          <path d={buildPath(samples, 1000, 70, gainFactor)}
                            fill="none" stroke="#2f81f7" strokeWidth={1.3}
                            strokeLinejoin="round" strokeLinecap="round" />
                        )}
                        {!samples && (
                          <text x={500} y={35} textAnchor="middle" dominantBaseline="middle"
                            fill="#30363d" fontSize={10}>no data</text>
                        )}
                      </svg>
                    </div>
                  </div>
                );
              })}

              {/* X-axis */}
              <div className="flex justify-between pl-14 pr-3 py-2 text-[10px] font-mono"
                style={{ color: '#484f58', borderTop: '1px solid #21262d', background: '#0d1117' }}>
                {Array.from({ length: 11 }, (_, i) => <span key={i}>{i}s</span>)}
              </div>
            </div>
          )}

          {/* ── SINGLE LEAD VIEW ── */}
          {hasData && !loading && viewMode === 'single' && (
            <div className="p-4">

              {/* Nav */}
              <div className="flex items-center justify-between mb-3">
                <button onClick={() => navLead(-1)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
                  style={{ background: '#0d1117', border: '1px solid #21262d', color: '#8b949e' }}>
                  <ChevronLeft size={15} />
                </button>
                <span className="text-sm font-bold font-mono" style={{ color: '#e6edf3' }}>Lead {activeLead}</span>
                <button onClick={() => navLead(1)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
                  style={{ background: '#0d1117', border: '1px solid #21262d', color: '#8b949e' }}>
                  <ChevronRight size={15} />
                </button>
              </div>

              {/* Main chart */}
              <div className="relative w-full rounded-xl overflow-hidden"
                style={{ height: 260, background: '#0d1117', border: '1px solid #21262d' }}>

                {/* Y-axis */}
                <div className="absolute left-0 top-0 bottom-0 w-8 flex flex-col justify-between items-end pr-1.5 py-3 z-10 select-none"
                  style={{ color: '#484f58', fontSize: 9, fontFamily: 'JetBrains Mono, monospace', background: 'rgba(13,17,23,0.9)' }}>
                  {['+2','+1','0','-1','-2'].map(v => <span key={v}>{v}</span>)}
                </div>

                {/* SVG */}
                <div className="absolute inset-0 left-8">
                  <svg className="w-full h-full" viewBox="0 0 1000 260" preserveAspectRatio="none">
                    {showGrid && <ECGGrid width={1000} height={260} opacity={0.13} />}
                    {/* Reference lines */}
                    {[0.1, 0.3, 0.5, 0.7, 0.9].map((f, i) => (
                      <line key={i} x1={0} y1={f * 260} x2={1000} y2={f * 260}
                        stroke="#30363d" strokeOpacity={f === 0.5 ? 0.5 : 0.25}
                        strokeWidth={f === 0.5 ? 1 : 0.5}
                        strokeDasharray={f !== 0.5 ? '4,4' : undefined} />
                    ))}
                    {/* Signal */}
                    {(() => {
                      const s = getWindowedSamples(activeLead);
                      if (!s || s.length < 2) return null;
                      const d = buildPath(s, 1000, 260, gainFactor);
                      return (
                        <>
                          <path d={d} fill="none" stroke="#f85149" strokeWidth={7} strokeOpacity={0.08} strokeLinejoin="round" />
                          <path d={d} fill="none" stroke="#f85149" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              {/* X-axis */}
              <div className="flex justify-between mt-1.5 px-1 text-[10px] font-mono" style={{ color: '#484f58' }}>
                {(() => {
                  const dur = signalData.durationSeconds || 10;
                  const s = windowStart * dur, e = windowEnd * dur;
                  return Array.from({ length: 11 }, (_, i) => (
                    <span key={i}>{(s + (i / 10) * (e - s)).toFixed(1)}</span>
                  ));
                })()}
              </div>
              <div className="text-center text-[10px] mt-0.5" style={{ color: '#30363d' }}>Time (s)</div>

              {/* Scrubber */}
              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: '#30363d' }}>Navigator</p>
                <div ref={scrubberRef}
                  className="relative h-10 rounded-lg overflow-hidden select-none cursor-crosshair"
                  style={{ background: '#0d1117', border: '1px solid #21262d' }}>
                  {/* Overview */}
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1000 40" preserveAspectRatio="none">
                    {(() => {
                      const all = signalData.signal?.[activeLead];
                      if (!all) return null;
                      return <path d={buildPath(all, 1000, 40, 1)} fill="none"
                        stroke="#f85149" strokeOpacity={0.35} strokeWidth={1.2} strokeLinejoin="round" />;
                    })()}
                  </svg>
                  {/* Window */}
                  <div className="absolute top-0 bottom-0 cursor-grab"
                    style={{
                      left: `${windowStart * 100}%`, right: `${(1 - windowEnd) * 100}%`,
                      background: 'rgba(47,129,247,0.1)',
                      borderLeft: '2px solid #2f81f7', borderRight: '2px solid #2f81f7',
                    }}
                    onMouseDown={e => onDown(e, 'window')}>
                    {[['left','-translate-x-1/2 left-0'],['right','translate-x-1/2 right-0']].map(([side, cls]) => (
                      <div key={side}
                        className={`absolute top-1/2 -translate-y-1/2 ${cls} w-2.5 h-6 rounded cursor-col-resize flex items-center justify-center`}
                        style={{ background: '#2f81f7', boxShadow: '0 0 6px rgba(47,129,247,0.5)' }}
                        onMouseDown={e => { e.stopPropagation(); onDown(e, side); }}>
                        <div className="w-0.5 h-3 rounded-full bg-white opacity-70" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Lead pills */}
              <div className="flex flex-wrap gap-1.5 mt-4">
                {leads.map(lead => (
                  <button key={lead} onClick={() => setActiveLead(lead)}
                    className="px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all font-mono"
                    style={{
                      background: lead === activeLead ? 'rgba(47,129,247,0.2)' : '#0d1117',
                      color: lead === activeLead ? '#2f81f7' : '#484f58',
                      border: `1px solid ${lead === activeLead ? 'rgba(47,129,247,0.4)' : '#21262d'}`,
                      boxShadow: lead === activeLead ? '0 0 8px rgba(47,129,247,0.2)' : 'none',
                    }}>
                    {lead}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {hasData && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2.5 text-[11px] font-mono"
            style={{ borderTop: '1px solid #21262d', background: '#0d1117', color: '#484f58' }}>
            <span style={{ color: '#3fb950' }}>●</span>
            <span>{signalData.samplingRate} Hz</span>
            <span>·</span>
            <span>{signalData.durationSeconds}s</span>
            <span>·</span>
            <span>{signalData.numberOfLeads} leads</span>
            <span>·</span>
            <span>{signalData.displaySamples} pts/lead</span>
            <span className="ml-auto" style={{ color: '#30363d' }}>
              {GAIN_OPTIONS[gainIdx]} · {SPEED_OPTIONS[speedIdx]}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ECGChart;
