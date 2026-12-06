import React, { useMemo, useState } from 'react';
import { MV, R, IL, mvRun, num, inr, pct, pumpRef } from '../lib/model.js';
import { Card, PageHead, Btn, DataTable, Pill, Modal, Dl, useToast, useStored, Prov, Segmented, Icon } from '../components/ui.jsx';
import { LineChart, Legend } from '../components/charts.jsx';
import { useApp } from '../App.jsx';

export default function Settlements() {
  const { role, acks, setAcks } = useApp();
  const toast = useToast();
  const m = mvRun(), st = m.settlement, fw = R.mvExample.feederWeekly;
  const [view, setView] = useState('weeks');
  const [signed, setSigned] = useStored('signed', { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 });
  const [sign, setSign] = useState(null);
  const weeks = useMemo(() => fw.map((w, k) => {
    const L = st.lines.filter(l => l.week === w.week);
    return { k: k + 1, week: w.week, farmers: L.filter(l => !l.override && !l.gap).length, overrides: L.filter(l => l.override).length, gaps: L.filter(l => l.gap).length,
      saved: L.reduce((a, l) => a + (l.override || l.gap ? 0 : l.savedM3), 0), advance: L.reduce((a, l) => a + (l.override || l.gap ? 0 : l.water * 0.8), 0) };
  }), [m]);
  const status = w => signed[w.k] ? 'paid' : w.k === 9 ? 'ready' : w.k < 9 ? 'ready' : 'upcoming';
  const doSign = () => { setSigned({ ...signed, [sign.k]: 1 }); if (sign.k === 9) setAcks({ ...acks, wk9: true }); toast(`Week ${sign.k} signed. ${inr(sign.advance)} sent to PFMS for ${sign.farmers} farmers.`); setSign(null); };
  const dl = () => { const csv = MV.dbtCsv(st); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'neer-urja_dbt_settlement_rabi2024-25.csv'; a.click(); toast('DBT file downloaded (PFMS format).'); };
  const wcols = [
    { key: 'k', label: 'Week', num: true, render: w => <span className="mono strong">W{String(w.k).padStart(2, '0')}</span> },
    { key: 'week', label: 'Starting' },
    { key: 'farmers', label: 'Paid farmers', num: true },
    { key: 'overrides', label: 'Overrides', num: true, render: w => w.overrides || '—' },
    { key: 'gaps', label: 'Data gaps', num: true, render: w => w.gaps || '—' },
    { key: 'saved', label: 'Saving (estimate)', num: true, render: w => num(w.saved) + ' m³' },
    { key: 'advance', label: 'Advance (80%)', num: true, render: w => inr(w.advance) },
    { key: 'st', label: 'Status', sort: w => status(w), render: w => { const s = status(w); return s === 'paid' ? <Pill tone="ok">Paid</Pill> : s === 'ready' ? (role === 'operator' || role === 'state' ? <Btn kind="primary" onClick={e => { e.stopPropagation(); setSign(w); }}>Sign & send</Btn> : <Pill tone="sun">Ready</Pill>) : <Pill tone="muted">Upcoming</Pill>; } },
  ];
  const fcols = [
    { key: 'pump', label: 'Beneficiary', render: r => <span className="mono">{pumpRef(r.pump)}</span> },
    { key: 'village', label: 'Village' },
    { key: 'weeksPaid', label: 'Weeks paid', num: true },
    { key: 'advances', label: 'Advances', num: true, render: r => inr(r.advances) },
    { key: 'finalM3', label: 'Verified m³', num: true, render: r => num(r.finalM3) },
    { key: 'finalPay', label: 'Season total', num: true, render: r => <b>{inr(r.finalPay)}</b> },
    { key: 'trueUp', label: 'True-up', num: true, render: r => <span className={r.trueUp < 0 ? 't-bad' : ''}>{inr(r.trueUp)}</span> },
    { key: 'flagged', label: 'Check', sort: r => r.flagged ? 1 : 0, render: r => r.flagged ? <Pill tone="bad">Baseline capped</Pill> : <Pill tone="ok">OK</Pill> },
  ];
  return (
    <>
      <PageHead title="Settlements & DBT" sub="Weekly advance of 80% of the estimated saving; at season end, true-up to the lower confidence bound. Override and data-gap weeks are unpaid.">
        <Btn icon="download" onClick={dl}>Download DBT file</Btn>
      </PageHead>
      <div className="kpis">
        <div className="kpi"><div className="kpi-label">Members paid</div><div className="kpi-value">{st.members}</div><div className="kpi-sub"><Prov k="sim" /></div></div>
        <div className="kpi"><div className="kpi-label">Weekly advances</div><div className="kpi-value">{inr(st.advances)}</div><div className="kpi-sub"><Prov k="sim" /><span>80% of point estimate</span></div></div>
        <div className="kpi"><div className="kpi-label">Season total, state</div><div className="kpi-value">{inr(st.paidWater)}</div><div className="kpi-sub"><Prov k="verified" /><span>₹{IL.params.bonus}/m³</span></div></div>
        <div className="kpi"><div className="kpi-label">Verified saving</div><div className="kpi-value">{num(st.verifiedSaved)}<small> m³</small></div><div className="kpi-sub"><Prov k="verified" /><span>at lower confidence bound</span></div></div>
        <div className="kpi"><div className="kpi-label">Share of true value paid</div><div className="kpi-value">{pct(st.captureRate)}</div><div className="kpi-sub"><Prov k="derived" note="Payment divided by the value of the true saving. Above 100% means this season's estimate ran above the true saving; across 50 simulated seasons the median is below 100%." /><span>over 100% = paid a little above the true saving this season; 50-season median {pct(R.mv.settlement.captureRate[1])}</span></div></div>
      </div>
      <Card title="Feeder water use vs baseline, rabi 2024-25" sub="Members' metered pumping against the weather-adjusted, control-corrected baseline, m³ per week">
        <LineChart labels={fw.map(w => w.week.slice(5))} series={[{ name: 'Habit (no programme)', color: '#c8ced9', values: fw.map(w => w.habit) }, { name: 'Baseline', color: '#5b6478', dash: true, values: fw.map(w => w.baseline) }, { name: 'Metered', color: '#0b6e8a', width: 3, dots: true, values: fw.map(w => w.metered) }]} unit="kWh" height={200} />
        <Legend items={[['#c8ced9', 'Habit'], ['#5b6478', 'Baseline', 'dash'], ['#0b6e8a', 'Metered']]} />
      </Card>
      <div className="toolbar"><Segmented value={view} onChange={setView} options={[['weeks', 'Weekly payment runs'], ['farmers', 'Season by farmer']]} /><span className="grow" /><span className="muted small">Payer: state water programme via PFMS · DISCOM flex credit settled separately on verified kWh</span></div>
      <Card pad={false}>{view === 'weeks' ? <DataTable columns={wcols} rows={weeks} rowKey={w => w.k} pageSize={15} />
        : <DataTable columns={fcols} rows={st.seasonRows} rowKey={r => r.pump} search={r => pumpRef(r.pump) + ' ' + r.village} pageSize={12} filters={[{ key: 'f', label: 'Check', options: [['y', 'Baseline capped'], ['n', 'OK']], test: (r, v) => r.flagged === (v === 'y') }]} />}</Card>
      <Modal open={!!sign} onClose={() => setSign(null)} title={sign ? `Sign week ${sign.k} advance` : ''} footer={<><Btn kind="ghost" onClick={() => setSign(null)}>Cancel</Btn><Btn kind="primary" icon="send" onClick={doSign}>Sign and send to PFMS</Btn></>}>
        {sign && <><Dl items={[['Week starting', sign.week], ['Farmers', sign.farmers], ['Amount', inr(sign.advance)], ['Excluded', `${sign.overrides} override weeks, ${sign.gaps} data gaps`], ['Evidence', 'Logger + flow test + control feeder; ingest checks passed']]} />
          <p className="small muted"><Icon name="alert" size={13} /> Prototype: no money moves. In a pilot the independent verifier co-signs and the file goes to PFMS.</p></>}
      </Modal>
    </>
  );
}
