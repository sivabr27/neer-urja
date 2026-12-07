import React, { useEffect, useRef, useState } from 'react';

/* Measure the real pixel width so SVG text renders at its true size in any card. */
function useWidth(init = 640) {
  const ref = useRef(null); const [w, setW] = useState(init);
  useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(([e]) => { const v = Math.round(e.contentRect.width); if (v > 40) setW(v); }); ro.observe(el); return () => ro.disconnect(); }, []);
  return [ref, w];
}

const nice = (max) => { if (max <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(max))); const m = max / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
const fmt = v => Math.abs(v) >= 1e5 ? (v / 1e5).toFixed(1) + 'L' : Math.abs(v) >= 1000 ? (v / 1000).toFixed(v >= 1e4 ? 0 : 1) + 'k' : (+v.toFixed(2)).toString();

/* The 24-hour armature: same columns as the timetable. Peak and solar bands come from the grid signal. */
export const HOURS = Array.from({ length: 24 }, (_, h) => h);
export const isPeak = h => h >= 7 && h < 10;
export const isSolar = h => h >= 10 && h < 15;

export function HourChart({ series, height = 200, hline, hlineLabel, unit = 'kW', yMax, armature, now }) {
  const [hover, setHover] = useState(null);
  const W = 960, H = height;
  const max = yMax || nice(Math.max(hline || 0, ...series.flatMap(s => s.values)) * 1.08);
  const x = h => (h + 0.5) * W / 24, y = v => H * (1 - v / max);
  const ticks = [0, max / 2, max];
  return (
    <div className={'hourchart' + (armature ? ' arm arm-' + armature : '')} onMouseLeave={() => setHover(null)}>
      <div className="hc-y" style={{ height }}>{ticks.slice().reverse().map(t => <span key={t}>{fmt(t)}</span>)}</div>
      <div className="hc-plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }} role="img" aria-label={series.map(s => s.name).join(', ')}>
          {HOURS.map(h => <rect key={h} x={h * W / 24} y={0} width={W / 24} height={H} className={isPeak(h) ? 'b-peak' : isSolar(h) ? 'b-solar' : 'b-none'} onMouseEnter={() => setHover(h)} />)}
          {HOURS.map(h => <line key={'g' + h} x1={h * W / 24} x2={h * W / 24} y1={0} y2={H} className="gridline" />)}
          {ticks.map(t => <line key={'t' + t} x1={0} x2={W} y1={y(t)} y2={y(t)} className="gridline h" />)}
          {hline != null && <line x1={0} x2={W} y1={y(hline)} y2={y(hline)} className="hline" />}
          {series.map(s => <polyline key={s.name} points={s.values.map((v, h) => `${x(h)},${y(v)}`).join(' ')} fill="none" stroke={s.color} strokeWidth={s.width || 2} strokeDasharray={s.dash ? '5 4' : null} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />)}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} className="cursor" />}
          {now != null && <line x1={now * W / 24} x2={now * W / 24} y1={0} y2={H} className="nowline" />}
        </svg>
        {now != null && <span className="hc-now" style={{ left: `${now / 24 * 100}%` }}>now</span>}
        {hline != null && hlineLabel && <span className="hc-hl" style={{ top: y(hline) / H * height - 16 }}>{hlineLabel}</span>}
        <div className="hc-x">{HOURS.map(h => <span key={h}>{String(h).padStart(2, '0')}</span>)}</div>
        {hover != null && <div className="tip" style={{ left: `${(hover + 0.5) / 24 * 100}%` }}>
          <b>{String(hover).padStart(2, '0')}:00–{String(hover + 1).padStart(2, '0')}:00{isPeak(hover) ? ' · peak' : isSolar(hover) ? ' · spare solar' : ''}</b>
          {series.map(s => <span key={s.name}><i style={{ background: s.color }} />{s.name}: {Math.round(s.values[hover])} {unit}</span>)}</div>}
      </div>
      {armature ? <div className="hc-r">{unit}</div> : null}
    </div>
  );
}

export const Legend = ({ items }) => <div className="legend">{items.map(([c, l, k]) => <span key={l}><i className={k || ''} style={c ? { background: c } : null} />{l}</span>)}</div>;

