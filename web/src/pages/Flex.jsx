import React, { useMemo, useState } from 'react';
import { N, IL, run, inr, num, BIND, FEEDER_ID, FLEX_SEED } from '../lib/model.js';
import { Card, PageHead, Btn, Drawer, Field, Segmented, DataTable, Pill, useToast, useStored, Prov, Dl, Icon, Stages, STAGES } from '../components/ui.jsx';
import { HOURS, isPeak, isSolar } from '../components/charts.jsx';
import { useApp } from '../App.jsx';

const evalReq = o => { const ev = N.eventEnvelope(run(), { direction: o.direction, season: o.season, start: o.start, hours: o.hours, requestMW: o.kw / 1000 }); return ev; };
const label = o => `${o.direction === 'relief' ? 'Cut load' : 'Add load'} ${String(o.start).padStart(2, '0')}:00–${String(o.start + o.hours).padStart(2, '0')}:00`;

function Window({ start, hours }) {
  return <div className="win" aria-label={`Window ${start}:00 to ${start + hours}:00`}>{HOURS.map(h => <i key={h} className={(h >= start && h < start + hours ? 'on ' : '') + (isPeak(h) ? 'pk' : isSolar(h) ? 'so' : '')} />)}</div>;
}

function Result({ o, ev }) {
  const k = v => Math.round(v * 1000);
  const ok = ev.refusedMW < 1e-6;
  return (<>
    <div className="figs">
      <div><b>{o.kw}</b><span>kW requested</span></div>
      <div><b>{k(ev.offeredMW)}</b><span>kW members could provide</span></div>
      <div className="hi"><b>{k(ev.deliveredMW)}</b><span>kW expected delivered</span></div>
      <div className={ok ? '' : 'warn'}><b>{k(ev.refusedMW)}</b><span>kW refused</span></div>
    </div>
    <div className={'reason ' + (ok ? 'ok' : 'no')}>
      {ok ? <><Icon name="check" /><span>Fully accepted. Delivery is checked on the feeder meter after the event. No per-kWh fee in this design: the DISCOM pays 30% of its verified yearly gain into the programme instead.</span></>
        : <><Icon name="alert" /><span><b>Why {k(ev.refusedMW)} kW is refused:</b> {BIND[ev.binding] || ev.binding}</span></>}
    </div>
  </>);
}

const STEP_TXT = {
  received: 'The DISCOM sent the request. Neer-Urja has computed what members can give; nobody has answered yet.',
  offered: 'Neer-Urja sent its offer, with the reason for any kW refused. It becomes firm when tomorrow\'s plan is published.',
  scheduled: 'Tomorrow\'s plan is published and member calls are queued. Pumps follow the plan in the window.',
  delivered: 'The window has passed. The cut is being checked on the feeder meter against the baseline.',
  settled: 'Delivery verified. It counts toward the DISCOM\'s RERC DF/DSM target and its 30% programme share.',
};

