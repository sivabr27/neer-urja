import React, { useMemo, useState } from 'react';
import { N, IL, run, inr, num, BIND, FEEDER_ID } from '../lib/model.js';
import { Card, PageHead, Btn, Drawer, Field, Segmented, DataTable, Pill, useToast, useStored, Prov, Dl, Icon } from '../components/ui.jsx';
import { HOURS, isPeak, isSolar } from '../components/charts.jsx';
import { useApp } from '../App.jsx';

const evalReq = o => { const ev = N.eventEnvelope(run(), { direction: o.direction, season: o.season, start: o.start, hours: o.hours, requestMW: o.kw / 1000 }); return ev; };
const SEED = () => [
  { id: 'FR-118', from: 'JVVNL DF/DSM cell', direction: 'relief', season: 'rabi', start: 7, hours: 3, kw: 200, status: 'pending', at: '20 Jan, 16:05' },
  { id: 'FR-117', from: 'JVVNL DF/DSM cell', direction: 'absorb', season: 'rabi', start: 11, hours: 2, kw: 60, status: 'settled', at: '18 Jan, 15:40' },
  { id: 'FR-116', from: 'JVVNL DF/DSM cell', direction: 'relief', season: 'rabi', start: 8, hours: 2, kw: 40, status: 'settled', at: '15 Jan, 17:12' },
];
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
      {ok ? <><Icon name="check" /><span>Fully accepted. Settles at ₹{N.DEFAULTS.flexPrice.toFixed(1)}/kWh on verified delivery: about <b>{inr(ev.payment)}</b>.</span></>
        : <><Icon name="alert" /><span><b>Why {k(ev.refusedMW)} kW is refused:</b> {BIND[ev.binding] || ev.binding}</span></>}
    </div>
  </>);
}

