import React, { useMemo, useState } from 'react';
import { IL, R, S, inr, num, lakh, FLEX_SEED } from '../lib/model.js';
import { Card, PageHead, Btn, Icon, Pill, Prov, Meter, useStored } from '../components/ui.jsx';
import { HourChart, Legend } from '../components/charts.jsx';
import { buildTimetable } from '../components/Timetable.jsx';
import { DAY, DEMO_DATE, useClock, setDemoTime } from '../lib/clock.js';
import { useApp, go, ROLES } from '../App.jsx';

const C = { today: '#9aa3b5', blocks: '#5b6478', neer: '#0b6e8a' };

/* The operating day as one track, 06:00 to 21:00. Each step opens the page where that work happens. */
function DayTrack({ clock }) {
  const [pick, setPick] = useState(null);
  const sel = pick || clock.phase || clock.next;
  const night = clock.h < 6 || clock.h >= 21;
  return (
    <section className="day card" data-tour="day" aria-label="Operating day">
      <header className="day-h">
        <div><h2>Operating day · {DEMO_DATE}</h2><p>Each step is one piece of work, in the order it happens. Click a step to see it, or jump the clock there.</p></div>
        <div className="day-now"><Icon name="clock" /><b>{clock.label} IST</b><span>{night ? 'Night: nothing scheduled' : clock.phase ? clock.phase.title : 'Between steps'}</span>
          {!clock.live && <button className="link" onClick={() => setDemoTime(null)}>Back to live time</button>}</div>
      </header>
      <div className="day-track" style={{ gridTemplateColumns: DAY.map(s => `minmax(112px, ${s.end - s.at}fr)`).join(' ') }}>
        {DAY.map(s => { const st = clock.state(s); return (
          <button key={s.id} className={'day-step ' + st + (sel.id === s.id ? ' picked' : '')} onClick={() => setPick(s)} aria-pressed={sel.id === s.id}>
            <span className="ds-t">{s.time}</span><b>{s.short}</b><span className="ds-s">{st === 'done' ? 'Done' : st === 'now' ? 'Now' : 'Next'}</span>
            {st === 'now' && <i className="day-mark" style={{ left: `${(clock.h - s.at) / (s.end - s.at) * 100}%` }} aria-hidden="true" />}
          </button>); })}
      </div>
      <div className="day-detail">
        <span className="dd-i"><Icon name={sel.icon} size={18} /></span>
        <div><b>{sel.time} · {sel.title}</b><p>{sel.what}</p></div>
        <div className="dd-a">
          <Btn kind="ghost" onClick={() => { setDemoTime(sel.at + 0.25); setPick(null); }}>Jump clock to {sel.time.slice(0, 2)}:15</Btn>
          <Btn kind="primary" onClick={() => go(sel.page)}>Open<Icon name="arrow" /></Btn>
        </div>
      </div>
    </section>
  );
}

