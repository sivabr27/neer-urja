import React, { useEffect, useMemo, useState, createContext, useContext } from 'react';
import { Icon, ToastProvider, useStored } from './components/ui.jsx';
import Today from './pages/Today.jsx';
import Tour from './components/Tour.jsx';
import { useClock, DEMO_DATE } from './lib/clock.js';
import Schedule from './pages/Schedule.jsx';
import Flex from './pages/Flex.jsx';
import Feeders from './pages/Feeders.jsx';
import Villages from './pages/Villages.jsx';
import Farmers from './pages/Farmers.jsx';
import Ingest from './pages/Ingest.jsx';
import Verification from './pages/Verification.jsx';
import Settlements from './pages/Settlements.jsx';
import FieldApps from './pages/FieldApps.jsx';
import HowItWorks from './pages/HowItWorks.jsx';

export const ROLES = {
  operator: { label: 'Programme operator', org: 'Neer-Urja operations', person: 'A. Sharma' },
  discom: { label: 'DISCOM · DF/DSM cell', org: 'JVVNL Jaipur', person: 'R. Meena' },
  state: { label: 'State groundwater dept.', org: 'GWD Rajasthan', person: 'P. Choudhary' },
  jalsathi: { label: 'Jal Sathi (field)', org: 'Bhojpura cluster', person: 'Sunita Bairwa' },
};

const ALL = ['operator', 'discom', 'state', 'jalsathi'];
const NAV = [
  { group: null, items: [
    ['today', 'Today', 'overview', ALL],
  ] },
  { group: 'Plan', items: [
    ['schedule', "Tomorrow's plan", 'schedule', ['operator', 'discom', 'state']],
    ['flex', 'Flex events', 'flex', ['operator', 'discom']],
  ] },
  { group: 'Measure & pay', items: [
    ['ingest', 'Meter data', 'ingest', ['operator', 'discom']],
    ['verification', 'Verification', 'verify', ['operator', 'discom', 'state']],
    ['settlements', 'Payments', 'pay', ['operator', 'discom', 'state']],
  ] },
  { group: 'Register', items: [
    ['villages', 'Villages & allowances', 'villages', ['operator', 'state', 'jalsathi']],
    ['farmers', 'Farmers', 'farmers', ['operator', 'state', 'jalsathi']],
    ['feeders', 'Feeders', 'feeders', ['operator', 'discom', 'state']],
  ] },
  { group: 'Field', items: [
    ['field', 'Field apps', 'phone', ['operator', 'jalsathi']],
  ] },
];

const PAGES = { today: Today, schedule: Schedule, flex: Flex, feeders: Feeders, villages: Villages, farmers: Farmers, ingest: Ingest, verification: Verification, settlements: Settlements, field: FieldApps, how: HowItWorks };

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

const parse = () => { const h = location.hash.replace(/^#\/?/, ''); const [page, q] = h.split('?'); return { page: PAGES[page] ? page : 'today', q: new URLSearchParams(q || '') }; };
export const go = (page, params) => { location.hash = '/' + page + (params ? '?' + new URLSearchParams(params) : ''); };

export default function App() {
  const [route, setRoute] = useState(parse);
  const [role, setRole] = useStored('role', 'operator');
  const [navOpen, setNavOpen] = useState(false);
  const [acks, setAcks] = useStored('acks', {});
  const [tourSeen, setTourSeen] = useStored('tourSeen', false);
  const [tour, setTour] = useState(() => !tourSeen && !navigator.webdriver && !/[?&](notour|at=)/.test(location.search));
  const clock = useClock();
  useEffect(() => { if (!acks['visit:' + route.page]) setAcks(a => ({ ...a, ['visit:' + route.page]: true })); }, [route.page]);
  const closeTour = () => { setTour(false); setTourSeen(true); };
  useEffect(() => { const f = () => { setRoute(parse()); setNavOpen(false); document.querySelector('.main')?.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const visible = useMemo(() => NAV.map(g => ({ ...g, items: g.items.filter(i => i[3].includes(role)) })).filter(g => g.items.length), [role]);
  useEffect(() => { // keep the user on a page their role can see
    const ok = route.page === 'how' || visible.some(g => g.items.some(i => i[0] === route.page));
    if (!ok) go(visible[0].items[0][0]);
  }, [role, route.page]);
  const Page = PAGES[route.page];
  const badges = role === 'operator' ? { ingest: acks.upload ? 0 : 1 } : {};
  const R0 = ROLES[role];
  return (
    <AppCtx.Provider value={{ role, setRole, route, acks, setAcks }}>
      <ToastProvider>
        <div className={'shell' + (navOpen ? ' nav-open' : '')}>
          <nav className="side" aria-label="Main">
            <a className="brand" href="#/today"><span className="brand-mark"><Icon name="drop" size={18} /></span><span><b>Neer-Urja</b><small>Dudu block · Rajasthan</small></span></a>
            <div className="side-scroll">
              {visible.map(g => <div key={g.group || 'top'} className="side-g">{g.group && <h6>{g.group}</h6>}
                {g.items.map(([id, label, icon]) => <a key={id} href={'#/' + id} className={'side-a' + (route.page === id ? ' on' : '')} aria-current={route.page === id ? 'page' : undefined}>
                  <Icon name={icon} /><span>{label}</span>{badges[id] ? <b className="badge">{badges[id]}</b> : null}</a>)}</div>)}
            </div>
            <a href="#/how" className={'side-a side-help' + (route.page === 'how' ? ' on' : '')}><Icon name="help" /><span>How it works</span></a>
            <div className="side-foot">Real data: CGWB block account, NASA POWER weather, RERC rules. Simulated: the feeder, farmers, meter logs and payments.</div>
          </nav>
          <div className="main">
            <header className="top">
              <button className="icon-btn menu" onClick={() => setNavOpen(!navOpen)} aria-label="Menu"><Icon name="menu" /></button>
              <div className="top-ctx"><span className="ctx-k">Feeder</span><b>DU-07 Bhojpura</b><span className="ctx-sep" /><span className="ctx-k">Rabi</span><b>week 9</b></div>
              <span className="grow" />
              <a className={'clock' + (clock.live ? '' : ' demo')} href="#/today" title={clock.live ? 'Live India time on the demo date' : 'Demo time. Open Today to go back to live time.'}><i />{DEMO_DATE.slice(4)} · <b>{clock.label}</b>{clock.phase ? <span> · {clock.phase.short}</span> : null}</a>
              <button className="btn btn-ghost tour-btn" onClick={() => setTour(true)}><Icon name="compass" />Tour</button>
              <label className="role" data-tour="role"><span className="sr">View as</span>
                <select value={role} onChange={e => setRole(e.target.value)} aria-label="Switch role">{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
              <span className="avatar" title={R0.person + ' · ' + R0.org}>{R0.person.split(' ').map(s => s[0]).join('')}</span>
            </header>
            <main className="content" id="content"><Page key={route.page} q={route.q} /></main>
          </div>
          <div className="nav-scrim" onClick={() => setNavOpen(false)} />
          <Tour open={tour} onClose={closeTour} page={route.page} go={go} />
        </div>
      </ToastProvider>
    </AppCtx.Provider>
  );
}