export default function Flex() {
  const { role, acks, setAcks } = useApp();
  const toast = useToast();
  const [list, setList] = useStored('flex', SEED);
  const [sel, setSel] = useState(null);
  const [draft, setDraft] = useState(null);
  const [tab, setTab] = useState('offer');
  const rows = useMemo(() => list.map(o => ({ ...o, ev: evalReq(o) })), [list]);
  const cur = sel && rows.find(r => r.id === sel);
  const dev = draft && evalReq(draft);
  const respond = (id, status) => { setList(list.map(x => x.id === id ? { ...x, status } : x)); if (id === 'FR-118') setAcks({ ...acks, fr118: true }); toast(status === 'accepted' ? `${id}: offer sent to the DISCOM.` : `${id}: declined with reason.`); setSel(null); };
  const submit = () => { const id = 'FR-' + (119 + list.length - 3); setList([{ ...draft, id, from: role === 'discom' ? 'JVVNL DF/DSM cell' : 'Operator test', status: 'pending', at: 'just now' }, ...list]); setDraft(null); setSel(id); toast(`${id} received. Offer computed in the day-ahead engine.`); };
  const json = o => JSON.stringify({ request: { programme: 'neer-urja', feeder: FEEDER_ID, signal: o.direction === 'relief' ? 'LOAD_DISPATCH_DOWN' : 'LOAD_DISPATCH_UP', interval: { day: 'tomorrow', start: `${String(o.start).padStart(2, '0')}:00`, hours: o.hours }, requestKW: o.kw },
    response: { membersCouldProvideKW: Math.round(o.ev.offeredMW * 1000), acceptedKW: Math.round(o.ev.acceptedMW * 1000), expectedDeliveredKW: Math.round(o.ev.deliveredMW * 1000), refusedKW: Math.round(o.ev.refusedMW * 1000), bindingConstraint: o.ev.binding, settlement: 'verified kWh only' } }, null, 2);
  const cols = [
    { key: 'id', label: 'Request', render: r => <span className="mono strong">{r.id}</span> },
    { key: 'win', label: 'Window', nosort: true, render: r => <div className="cell-win"><span>{label(r)}</span><Window start={r.start} hours={r.hours} /></div> },
    { key: 'kw', label: 'Asked', num: true, render: r => r.kw + ' kW' },
    { key: 'off', label: 'Offered', num: true, sort: r => r.ev.acceptedMW, render: r => Math.round(r.ev.acceptedMW * 1000) + ' kW' },
    { key: 'ref', label: 'Refused', num: true, sort: r => r.ev.refusedMW, render: r => r.ev.refusedMW > 1e-6 ? <span className="t-warn">{Math.round(r.ev.refusedMW * 1000)} kW</span> : '—' },
    { key: 'status', label: 'Status', render: r => <Pill tone={{ pending: 'sun', accepted: 'water', settled: 'ok', declined: 'muted' }[r.status]}>{r.status}</Pill> },
    { key: 'at', label: 'Received' },
  ];
  return (
    <>
      <PageHead title="Flexibility requests" sub="The DISCOM asks members to move load; Neer-Urja offers what water, tanks, crops and wires allow, and says why it refuses the rest. Payment only on verified kWh.">
        <Btn kind="primary" icon="plus" onClick={() => setDraft({ direction: 'relief', season: 'rabi', start: 7, hours: 3, kw: 100 })}>New request</Btn>
      </PageHead>
      <div className="kpis k4">
        <div className="kpi"><div className="kpi-label">Firm peak relief</div><div className="kpi-value">{Math.round(IL.grid.firmMW * 1000)}<small> kW</small></div><div className="kpi-sub"><Prov k="verified" /><span>after offline controllers and non-response</span></div></div>
        <div className="kpi"><div className="kpi-label">Open requests</div><div className="kpi-value">{rows.filter(r => r.status === 'pending').length}</div><div className="kpi-sub"><span>respond before 18:00 day-ahead</span></div></div>
        <div className="kpi"><div className="kpi-label">DISCOM gain on this feeder</div><div className="kpi-value">{inr(IL.money.discomNet)}<small>/yr</small></div><div className="kpi-sub"><Prov k="derived" note="Avoided power purchase at the peak plus avoided RERC DF/DSM penalty, net of any flex credit paid." /><span>vs daytime blocks alone</span></div></div>
        <div className="kpi"><div className="kpi-label">Counts toward</div><div className="kpi-value sm">RERC DF/DSM 2026</div><div className="kpi-sub"><Prov k="real" /><span>1% of peak from FY28</span></div></div>
      </div>
      <Card pad={false}><DataTable columns={cols} rows={rows} onRow={r => { setSel(r.id); setTab('offer'); }} selected={sel} search={r => r.id + ' ' + r.from + ' ' + r.status}
        filters={[{ key: 'status', label: 'Status', options: [['pending', 'Pending'], ['accepted', 'Accepted'], ['settled', 'Settled'], ['declined', 'Declined']], test: (r, v) => r.status === v }]} /></Card>

      <Drawer open={!!cur} onClose={() => setSel(null)} title={cur ? `${cur.id} · ${label(cur)}` : ''} sub={cur ? `${cur.from} · received ${cur.at}` : ''}
        footer={cur && cur.status === 'pending' ? <><Btn kind="ghost" onClick={() => respond(cur.id, 'declined')}>Decline</Btn><Btn kind="primary" icon="send" onClick={() => respond(cur.id, 'accepted')}>Send offer of {Math.round(cur.ev.acceptedMW * 1000)} kW</Btn></> : null}>
        {cur && <>
          <Segmented value={tab} onChange={setTab} options={[['offer', 'Offer'], ['api', 'API call']]} />
          {tab === 'offer' ? <><Window start={cur.start} hours={cur.hours} /><Result o={cur} ev={cur.ev} />
            <Dl items={[['Season', { rabi: 'January (rabi)', late: 'March', summer: 'May' }[cur.season]], ['Baseline', 'Published DISCOM block schedule'], ['Members online', `${Math.round(N.DEFAULTS.onlineProb * 100)}% of controllers, ${Math.round(N.DEFAULTS.respProb * 100)}% response`], ['Settlement', 'Verified kWh only, after the event']]} /></>
            : <><p className="muted">POST /api/flex/requests · OpenADR-style event (api/openapi.yaml)</p><pre className="code">{json(cur)}</pre></>}
        </>}
      </Drawer>

      <Drawer open={!!draft} onClose={() => setDraft(null)} title="New flexibility request" sub="Evaluated live by the same day-ahead engine a pilot runs"
        footer={<><Btn kind="ghost" onClick={() => setDraft(null)}>Cancel</Btn><Btn kind="primary" icon="send" onClick={submit}>Submit request</Btn></>}>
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