export default function Flex({ q }) {
  const { role, acks, setAcks } = useApp();
  const toast = useToast();
  const [list, setList] = useStored('flex', FLEX_SEED);
  const [sel, setSel] = useState(q && q.get('ev') || null);
  // ?fr118=<stage> sets the open event's stage, for screenshots of a later moment in the day.
  React.useEffect(() => { const st = q && q.get('fr118'); if (st && STEP_TXT[st]) setList(l => l.map(x => x.id === 'FR-118' ? { ...x, status: st } : x)); }, []);
  const [draft, setDraft] = useState(null);
  const [tab, setTab] = useState('offer');
  const rows = useMemo(() => list.map(o => ({ ...o, ev: evalReq(o) })), [list]);
  const cur = sel && rows.find(r => r.id === sel);
  const dev = draft && evalReq(draft);
  const canAnswer = role === 'operator';
  const respond = (id, status) => { setList(list.map(x => x.id === id ? { ...x, status } : x)); toast(status === 'offered' ? `${id}: offer sent to the DISCOM. It becomes firm when tomorrow's plan is published.` : `${id}: declined with reason.`); setSel(null); };
  const submit = () => { const id = 'FR-' + (119 + list.length - 4); setList([{ ...draft, id, from: role === 'discom' ? 'JVVNL DF/DSM cell' : 'Operator test', status: 'received', at: 'Just now', day: 'Tomorrow' }, ...list]); if (role === 'discom') setAcks({ ...acks, discomReq: true }); setDraft(null); setSel(id); toast(`${id} received. The offer was computed by the day-ahead engine.`); };
  const json = o => JSON.stringify({ request: { programme: 'neer-urja', feeder: FEEDER_ID, signal: o.direction === 'relief' ? 'LOAD_DISPATCH_DOWN' : 'LOAD_DISPATCH_UP', interval: { day: o.day, start: `${String(o.start).padStart(2, '0')}:00`, hours: o.hours }, requestKW: o.kw },
    response: { membersCouldProvideKW: Math.round(o.ev.offeredMW * 1000), acceptedKW: Math.round(o.ev.acceptedMW * 1000), expectedDeliveredKW: Math.round(o.ev.deliveredMW * 1000), refusedKW: Math.round(o.ev.refusedMW * 1000), bindingConstraint: o.ev.binding, settlement: 'verified kWh only' } }, null, 2);
  const open = rows.filter(r => r.status === 'received').length;
  const cols = [
    { key: 'id', label: 'Event', render: r => <span className="mono strong">{r.id}</span> },
    { key: 'win', label: 'Ask', nosort: true, render: r => <div className="cell-win"><span>{label(r)} · {r.day}</span><Window start={r.start} hours={r.hours} /></div> },
    { key: 'kw', label: 'Asked', num: true, render: r => r.kw + ' kW' },
    { key: 'off', label: 'Offered', num: true, sort: r => r.ev.acceptedMW, render: r => Math.round(r.ev.acceptedMW * 1000) + ' kW' },
    { key: 'ref', label: 'Refused', num: true, sort: r => r.ev.refusedMW, render: r => r.ev.refusedMW > 1e-6 ? <span className="t-warn">{Math.round(r.ev.refusedMW * 1000)} kW</span> : '—' },
    { key: 'status', label: 'Stage', sort: r => STAGES.findIndex(s => s[0] === r.status), render: r => <Stages value={r.status} compact /> },
  ];
  return (
    <>
      <PageHead title="Flex events" sub="Flexibility that can say no for a water reason. The DISCOM asks members to move load; Neer-Urja offers only what water allowances, tanks, crops and wires allow, and explains every kW it refuses."
        src="Requests and members are simulated. Offers come live from the same day-ahead engine a pilot would run.">
        {role === 'discom' || role === 'operator' ? <Btn kind="primary" icon="plus" onClick={() => setDraft({ direction: 'relief', season: 'rabi', start: 7, hours: 3, kw: 100 })}>{role === 'discom' ? 'Send a request' : 'Test a request'}</Btn> : null}
      </PageHead>
      <div className="flow" aria-label="How an event moves">{STAGES.map(([id, l], k) => <div key={id} className="flow-s"><b><span>{k + 1}</span>{l}</b><p>{STEP_TXT[id]}</p></div>)}</div>
      <div className="kpis k4">
        <div className="kpi"><div className="kpi-label">Waiting for an answer</div><div className="kpi-value">{open}</div><div className="kpi-sub"><span>answer before 18:00</span></div></div>
        <div className="kpi"><div className="kpi-label">Firm peak offer</div><div className="kpi-value">{Math.round(IL.grid.firmMW * 1000)}<small> kW</small></div><div className="kpi-sub"><Prov k="sim" note="Simulated: after offline controllers and members who do not respond." /><span>what members can reliably give</span></div></div>
        <div className="kpi"><div className="kpi-label">DISCOM gain, net</div><div className="kpi-value">{inr(IL.money.discomNet)}<small>/yr</small></div><div className="kpi-sub"><Prov k="derived" note="Avoided peak power purchase plus avoided RERC DF/DSM penalty, after paying 30% of the gross gain into the programme." /><span>after its 30% share ({inr(IL.money.discomPays)})</span></div></div>
        <div className="kpi"><div className="kpi-label">Counts toward</div><div className="kpi-value sm">RERC DF/DSM 2026</div><div className="kpi-sub"><Prov k="real" /><span>1% of peak from FY28</span></div></div>
      </div>
      <Card pad={false}><div data-tour="flex-table"><DataTable columns={cols} rows={rows} onRow={r => { setSel(r.id); setTab('offer'); }} selected={sel} search={r => r.id + ' ' + r.from + ' ' + r.status}
        filters={[{ key: 'status', label: 'Stage', options: STAGES.concat([['declined', 'Declined']]), test: (r, v) => r.status === v }]} /></div></Card>

      <Drawer open={!!cur} onClose={() => setSel(null)} title={cur ? `${cur.id} · ${label(cur)}` : ''} sub={cur ? `${cur.day} · from ${cur.from} · received ${cur.at}` : ''}
        footer={cur && cur.status === 'received' && canAnswer ? <><Btn kind="ghost" onClick={() => respond(cur.id, 'declined')}>Decline</Btn><Btn kind="primary" icon="send" onClick={() => respond(cur.id, 'offered')}>Send offer of {Math.round(cur.ev.acceptedMW * 1000)} kW</Btn></> : null}>
        {cur && <>
          <Stages value={cur.status} />
          <p className="stage-note">{STEP_TXT[cur.status] || 'Declined. The DISCOM was told why.'}</p>
          <Segmented value={tab} onChange={setTab} options={[['offer', 'Offer'], ['api', 'API message']]} />
          {tab === 'offer' ? <><Window start={cur.start} hours={cur.hours} /><Result o={cur} ev={cur.ev} />
            <Dl items={[['Season', { rabi: 'January (rabi)', late: 'March', summer: 'May' }[cur.season]], ['Baseline', 'Published DISCOM block schedule'], ['Members online', `${Math.round(N.DEFAULTS.onlineProb * 100)}% of controllers, ${Math.round(N.DEFAULTS.respProb * 100)}% response`], ['Settlement', 'Verified on the feeder meter after the event']]} /></>
            : <><p className="muted">POST /api/flex/requests · OpenADR-style event (api/openapi.yaml). The reference API runs locally (npm run api).</p><pre className="code">{json(cur)}</pre></>}
        </>}
      </Drawer>

      <Drawer open={!!draft} onClose={() => setDraft(null)} title="New flexibility request" sub="Answered live by the same day-ahead engine a pilot runs"
        footer={<><Btn kind="ghost" onClick={() => setDraft(null)}>Cancel</Btn><Btn kind="primary" icon="send" onClick={submit}>Send request</Btn></>}>
        {draft && <>
          <Field label="Request"><Segmented value={draft.direction} onChange={v => setDraft({ ...draft, direction: v })} options={[['relief', 'Cut load (peak relief)'], ['absorb', 'Add load (soak up solar)']]} /></Field>
          <div className="row2">
            <Field label="Season"><select className="sel" value={draft.season} onChange={e => setDraft({ ...draft, season: e.target.value })}><option value="rabi">January (rabi)</option><option value="late">March (late rabi)</option><option value="summer">May (summer)</option></select></Field>
            <Field label="Start"><select className="sel" value={draft.start} onChange={e => setDraft({ ...draft, start: +e.target.value })}>{[6, 7, 8, 9, 10, 11, 12, 13, 14].map(h => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}</select></Field>
            <Field label="Hours"><select className="sel" value={draft.hours} onChange={e => setDraft({ ...draft, hours: +e.target.value })}>{[1, 2, 3, 4].map(h => <option key={h}>{h}</option>)}</select></Field>
          </div>
          <Field label={`Amount: ${draft.kw} kW`}><input type="range" min="10" max="300" step="10" value={draft.kw} onChange={e => setDraft({ ...draft, kw: +e.target.value })} /></Field>
          <Window start={draft.start} hours={draft.hours} />
          <Result o={draft} ev={dev} />
        </>}
      </Drawer>
    </>
  );
}
