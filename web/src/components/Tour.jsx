import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Btn, Icon } from './ui.jsx';

/* Guided tour: coach marks that walk a first-time visitor through one operating day.
   Each step names a page and a [data-tour] target; a step with no target is a centred card. */
export const STEPS = [
  { page: 'today', title: 'Welcome to the Neer-Urja console',
    body: 'This is the software a programme office would run for one pilot feeder in Dudu block, Rajasthan. It plans farm pumping so the grid gets flexibility and the aquifer gets a cap. The tour takes about a minute.' },
  { page: 'today', sel: 'day', title: 'The day, in order',
    body: 'Every page belongs to a moment in the operating day. The marker is the real time in India, placed on a demo date. Click any step to jump to it.' },
  { page: 'today', sel: 'tasks', title: 'What needs doing',
    body: 'Tasks for the role you are viewing as. Each one says why it matters and opens the page where it gets done.' },
  { page: 'today', sel: 'numbers', title: 'Three results, two comparisons',
    body: "Each result is shown against the DISCOM's daytime blocks and against today's night supply, because they tell different stories. Hover a tag to see whether a number is real, derived or simulated." },
  { page: 'flex', sel: 'flex-table', title: 'Flexibility that can say no',
    body: 'The DISCOM asks members to move load. Neer-Urja offers only what water allowances, tanks, crops and wires allow, and gives the reason for every kW it refuses. Each event moves from received to settled.' },
  { page: 'schedule', sel: 'timetable', title: "Tomorrow's plan",
    body: 'Rows are villages, columns are hours. Blue blocks are member pumps running. Non-members keep the DISCOM blocks. Publishing queues the 7 pm Hindi calls.' },
  { page: 'ingest', sel: 'stream', title: 'Meter data, as it arrives',
    body: 'Readings stream in from pump loggers and PM-KUSUM monitoring. Each is checked before it can count toward a payment. You can also upload a CSV.' },
  { page: 'verification', sel: 'hostile', title: 'Testing our own method',
    body: 'Switch farmers to fixed irrigation turns to see where the weather baseline breaks, and what the payment rule then does.' },
  { page: 'settlements', sel: 'payers', title: 'Who pays what',
    body: 'The state pays per verified m³ of water saved. The DISCOM pays per verified kWh moved, with a floor of 30% of its gain. All money here is simulated.' },
  { page: 'today', sel: 'role', title: 'See it as someone else',
    body: "Switch to the DISCOM, the state groundwater department or a Jal Sathi. Pages and tasks change to match. The Guide button walks you through each person's screens in order, with what to do on each." },
];

export default function Tour({ open, onClose, page, go }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const s = STEPS[i];
  useEffect(() => { if (open) setI(0); }, [open]);
  useEffect(() => {
    if (!open) return;
    setRect(null);
    if (page !== s.page) { go(s.page); return; }
    if (!s.sel) return;
    let n = 0, t;
    const find = () => {
      const el = document.querySelector(`[data-tour="${s.sel}"]`);
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); t = setTimeout(() => setRect(el.getBoundingClientRect()), 380); }
      else if (n++ < 30) t = setTimeout(find, 100);
    };
    find();
    return () => clearTimeout(t);
  }, [open, i, page]);
  useLayoutEffect(() => {
    if (!open || !s.sel) return;
    const f = () => { const el = document.querySelector(`[data-tour="${s.sel}"]`); if (el) setRect(el.getBoundingClientRect()); };
    addEventListener('resize', f); addEventListener('scroll', f, true);
    return () => { removeEventListener('resize', f); removeEventListener('scroll', f, true); };
  }, [open, i]);
  useEffect(() => {
    if (!open) return;
    const k = e => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') nextStep(); if (e.key === 'ArrowLeft' && i) setI(i - 1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [open, i]);
  if (!open) return null;
  const last = i === STEPS.length - 1;
  const nextStep = () => last ? (onClose(), go('today')) : setI(i + 1);
  const pad = 8, vw = innerWidth, vh = innerHeight, W = Math.min(360, vw - 24);
  let pos = { left: (vw - W) / 2, top: vh * 0.28 };
  if (s.sel && rect) {
    const below = rect.bottom + pad + 14, fitsBelow = below + 220 < vh;
    const top = fitsBelow ? below : Math.max(12, rect.top - pad - 14 - 230);
    pos = { left: Math.min(Math.max(12, rect.left), vw - W - 12), top: Math.min(top, vh - 240) };
  }
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={s.title}>
      {s.sel && rect ? <div className="tour-spot" style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
        : <div className="tour-dim" />}
      {(!s.sel || rect) && <div className="tour-card" style={{ ...pos, width: W }}>
        <div className="tour-k">Step {i + 1} of {STEPS.length}</div>
        <h3>{s.title}</h3>
        <p>{s.body}</p>
        <div className="tour-dots" aria-hidden="true">{STEPS.map((_, k) => <i key={k} className={k === i ? 'on' : k < i ? 'done' : ''} />)}</div>
        <footer>
          <button className="link" onClick={onClose}>Skip tour</button>
          <span className="grow" />
          {i > 0 && <Btn kind="ghost" onClick={() => setI(i - 1)}>Back</Btn>}
          <Btn kind="primary" onClick={nextStep}>{last ? 'Finish' : i === 0 ? 'Start the tour' : 'Next'}{!last && <Icon name="chevron" />}</Btn>
        </footer>
      </div>}
    </div>
  );
}