function useTasks(role) {
  const { acks } = useApp();
  const [flex] = useStored('flex', FLEX_SEED);
  const [pub] = useStored('published', null);
  const [signed] = useStored('signed', { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 });
  const st = R.mv.settlement.main, fr = flex.find(x => x.id === 'FR-118'), offered = Math.round((IL.refusal.reliefRabi.find(x => x.requestMW >= 0.2) || {}).offeredMW * 1000) || 54;
  const v = p => !!acks['visit:' + p];
  const T = {
    operator: [
      { id: 'upload', when: '06:00', title: '3 logger rows were rejected this morning', why: 'Rejected rows cannot count toward any payment until they are fixed or re-sent.', page: 'ingest', act: 'Fix rows', done: !!acks.upload },
      { id: 'fr118', when: '15–18', title: 'Answer FR-118: 200 kW, tomorrow 07–10', why: `Members can give about ${offered} kW. The rest would break water allowances or crop needs, and the offer says so.`, page: 'flex', act: 'Review', done: fr && fr.status !== 'received' },
      { id: 'publish', when: '18:30', title: "Publish tomorrow's plan", why: `Sends the final offer to the DISCOM and queues ${IL.feeder.members} Hindi calls for 19:00.`, page: 'schedule', act: 'Open plan', done: !!pub },
      { id: 'wk9', when: 'Weekly', title: 'Sign the week 9 advance', why: `About ${inr(st.advances / 15)} to ${st.members} farmers: 80% of the estimated saving, trued up at season end.`, page: 'settlements', act: 'Open run', done: !!signed[9] },
    ],
    discom: [
      { id: 'd117', when: '07–10', title: 'FR-117 was delivered this morning', why: 'Check the cut on the feeder meter. It settles only on verified kWh.', page: 'flex', act: 'Check', done: v('flex') },
      { id: 'dreq', when: '15–18', title: "Send tomorrow's flexibility request", why: 'Requests close at 18:00. The reply comes from the same engine, with a reason for anything refused.', page: 'flex', act: 'New request', done: !!acks.discomReq },
      { id: 'dmv', when: 'Weekly', title: 'Review measurement accuracy', why: 'Your 30% share of the gain is paid on the same verified numbers.', page: 'verification', act: 'Open', done: v('verification') },
    ],
    state: [
      { id: 'shost', when: 'Before paying', title: 'Check where the baseline breaks', why: 'Farmers who irrigate in fixed turns are settled on season totals, not weekly weather.', page: 'verification', act: 'Open', done: !!acks.hostile },
      { id: 'swk9', when: 'Weekly', title: 'Co-sign the week 9 advance', why: `${st.members} farmers, paid by DBT through PFMS.`, page: 'settlements', act: 'Open run', done: !!signed[9] },
      { id: 'svill', when: 'Weekly', title: "Review next week's village allowances", why: 'Each allowance comes from the village\'s own recharge and tightens each year.', page: 'villages', act: 'Open', done: v('villages') },
    ],
    jalsathi: [
      { id: 'jflow', when: '10:00', title: 'Flow test at pump NU-DUDU-0144', why: 'One test turns this pump\'s kWh into m³. Without it the pump cannot be paid.', page: 'field', act: 'Open app', done: v('field') },
      { id: 'jfarm', when: '14:00', title: 'Visit two farmers who overrode twice', why: 'Overrides are allowed, but they forfeit that week\'s water payment. Ask why.', page: 'farmers', act: 'Find them', done: v('farmers') },
      { id: 'jvill', when: '16:00', title: "Check Bhojpura's water left this week", why: 'If a village is close to its allowance, tell members before the 19:00 call.', page: 'villages', act: 'Open', done: v('villages') },
    ],
  };
  return T[role] || T.operator;
}

