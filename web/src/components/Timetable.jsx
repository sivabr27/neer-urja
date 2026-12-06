import React, { useMemo, useState } from 'react';
import { run, villages, farmers, num } from '../lib/model.js';
import { HOURS, isPeak, isSolar } from './charts.jsx';
import { useApp } from '../App.jsx';
import { Icon } from './ui.jsx';

/* The signature: tomorrow's pumping set as a railway timetable. Rows = villages (expandable to pumps), columns = hours. */
export function buildTimetable(season = 'rabi', day = 1) {
  const r = run(), s = r.seasons[season], vs = villages(), fs = farmers(), runs = s._neer.run, stag = s._stagSim.run;
  const at = (arr, i, h) => (arr[i] && arr[i][day * 24 + h]) || 0;
  const prev = (arr, i, h) => (arr[i] && arr[i][(day - 1) * 24 + h]) || 0;
  const rows = vs.filter(v => v.status === 'active').map(v => {
    const mem = v.pumps.filter(i => fs[i].member);
    const share = h => mem.length ? mem.reduce((a, i) => a + at(runs, i, h), 0) / mem.length : 0;
    const hours = HOURS.map(share);
    const before = HOURS.map(h => mem.length ? mem.reduce((a, i) => a + prev(runs, i, h), 0) / mem.length : 0);
    const delta = hours.reduce((a, x, h) => a + Math.abs(x - before[h]), 0);
    const pumps = mem.map(i => ({ ref: fs[i].ref, name: fs[i].name, kw: fs[i].kw, hours: HOURS.map(h => at(runs, i, h)) }));
    const weekM3 = mem.reduce((a, i) => a + (r.alloc.capW[0][i] || 0), 0);
    return { id: v.id, name: v.name, members: mem.length, hours, delta, pumps, used: v.budgetUse[0], left: Math.max(0, weekM3 * (1 - v.budgetUse[0] / 100)) };
  });
  // Light only the rows whose plan moved most since today (at most two), so the signal means something.
  const top = rows.map(r => r.delta).sort((a, b) => b - a)[1] || 0;
  rows.forEach(r => { r.changed = r.delta >= Math.max(1, top); });
  const non = fs.filter(f => !f.member).map(f => f.i);
  const nonHours = HOURS.map(h => non.reduce((a, i) => a + at(stag, i, h), 0) / Math.max(1, non.length));
  return { rows, nonHours, nonCount: non.length };
}

const cellClass = h => 'tt-c' + (isPeak(h) ? ' pk' : isSolar(h) ? ' so' : '');
const Run = ({ v, kind = 'm' }) => v > 0.04 ? <i className={'run run-' + kind} style={{ opacity: 0.35 + 0.65 * Math.min(1, v) }} /> : null;

export default function Timetable({ compact, season = 'rabi', day = 1 }) {
  const { acks, setAcks } = useApp();
  const tt = useMemo(() => buildTimetable(season, day), [season, day]);
  const [open, setOpen] = useState({});
  const hdr = (
    <div className="tt-row tt-head" role="row">
      <span className="tt-n" role="columnheader">{compact ? 'Village' : 'Village · members'}</span>
      {HOURS.map(h => <span key={h} className={cellClass(h)} role="columnheader">{String(h).padStart(2, '0')}</span>)}
      <span className="tt-r" role="columnheader">{compact ? 'Water left' : 'Water left this week'}</span>
    </div>
  );
  return (
    <div className={'tt' + (compact ? ' compact' : '')} role="table" aria-label="Tomorrow's pumping timetable">
      <div className="tt-band" role="presentation"><span className="tt-n" />{HOURS.map(h => <span key={h} className={cellClass(h)}>{h === 7 ? 'PEAK' : h === 10 ? 'SPARE SOLAR' : ''}</span>)}<span className="tt-r" /></div>
      {hdr}
      {tt.rows.map(r => {
        const lit = r.changed && !acks['tt' + r.id];
        return (
          <React.Fragment key={r.id}>
            <div className={'tt-row' + (lit ? ' changed' : '')} role="row">
              <span className="tt-n" role="rowheader">
                {!compact && <button className="tt-x" onClick={() => setOpen({ ...open, [r.id]: !open[r.id] })} aria-expanded={!!open[r.id]} aria-label={'Show pumps in ' + r.name}><Icon name="chevron" className={open[r.id] ? 'rot' : ''} /></button>}
                <b>{r.name}</b>{!compact && <small>{r.members}</small>}
                {lit && <button className="tt-ack sq" onClick={() => setAcks({ ...acks, ['tt' + r.id]: true })} title="Changed since today's plan. Click to acknowledge." aria-label={'Acknowledge change in ' + r.name}><Icon name="check" size={11} /></button>}
              </span>
              {r.hours.map((v, h) => <span key={h} className={cellClass(h)} role="cell" title={`${r.name} ${String(h).padStart(2, '0')}:00 · ${Math.round(v * 100)}% of member pumps running`}><Run v={v} /></span>)}
              <span className="tt-r" role="cell">{num(r.left)} m³</span>
            </div>
            {open[r.id] && r.pumps.map(p => (
              <div key={p.ref} className="tt-row tt-sub" role="row">
                <span className="tt-n" role="rowheader"><span className="mono">{p.ref.slice(-4)}</span> {p.name}</span>
                {p.hours.map((v, h) => <span key={h} className={cellClass(h)} role="cell"><Run v={v} /></span>)}
                <span className="tt-r" role="cell">{p.kw} kW</span>
              </div>))}
          </React.Fragment>
        );
      })}
      <div className="tt-row tt-non" role="row">
        <span className="tt-n" role="rowheader"><b>Non-members</b><small>{tt.nonCount}</small></span>
        {tt.nonHours.map((v, h) => <span key={h} className={cellClass(h)} role="cell" title="DISCOM daytime block, unchanged"><Run v={v} kind="o" /></span>)}
        <span className="tt-r" role="cell">DISCOM blocks</span>
      </div>
    </div>
  );
}
