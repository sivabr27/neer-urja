import React, { useState } from 'react';
import { N, run, villages, num, pct, STATUS } from '../lib/model.js';
import { Card, PageHead, DataTable, Drawer, Pill, Prov, Dl, Meter, Btn, useToast } from '../components/ui.jsx';
import { Bars } from '../components/charts.jsx';
import { useApp } from '../App.jsx';

function allowance(v) {
  const r = run(), h = r.hydrology[v.id], c = h.cases.mid, G = r.alloc.G, kap = r.alloc.kappa[v.id];
  const share = h.nF / (h.nF + h.nOther), prog = c.pool * G, feederShare = prog * share;
  const claim = v.pumps.reduce((a, i) => a + N.SEASONS.reduce((b, s, k) => b + s.weeks * r.alloc.capW[k][i], 0), 0) / Math.max(1e-9, kap);
  return { h, c, G, kap, share, prog, feederShare, claim };
}

export default function Villages({ q }) {
  const { role } = useApp();
  const toast = useToast();
  const vs = villages();
  const [sel, setSel] = useState(q && q.get('v') != null ? +q.get('v') : null);
  const v = sel != null && vs.find(x => x.id === sel), A = v && allowance(v);
  const cols = [
    { key: 'name', label: 'Village', render: r => <b>{r.name}</b> },
    { key: 'aquifer', label: 'Aquifer' },
    { key: 'status', label: 'Track', render: r => <Pill tone={r.statusInfo.tone}>{r.statusInfo.label}</Pill> },
    { key: 'kappa', label: 'κ', title: 'Allowance ÷ standard crop need', num: true, render: r => <span className={r.kappa >= 1.1 ? '' : 't-warn'}>{r.kappa.toFixed(2)}</span> },
    { key: 'part', label: 'Members', num: true, render: r => `${r.part} / ${r.n}` },
    { key: 'use', label: 'Allowance used (wk)', sort: r => r.budgetUse ? r.budgetUse[0] : -1, render: r => r.status === 'active' ? <span className="cell-meter"><Meter value={r.budgetUse[0]} tone={r.budgetUse[0] > 90 ? 'warn' : 'water'} />{r.budgetUse[0]}%</span> : <span className="muted">no cap</span> },
    { key: 'soeToday', label: 'Stage now', num: true, render: r => r.soeToday + '%' },
    { key: 'soeTier0', label: 'Blocks only', title: 'Stage with daytime blocks alone', num: true, render: r => r.soeTier0 + '%' },
    { key: 'soeNeer', label: 'With N-U', title: 'Stage of extraction with Neer-Urja', num: true, render: r => <b>{r.soeNeer}%</b> },
  ];
  return (
    <>
      <PageHead title="Villages & allowances" sub="How much groundwater each village may pump. The allowance comes from the village's own recharge (CGWB method) and tightens from 140% to 100% of safe use over five years."
        src="Real: Dudu's CGWB block account and NASA POWER weather. Derived: village split and allowances. Simulated: pumps and use." >
        <Prov k="derived" note="Recharge calibrated so the block reproduces Dudu's real 148.63% stage of extraction." />
      </PageHead>
      <Card pad={false}><DataTable columns={cols} rows={vs} onRow={r => setSel(r.id)} selected={sel} search={r => r.name + ' ' + r.aquifer} pageSize={12}
        filters={[{ key: 'st', label: 'Track', options: Object.entries(STATUS).map(([k, x]) => [k, x.label]), test: (r, x) => r.status === x }]} /></Card>
      <p className="foot-note">Honest result: on a typical Dudu feeder only a third of villages can carry a cap today (κ ≥ 1.10). The rest go to crop shift (wheat → mustard or gram), drip and recharge: Neer-Urja never imposes a cap that would starve a crop.</p>
      <Drawer wide open={!!v} onClose={() => setSel(null)} title={v ? v.name : ''} sub={v ? `${v.aquifer} aquifer · ${v.n} pumps · ${v.statusInfo.long}` : ''}
        footer={v && role !== 'discom' ? <><Btn onClick={() => toast(`Village ledger for ${v.name} sent to the Jal Sathi for the gram sabha.`)}>Send ledger to gram sabha</Btn></> : null}>
        {v && <>
          <h3 className="sec">How the allowance is built</h3>
          <Bars items={[
            { label: 'Recharge', value: A.c.R, color: '#0b6e8a' }, { label: 'Safe yield', value: A.c.EGR, color: '#0b6e8a' },
            { label: 'After drinking water', value: A.c.pool, color: '#0b6e8a' }, { label: `× glide, year 1 (${pct(A.G)})`, value: A.prog, color: '#14213d' },
            { label: "This feeder's share", value: A.feederShare, color: '#14213d' }, { label: 'Standard crop need', value: A.claim, color: A.kap >= 1.1 ? '#2f7d4f' : '#c2410c' },
          ]} unit=" m³" format={x => num(x)} />
          <Dl items={[
            ['Recharge', `${num(A.c.R)} m³ (${A.h.rMid.toFixed(0)} mm on ${num(A.h.A)} ha), minus ${pct(N.ND)} natural discharge`],
            ['Drinking water reserved first', `${num(A.h.dom)} m³ for ${num(A.h.people)} people and livestock`],
            ['Glide path', `Year 1 allows ${pct(A.G)} of sustainable use, falling to 100% by year 5`],
            ['Feeder share', `${A.h.nF} of the unit's ${A.h.nF + A.h.nOther} wells → ${pct(A.share)}`],
            ['κ = allowance ÷ crop need', <b key="k">{A.kap.toFixed(2)} {A.kap >= 1.1 ? '· can join the schedule' : '· below 1.10: crop-shift track'}</b>],
          ]} />
          <h3 className="sec">Stage of extraction</h3>
          <Bars items={[{ label: 'Today', value: v.soeToday, color: '#9aa3b5' }, { label: 'Daytime blocks only', value: v.soeTier0, color: '#5b6478' }, { label: 'With Neer-Urja', value: v.soeNeer, color: '#0b6e8a' }]} unit="%" max={170} format={x => x} />
        </>}
      </Drawer>
    </>
  );
}
