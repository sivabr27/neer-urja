import React, { useState } from 'react';
import { feeders, inr, num, R, S } from '../lib/model.js';
import { Card, PageHead, DataTable, Drawer, Pill, Prov, Dl, Btn } from '../components/ui.jsx';
import { Bars } from '../components/charts.jsx';
import { go } from '../App.jsx';

const ROLE = { pilot: ['Paid pilot', 'water'], shadow: ['Shadow season', 'sun'], control: ['Control', 'muted'], candidate: ['Candidate', 'line'] };

export default function Feeders() {
  const [sel, setSel] = useState(null);
  const f = sel && feeders.find(x => x.id === sel);
  const cols = [
    { key: 'id', label: 'Feeder', render: r => <span className="mono strong">{r.id}</span> },
    { key: 'name', label: 'Area' },
    { key: 'role', label: 'Stage', render: r => <Pill tone={ROLE[r.role][1]}>{ROLE[r.role][0]}</Pill> },
    { key: 'active', label: 'Villages joined', num: true, render: r => `${r.active} / 12` },
    { key: 'members', label: 'Members', num: true },
    { key: 'waterKept', label: 'Water kept / yr', num: true, render: r => num(r.waterKept) + ' m³' },
    { key: 'firmKW', label: 'Peak relief', num: true, render: r => r.firmKW + ' kW' },
    { key: 'discomNet', label: 'DISCOM net / yr', num: true, render: r => inr(r.discomNet) },
    { key: 'feasible', label: 'Design', render: r => r.feasible ? <Pill tone="ok">passes</Pill> : <Pill tone="bad">no design</Pill> },
  ];
  return (
    <>
      <PageHead title="Feeders" sub="All 30 Dudu feeders. DU-07 is the pilot; matched control feeders show what would have happened anyway, so savings are not over-counted."
        src="Each feeder is simulated and calibrated to the real CGWB block account. Results are one run per feeder.">
        <Prov k="sim" note="Each feeder is a re-calibrated draw of the engine (240 pumps, 12 villages)." />
      </PageHead>
      <div className="kpis k4">
        <div className="kpi"><div className="kpi-label">Feeders passing every rule</div><div className="kpi-value">{R.robustness.pass}<small> / 30</small></div></div>
        <div className="kpi"><div className="kpi-label">Median water kept</div><div className="kpi-value">{num(S.netVsTier0[1])}<small> m³</small></div><div className="kpi-sub"><span>P10–P90 {num(S.netVsTier0[0])}–{num(S.netVsTier0[2])}</span></div></div>
        <div className="kpi"><div className="kpi-label">Median peak relief</div><div className="kpi-value">{Math.round(S.firmMW[1] * 1000)}<small> kW</small></div></div>
        <div className="kpi"><div className="kpi-label">Median DISCOM gain</div><div className="kpi-value">{inr(S.discomNet[1])}</div></div>
      </div>
      <Card pad={false}><DataTable columns={cols} rows={feeders} onRow={r => setSel(r.id)} selected={sel} search={r => r.id + ' ' + r.name + ' ' + r.role} pageSize={15}
        filters={[{ key: 'role', label: 'Stage', options: Object.entries(ROLE).map(([k, v]) => [k, v[0]]), test: (r, v) => r.role === v }, { key: 'feas', label: 'Design', options: [['y', 'Passes'], ['n', 'No design']], test: (r, v) => r.feasible === (v === 'y') }]} /></Card>
      <Drawer open={!!f} onClose={() => setSel(null)} title={f ? `${f.id} · ${f.name}` : ''} sub={f ? `11 kV feeder · 240 pumps · 12 villages · ${ROLE[f.role][0]}` : ''}
        footer={f && f.role === 'pilot' ? <><Btn onClick={() => go('villages')}>Villages</Btn><Btn kind="primary" onClick={() => go('schedule')}>Open schedule</Btn></> : null}>
        {f && <>
          <Bars items={[{ label: 'Water kept (m³/yr)', value: f.waterKept, color: '#0b6e8a' }, { label: 'Median feeder', value: S.netVsTier0[1], color: '#b9c3d6' }]} format={v => num(v)} />
          <Dl items={[
            ['Villages joined', `${f.active} of 12 (others: crop-shift track)`], ['Members', f.members], ['Peak relief, verified', f.firmKW + ' kW'],
            ['Member cash gain', inr(f.farmerNet) + ' a year'], ['DISCOM net gain', inr(f.discomNet) + ' a year'], ['State cost', '₹' + f.perM3.toFixed(2) + ' per m³ kept'],
            ['Prices', f.feasible ? `₹${f.prices[0]}/kWh flex · ₹${f.prices[1]}/m³ water` : 'No design passes every rule'], ['CO₂ avoided', num(f.co2) + ' t a year'],
          ]} />
        </>}
      </Drawer>
    </>
  );
}