export function LineChart({ labels, series, height = 220, unit = '', yMin, yMax, hline, dots, xEvery }) {
  const [hover, setHover] = useState(null);
  const [ref, W] = useWidth();
  const H = height, l = 44, r = 10, top = 10, bot = 24;
  const all = series.flatMap(s => s.values).filter(v => v != null);
  const lo = yMin != null ? yMin : Math.min(0, ...all), hi = yMax != null ? yMax : nice(Math.max(...all, hline || 0) * 1.08);
  const n = labels.length, x = i => l + (W - l - r) * (n === 1 ? 0.5 : i / (n - 1)), y = v => top + (H - top - bot) * (1 - (v - lo) / (hi - lo || 1));
  const ticks = [lo, lo + (hi - lo) / 2, hi], every = Math.max(xEvery || 1, Math.ceil(n / Math.max(3, Math.floor((W - l) / 56))));
  return (
    <div className="chart" ref={ref} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={series.map(s => s.name).join(', ')}>
        {ticks.map(t => <g key={t}><line x1={l} x2={W - r} y1={y(t)} y2={y(t)} className="gridline h" /><text x={l - 6} y={y(t) + 4} textAnchor="end" className="ax">{fmt(t)}</text></g>)}
        {hline != null && <line x1={l} x2={W - r} y1={y(hline)} y2={y(hline)} className="hline" />}
        {labels.map((t, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 6} textAnchor={i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'} className="ax">{t}</text>)}
        {series.map(s => <g key={s.name}><polyline points={s.values.map((v, i) => v == null ? '' : `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={s.color} strokeWidth={s.width || 2} strokeDasharray={s.dash ? '5 4' : null} strokeLinejoin="round" />
          {(dots || s.dots) && s.values.map((v, i) => v != null && <circle key={i} cx={x(i)} cy={y(v)} r={3.2} fill={s.dotColors ? s.dotColors[i] : s.color} />)}</g>)}
        {labels.map((t, i) => <rect key={'h' + i} x={x(i) - (W - l - r) / n / 2} y={top} width={(W - l - r) / n} height={H - top - bot} fill="transparent" onMouseEnter={() => setHover(i)} />)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={top} y2={H - bot} className="cursor" />}
      </svg>
      {hover != null && <div className="tip" style={{ left: (x(hover) / W * 100) + '%' }}><b>{labels[hover]}</b>{series.map(s => <span key={s.name}><i style={{ background: s.color }} />{s.name}: {s.values[hover] == null ? '—' : fmt(s.values[hover])} {unit}</span>)}</div>}
    </div>
  );
}

export function Bars({ items, unit = '', height, max, format = fmt }) {
  const m = max || Math.max(...items.map(i => i.value)) || 1;
  return <div className="bars" style={height ? { minHeight: height } : null}>{items.map(i => (
    <div key={i.label} className="bar-row"><span className="bar-l">{i.label}</span><span className="bar-t"><i style={{ width: Math.max(0.5, i.value / m * 100) + '%', background: i.color }} /></span><span className="bar-v">{format(i.value)}{unit}</span></div>))}</div>;
}

export function Scatter({ points, fit, height = 220, xlabel, ylabel }) {
  const [ref, W] = useWidth();
  const H = height, l = 44, r = 10, top = 10, bot = 34;
  const xs = points.map(p => p.x), ys = points.map(p => p.y), x0 = 0, x1 = nice(Math.max(...xs) * 1.05), y1 = nice(Math.max(...ys) * 1.1);
  const x = v => l + (W - l - r) * (v - x0) / (x1 - x0), y = v => top + (H - top - bot) * (1 - v / y1);
  return (
    <div className="chart" ref={ref}><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ylabel + ' against ' + xlabel}>
      {[0, y1 / 2, y1].map(t => <g key={t}><line x1={l} x2={W - r} y1={y(t)} y2={y(t)} className="gridline h" /><text x={l - 6} y={y(t) + 4} textAnchor="end" className="ax">{fmt(t)}</text></g>)}
      {[0, x1 / 2, x1].map(t => <text key={t} x={x(t)} y={H - 14} textAnchor={t === x1 ? 'end' : t === 0 ? 'start' : 'middle'} className="ax">{fmt(t)}</text>)}
      <text x={(W + l) / 2} y={H - 2} textAnchor="middle" className="ax ax-t">{xlabel}</text>
      {fit && <line x1={x(x0)} x2={x(x1)} y1={y(fit.a + fit.b * x0)} y2={y(fit.a + fit.b * x1)} className="fit" />}
      {points.map((p, i) => <circle key={i} cx={x(p.x)} cy={y(p.y)} r={4} fill={p.color} opacity=".85"><title>{p.label}</title></circle>)}
    </svg></div>
  );
}
