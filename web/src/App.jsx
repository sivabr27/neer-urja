import React, { useEffect, useMemo, useState, createContext, useContext } from 'react';
import { Icon, ToastProvider, useStored } from './components/ui.jsx';
import Overview from './pages/Overview.jsx';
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

const NAV = [
  { group: 'Operate', items: [
    ['overview', 'Overview', 'overview', ['operator', 'discom', 'state']],
    ['schedule', "Tomorrow's schedule", 'schedule', ['operator', 'discom']],
    ['flex', 'Flex requests', 'flex', ['operator', 'discom']],
    ['feeders', 'Feeders', 'feeders', ['operator', 'discom', 'state']],
    ['villages', 'Villages & allowances', 'villages', ['operator', 'state', 'jalsathi']],
    ['farmers', 'Farmers', 'farmers', ['operator', 'state', 'jalsathi']],
  ] },
  { group: 'Measure & pay', items: [
    ['ingest', 'Data ingest', 'ingest', ['operator']],
    ['verification', 'Verification', 'verify', ['operator', 'discom', 'state']],
    ['settlements', 'Settlements & DBT', 'pay', ['operator', 'state']],
  ] },
  { group: 'Field', items: [
    ['field', 'Field apps', 'phone', ['operator', 'jalsathi']],
  ] },
];

const PAGES = { overview: Overview, schedule: Schedule, flex: Flex, feeders: Feeders, villages: Villages, farmers: Farmers, ingest: Ingest, verification: Verification, settlements: Settlements, field: FieldApps, how: HowItWorks };

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

const parse = () => { const h = location.hash.replace(/^#\/?/, ''); const [page, q] = h.split('?'); return { page: PAGES[page] ? page : 'overview', q: new URLSearchParams(q || '') }; };
export const go = (page, params) => { location.hash = '/' + page + (params ? '?' + new URLSearchParams(params) : ''); };

export default function App() {
  const [route, setRoute] = useState(parse);
  const [role, setRole] = useStored('role', 'operator');
  const [navOpen, setNavOpen] = useState(false);
  const [acks, setAcks] = useStored('acks', {});
  useEffect(() => { const f = () => { setRoute(parse()); setNavOpen(false); document.querySelector('.main')?.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const visible = useMemo(() => NAV.map(g => ({ ...g, items: g.items.filter(i => i[3].includes(role)) })).filter(g => g.items.length), [role]);
  useEffect(() => { // keep the user on a page their role can see
    const ok = route.page === 'how' || visible.some(g => g.items.some(i => i[0] === route.page));
    if (!ok) go(visible[0].items[0][0]);
  }, [role, route.page]);
  const Page = PAGES[route.page];
  const badges = { flex: acks.fr118 ? 0 : 1, ingest: acks.upload ? 0 : 1 };
  const R0 = ROLES[role];
  return (
    <AppCtx.Provider value={{ role, setRole, route, acks, setAcks }}>
      <ToastProvider>
        <div className={'shell' + (navOpen ? ' nav-open' : '')}>
          <nav className="side" aria-label="Main">
            <a className="brand" href="#/overview"><span className="brand-mark"><Icon name="drop" size={18} /></span><span><b>Neer-Urja</b><small>Dudu block · Rajasthan</small></span></a>
            <div className="side-scroll">
              {visible.map(g => <div key={g.group} className="side-g"><h6>{g.group}</h6>
                {g.items.map(([id, label, icon]) => <a key={id} href={'#/' + id} className={'side-a' + (route.page === id ? ' on' : '')} aria-current={route.page === id ? 'page' : undefined}>
                  <Icon name={icon} /><span>{label}</span>{badges[id] ? <b className="badge">{badges[id]}</b> : null}</a>)}</div>)}
            </div>
            <a href="#/how" className={'side-a side-help' + (route.page === 'how' ? ' on' : '')}><Icon name="help" /><span>How it works</span></a>
            <div className="side-foot">Prototype on real CGWB + NASA POWER data. Feeders, farmers and payments are simulated.</div>
          </nav>
          <div className="main">
            <header className="top">
              <button className="icon-btn menu" onClick={() => setNavOpen(!navOpen)} aria-label="Menu"><Icon name="menu" /></button>
              <div className="top-ctx"><span className="ctx-k">Feeder</span><b>DU-07 Bhojpura</b><span className="ctx-sep" /><span className="ctx-k">Season</span><b>Rabi 2024-25 · week 9</b></div>
              <span className="grow" />
              <span className="sync"><i />Data synced 06:12 IST</span>
              <label className="role"><span className="sr">View as</span>
                <select value={role} onChange={e => setRole(e.target.value)} aria-label="Switch role">{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
              <span className="avatar" title={R0.person + ' · ' + R0.org}>{R0.person.split(' ').map(s => s[0]).join('')}</span>
            </header>
            <main className="content" id="content"><Page key={route.page} q={route.q} /></main>
          </div>
          <div className="nav-scrim" onClick={() => setNavOpen(false)} />
        </div>
      </ToastProvider>
    </AppCtx.Provider>
  );
}
