/* The operating day. The console runs on the real Indian clock (IST) placed on a demo date in the rabi season,
   so "now" moves as it would in a pilot office. A user can also jump to any step of the day to see it. */
import { useEffect, useState } from 'react';

export const DEMO_DATE = 'Tue 21 Jan 2025';
export const TOMORROW = 'Wed 22 Jan';

export const DAY = [
  { id: 'meter', at: 6, end: 7, time: '06:00', title: 'Meter readings arrive', short: 'Readings in',
    what: "Loggers and PM-KUSUM feeds send yesterday's pump data. Every row is checked; bad rows are rejected with a reason.", page: 'ingest', icon: 'ingest' },
  { id: 'peak', at: 7, end: 10, time: '07–10', title: 'Morning peak', short: 'Peak: members off',
    what: "Member pumps stay off, as yesterday's plan said. The DISCOM sees the cut on its feeder meter.", page: 'flex', icon: 'flex' },
  { id: 'solar', at: 10, end: 15, time: '10–15', title: 'Spare-solar pumping', short: 'Solar pumping',
    what: "Members pump in the sunny hours, inside their village's weekly water allowance.", page: 'schedule', icon: 'schedule' },
  { id: 'request', at: 15, end: 18, time: '15–18', title: "DISCOM asks for tomorrow", short: 'DISCOM requests',
    what: 'The DF/DSM cell asks members to move load. Neer-Urja offers what water, tanks, crops and wires allow, and says why it refuses the rest.', page: 'flex', icon: 'flex' },
  { id: 'publish', at: 18, end: 19, time: '18:30', title: "Publish tomorrow's plan", short: 'Publish plan',
    what: 'The operator checks the timetable and publishes it. The DISCOM gets the final offer.', page: 'schedule', icon: 'send' },
  { id: 'calls', at: 19, end: 21, time: '19:00', title: 'Hindi calls to members', short: 'Calls',
    what: 'One call per member: press 1 to accept, 2 to override (power is never cut), 9 to talk to the Jal Sathi.', page: 'field', icon: 'phone' },
];

const istNow = () => { const d = new Date(Date.now() + 5.5 * 3600e3); return d.getUTCHours() + d.getUTCMinutes() / 60; };

// ?at=16.5 opens the console at 16:30 on the demo day (for demos and screenshots); otherwise the live IST clock.
const atQ = typeof location !== 'undefined' ? parseFloat(new URLSearchParams(location.search).get('at') ?? (location.hash.match(/[?;&]at=([\d.]+)/) || [])[1]) : NaN;
let override = atQ >= 0 && atQ < 24 ? atQ : null; const subs = new Set();
export const nowH = () => override != null ? override : istNow();
export const setDemoTime = h => { override = h; subs.forEach(f => f()); };

export function useClock() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(x => x + 1); subs.add(f); const t = setInterval(f, 15000); return () => { subs.delete(f); clearInterval(t); }; }, []);
  const h = override != null ? override : istNow();
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  const idx = DAY.findIndex(s => h >= s.at && h < s.end);
  const next = DAY.find(s => s.at > h) || DAY[0];
  return { h, label: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, live: override == null, phase: idx >= 0 ? DAY[idx] : null, next, state: s => h >= s.end ? 'done' : h >= s.at ? 'now' : 'next' };
}
