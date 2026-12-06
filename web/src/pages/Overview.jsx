import React from 'react';
import { IL, S, R, BL, num, inr, lakh, pct, villages } from '../lib/model.js';
import { Kpi, Card, PageHead, Btn, Icon, Pill, Meter, Prov } from '../components/ui.jsx';
import { HourChart, Legend } from '../components/charts.jsx';
import Timetable from '../components/Timetable.jsx';
import { useApp, go } from '../App.jsx';

const C = { today: '#9aa3b5', blocks: '#5b6478', neer: '#0b6e8a' };

export default function Overview() {
  const { role, acks, setAcks } = useApp();
  const P = IL.profiles.rabi, g = IL.grid, st = R.mv.settlement.main, vs = villages();
  const alerts = [
    { id: 'fr118', tone: 'peak', title: 'Flex request FR-118 · 200 kW, tomorrow 07–10', sub: `JVVNL DF/DSM cell · members can provide ${Math.round(IL.refusal.reliefRabi.find(x => x.requestMW >= 0.2)?.offeredMW * 1000 || 54)} kW`, to: 'flex', act: 'Review' },
    { id: 'upload', tone: 'sun', title: '3 logger rows failed validation', sub: 'Upload 21 Jan 06:10 · power above nameplate, bad date', to: 'ingest', act: 'Fix rows' },
    { id: 'wk9', tone: 'water', title: 'Week 9 advance ready to sign', sub: `${inr(st.advances / 15)} to ${st.members} farmers · 80% of estimated saving`, to: 'settlements', act: 'Open run' },
  ];
  const open = alerts.filter(a => !acks[a.id]);
  const head = { operator: 'Programme overview', discom: 'Grid flexibility overview', state: 'Water programme overview' }[role] || 'Overview';
  return (
    <>
      <PageHead title={head} sub="Dudu block, Jaipur · stage of extraction 148.6% (CGWB 2023) · one pilot feeder, 12 villages, 240 pumps">
        <Btn icon="download" onClick={() => go('settlements')}>DBT file</Btn>
        <Btn kind="primary" icon="send" onClick={() => go('schedule')}>Review tomorrow's schedule</Btn>
      </PageHead>

      <div className="kpis">
        <Kpi label="Groundwater kept, per year" value={lakh(IL.water.netVsTier0)} unit=" m³" prov="derived" sub="vs daytime blocks alone" />
        <Kpi label="Peak relief, 07–10" value={Math.round(g.firmMW * 1000)} unit=" kW" prov="verified" sub={`load ${Math.round(g.peakTier0 * 1000)} → ${Math.round(g.peakNeer * 1000)} kW`} />
        <Kpi label="Members on the schedule" value={IL.feeder.members} unit={` / ${IL.feeder.pumps}`} prov="sim" sub={`${IL.feeder.active} villages joined`} />
        <Kpi label="Paid to farmers this season" value={'₹' + lakh(st.paidWater)} unit="" prov="sim" note="State water programme, verified at the lower confidence bound." sub={`₹${IL.params.bonus}/m³ saved`} />
        <Kpi label="State cost per m³ kept" value={'₹' + IL.money.publicPerM3.toFixed(2)} prov="derived" sub="under the ₹12,000 MMKMUY ceiling" />
      </div>

      <div className="grid-main">
        <div className="stack">
          <Card title="Tomorrow's pumping timetable" sub="Wed 22 Jan · each row is one village's member pumps. Filled hours are scheduled runs." action={<a className="link" href="#/schedule">Open schedule <Icon name="chevron" /></a>} pad={false}>
            <Timetable compact day={2} />
          </Card>
          <Card title="Feeder load, January day" sub="Same hour columns as the timetable. Hover for values." action={<Prov k="sim" />} pad={false}>
            <HourChart armature="compact" series={[{ name: 'Today (night rotation)', color: C.today, values: P.today }, { name: 'Daytime blocks only', color: C.blocks, dash: true, values: P.stagger }, { name: 'With Neer-Urja', color: C.neer, width: 3, values: P.neer }]}
              hline={g.feederLimitMW * 1000} hlineLabel={`feeder limit ${Math.round(g.feederLimitMW * 1000)} kW`} height={170} />
            <div className="card-b"><Legend items={[[C.today, 'Today (night rotation)'], [C.blocks, 'Daytime blocks only', 'dash'], [C.neer, 'With Neer-Urja'], [null, 'Winter peak 07–10', 'sw-peak'], [null, 'Spare solar 10–15', 'sw-solar']]} /></div>
          </Card>
        </div>
        <div className="stack">
          <Card title="Needs attention" action={open.length ? <span className="count-tag">{open.length} open</span> : null} pad={false}>
            {open.length ? <ul className="alerts">{open.map(a => <li key={a.id} className={'al-' + a.tone}>
              <div><b>{a.title}</b><span>{a.sub}</span></div>
              <div className="al-act"><Btn kind="ghost" onClick={() => go(a.to)}>{a.act}</Btn><button className="icon-btn" title="Acknowledge" aria-label="Acknowledge" onClick={() => setAcks({ ...acks, [a.id]: true })}><Icon name="check" /></button></div></li>)}</ul>
              : <div className="all-clear"><Icon name="check" /> All caught up. <button className="link" onClick={() => setAcks({})}>Restore alerts</button></div>}
          </Card>
          <Card title="Village allowances" sub="This week's water allowance used, and stage of extraction with Neer-Urja" action={<a className="link" href="#/villages">All villages <Icon name="chevron" /></a>} pad={false}>
            <div className="vlist-h"><span>Village</span><span>Allowance used</span><span>Stage</span></div>
            <ul className="vlist">{vs.map(v => <li key={v.id} onClick={() => go('villages', { v: v.id })}>
              <span className="vl-n">{v.name}</span>
              {v.status === 'active' ? <><Meter value={v.budgetUse[0]} tone={v.budgetUse[0] > 90 ? 'warn' : 'water'} /><span className="vl-v">{v.budgetUse[0]}%</span></> : <span className="vl-track"><Pill tone="muted">Crop-shift track</Pill></span>}
              <span className="vl-s">{v.soeNeer}%</span></li>)}</ul>
            <div className="vlist-foot">Stage = groundwater pumped ÷ safe yield, with Neer-Urja (block today {(BL.stage * 100).toFixed(1)}%)</div>
          </Card>
          <Card title="Across 30 calibrated feeders" action={<Prov k="sim" />}>
            <dl className="dl tight">
              <dt>Pass every rule</dt><dd>{R.robustness.pass} of 30</dd>
              <dt>Water kept (median)</dt><dd>{num(S.netVsTier0[1])} m³</dd>
              <dt>Member cash gain</dt><dd>{inr(S.farmerNetPer[1])}</dd>
              <dt>DISCOM net gain</dt><dd>{inr(S.discomNet[1])}</dd>
              <dt>At 1,000 feeders</dt><dd>{num(R.scale.feeders1000.waterM3 / 1e7, 1)} crore m³</dd>
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