export default function Today() {
  const { role } = useApp();
  const clock = useClock();
  const tasks = useTasks(role);
  const left = tasks.filter(t => !t.done).length;
  const P = IL.profiles.rabi, g = IL.grid, m = IL.money, w = IL.water;
  const h = Math.min(23, Math.floor(clock.h));
  const tt = useMemo(() => buildTimetable('rabi', 1), []);
  const memNow = Math.round(tt.rows.reduce((a, r) => a + r.hours[h] * r.members, 0)), mem = tt.rows.reduce((a, r) => a + r.members, 0);
  const nonNow = Math.round(tt.nonHours[h] * tt.nonCount);
  const kwNow = Math.round(P.neer[h]);
  const hi = clock.h;
  const greet = hi < 12 ? 'Good morning' : hi < 17 ? 'Good afternoon' : 'Good evening';
  return (
    <>
      <PageHead title={`${greet}, ${ROLES[role].person.split(' ').slice(-1)[0]}`} sub={`Feeder DU-07 Bhojpura, Dudu block · ${left ? `${left} of ${tasks.length} tasks open today` : 'All of today\'s tasks are done'}`}
        src="The day, tasks and feeder load are simulated around real Dudu weather and the real CGWB block account." />

      <DayTrack clock={clock} />

      <div className="grid-main">
        <Card title="Your tasks" sub={`For the ${ROLES[role].label.toLowerCase()}. Each opens the page where it gets done.`} pad={false} className="tasks-card">
          <ul className="tasks" data-tour="tasks">{tasks.map(t => <li key={t.id} className={t.done ? 'done' : ''}>
            <span className="tk-c" aria-hidden="true">{t.done ? <Icon name="check" size={13} /> : null}</span>
            <div><span className="tk-w">{t.when}</span><b>{t.title}</b><p>{t.done ? 'Done.' : t.why}</p></div>
            {!t.done && <Btn kind="ghost" onClick={() => go(t.page)}>{t.act}<Icon name="arrow" /></Btn>}
          </li>)}</ul>
        </Card>
        <Card title="On the feeder now" sub={`Average January day at ${clock.label}`} action={<Prov k="sim" note="Simulated feeder load from the engine, average rabi day, read at the current hour." />}>
          <div className="now-big"><b>{num(kwNow)}</b><span>kW of {Math.round(g.feederLimitMW * 1000)} kW limit</span></div>
          <Meter value={kwNow} max={g.feederLimitMW * 1000} tone={kwNow / (g.feederLimitMW * 1000) > 0.9 ? 'warn' : null} />
          <dl className="dl tight now-dl">
            <dt>Member pumps running</dt><dd>{memNow} of {mem}</dd>
            <dt>Non-members on DISCOM block</dt><dd>{nonNow} of {tt.nonCount}</dd>
            {kwNow === 0 && <><dt>Why zero</dt><dd>No pumping is planned on a January evening; pumps run in daylight.</dd></>}
            <dt>Next step</dt><dd>{clock.next.time} · {clock.next.title}</dd>
          </dl>
        </Card>
      </div>

      <Card title="Feeder load across the day" sub="With Neer-Urja, against the two ways the feeder could run without it" action={<a className="link" href="#/schedule">Tomorrow's plan <Icon name="chevron" /></a>} pad={false}>
        <HourChart armature="compact" now={clock.h} series={[{ name: "Today's night supply", color: C.today, values: P.today }, { name: 'DISCOM daytime blocks', color: C.blocks, dash: true, values: P.stagger }, { name: 'With Neer-Urja', color: C.neer, width: 3, values: P.neer }]}
          hline={g.feederLimitMW * 1000} hlineLabel={`feeder limit ${Math.round(g.feederLimitMW * 1000)} kW`} height={160} />
        <div className="card-b"><Legend items={[[C.today, "Today's night supply"], [C.blocks, 'DISCOM daytime blocks', 'dash'], [C.neer, 'With Neer-Urja'], [null, 'Winter peak 07–10', 'sw-peak'], [null, 'Spare solar 10–15', 'sw-solar']]} /></div>
      </Card>

      <h2 className="sec-h">This season's results</h2>
      <p className="sec-p">Two comparisons, because they say different things. Against the DISCOM's planned daytime blocks, Neer-Urja saves a lot. Against today's night supply, it saves less, since daytime power itself raises pumping.</p>
      <div className="results" data-tour="numbers">
        <div className="res">
          <span className="res-k">Groundwater kept a year</span>
          <div className="res-row"><b>{lakh(w.netVsTier0)} m³</b><span>vs DISCOM blocks</span></div>
          <div className="res-row sub"><b>{lakh(w.netVsToday)} m³</b><span>vs today's night supply</span></div>
          <p><Prov k="sim" /> Median of 30 feeders: {lakh(S.netVsTier0[1])} / {lakh(S.netVsToday[1])} m³.</p>
        </div>
        <div className="res">
          <span className="res-k">Morning peak, 07–10</span>
          <div className="res-row"><b>{Math.round(g.peakNeer * 1000)} kW</b><span>with Neer-Urja</span></div>
          <div className="res-row sub"><b className="t-ok">−{Math.round((g.peakTier0 - g.peakNeer) * 1000)} kW</b><span>vs blocks ({Math.round(g.peakTier0 * 1000)} kW)</span></div>
          <div className="res-row sub"><b className="t-warn">+{Math.round((g.peakNeer - g.peakToday) * 1000)} kW</b><span>vs night supply ({Math.round(g.peakToday * 1000)} kW)</span></div>
          <p><Prov k="sim" /> Firm offer to the DISCOM: {Math.round(g.firmMW * 1000)} kW.</p>
        </div>
        <div className="res">
          <span className="res-k">State cost per m³ kept</span>
          <div className="res-row"><b>₹{m.publicPerM3.toFixed(2)}</b><span>vs DISCOM blocks</span></div>
          <div className="res-row sub"><b>₹{R.context.publicPerM3VsToday.toFixed(2)}</b><span>vs today's night supply</span></div>
          <p><Prov k="derived" note="All state spending (water payments, programme, levelling and top-ups) minus the DISCOM's 30% share, divided by water kept." /> DISCOM pays {inr(m.discomPays)} a year on this feeder.</p>
        </div>
      </div>
    </>
  );
}
