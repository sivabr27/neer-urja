import React, { useState } from 'react';
import { MV, R, mvRun, num, inr, pct } from '../lib/model.js';
import { Card, PageHead, Field, Prov, Pill, Segmented } from '../components/ui.jsx';
import { useApp } from '../App.jsx';
import { LineChart, Scatter, Bars, Legend } from '../components/charts.jsx';

export default function Verification({ q }) {
  const { acks, setAcks } = useApp();
  const [c, setC] = useState(0.9), [inf, setInf] = useState(0.15), [seed, setSeed] = useState(7), [lm, setLm] = useState(q && q.get('case') === 'turns' ? 'turns' : 'weather');
  const m = mvRun({ compliance: c, inflators: inf, seed, logModel: lm }), M = R.mv, H = M.hostile;
  const pickLm = v => { setLm(v); if (v === 'turns' && !acks.hostile) setAcks({ ...acks, hostile: true }); };
  const ex = R.mvExample.farm.pump, bl = m.baselines[ex], a = m.accuracy, g = m.gaming, pw = m.weeks.pilot;
  const pass = (v, lim) => Math.abs(v) <= lim;
  const effs = Object.keys(M.power[0].power);
  return (
    <>
      <PageHead title="Verification" sub="How we prove a saving before anyone is paid: learn each pump's normal use against real weather, compare, correct with a control feeder, and test for gaming."
        src="Weather is real (NASA POWER, Dudu). Meter logs are simulated, so passing here shows the method works, not that real pumps will fit as well." />
      <Card title="Try it" sub="Change how farmers behave and watch accuracy and payments respond">
        <div className="hostile" data-tour="hostile">
          <Field label="How farmers irrigate"><Segmented value={lm} onChange={pickLm} options={[['weather', 'Follow the weather'], ['turns', 'Fixed turns every 10–14 days']]} /></Field>
          <p className={'hostile-n' + (lm === 'turns' ? ' on' : '')}>{lm === 'turns'
            ? <>Hostile case. The weather baseline cannot see fixed turns: season error {pct(H.seasonPumpCvRmse, 1)} against the 15% limit, and the lower-bound payment falls to {pct(H.captureRate)} of the true value (20 runs). Such pumps show up in the shadow season and are settled on season totals against the control feeder instead.</>
            : <>Pumping follows each week's crop need. Season error {pct(M.accuracy.seasonPumpCvRmse[1], 1)}, and farmers are paid {pct(M.settlement.captureRate[1])} of the true value (median of 50 runs). Switch to fixed turns to see where this breaks.</>}</p>
        </div>
        <div className="row3">
          <Field label={`Weeks farmers follow the schedule: ${pct(c)}`}><input type="range" min="0.6" max="1" step="0.05" value={c} onChange={e => setC(+e.target.value)} /></Field>
          <Field label={`Members who inflate their trial-season pumping: ${pct(inf)}`}><input type="range" min="0" max="0.5" step="0.05" value={inf} onChange={e => setInf(+e.target.value)} /></Field>
          <Field label="Random season"><select className="sel" value={seed} onChange={e => setSeed(+e.target.value)}>{[7, 11, 23, 42, 77].map(x => <option key={x}>{x}</option>)}</select></Field>
        </div>
      </Card>
      <div className="grid-2">
        <Card title="1 · Each pump's normal use" sub={`Pump #${ex} (${R.mvExample.farm.village}), trial season Dec 2023–Mar 2024: kWh = ${bl.a.toFixed(1)} ${bl.b >= 0 ? '+' : '−'} ${Math.abs(bl.b).toFixed(2)} × crop need`}>
          <Scatter points={m.weeks.shadow.map((w, k) => ({ x: w.need, y: m.logs.Tshadow[ex][k].kwh, label: `${w.start}: ${m.logs.Tshadow[ex][k].kwh.toFixed(1)} kWh`, color: m.logs.Tshadow[ex][k].gap ? '#c8ced9' : '#0b6e8a' }))} fit={{ a: bl.a, b: bl.b }} xlabel="Weekly crop water need from real weather (mm)" ylabel="kWh per week" />
        </Card>
        <Card title="2 · What it would have used" sub="Baseline from step 1 on 2024-25's real weather, corrected by the control feeder">
          <LineChart labels={pw.map(w => w.start.slice(5))} series={[{ name: 'Baseline', color: '#9aa3b5', dash: true, values: pw.map(w => m.ctrlFactor * MV.predict(bl, w.need)) }, { name: 'Metered', color: '#0b6e8a', dots: true, values: pw.map((w, k) => m.logs.Tpilot[ex][k].kwh), dotColors: pw.map((w, k) => m.logs.Tpilot[ex][k].override ? '#c2410c' : m.logs.Tpilot[ex][k].gap ? '#c8ced9' : '#0b6e8a') }]} unit="kWh" xEvery={2} />
          <Legend items={[['#9aa3b5', 'Baseline', 'dash'], ['#0b6e8a', 'Metered'], ['#c2410c', 'Week overridden (no water payment)']]} />
        </Card>
      </div>
      <div className="grid-2 align-top">
        <Card title="3 · Is the baseline accurate?" sub="Checked on the control feeder, where nobody changed anything" pad={false}>
          <table className="tbl"><thead><tr><th>Check</th><th className="num">This run</th><th className="num">{lm === 'turns' ? 'Weather case, 50 runs' : '50 runs'}</th><th>Benchmark</th><th /></tr></thead><tbody>
            <tr><td>Season error per pump, CV(RMSE)</td><td className="num">{pct(a.seasonPump.cvrmse, 1)}</td><td className="num">{pct(M.accuracy.seasonPumpCvRmse[1], 1)}</td><td>≤ 15% (ASHRAE G14)</td><td>{a.seasonPump.cvrmse <= 0.15 ? <Pill tone="ok">pass</Pill> : <Pill tone="bad">fail</Pill>}</td></tr>
            <tr><td>Season bias per pump, NMBE</td><td className="num">{pct(a.seasonPump.nmbe, 1)}</td><td className="num">{pct(M.accuracy.seasonNmbe[1], 1)}</td><td>± 5% (ASHRAE G14)</td><td>{pass(a.seasonPump.nmbe, 0.05) ? <Pill tone="ok">pass</Pill> : <Pill tone="bad">fail</Pill>}</td></tr>
            <tr><td>Weekly error per pump</td><td className="num">{pct(a.weeklyPump.cvrmse, 1)}</td><td className="num">{pct(M.accuracy.weeklyPumpCvRmse[1], 1)}</td><td>≤ 30% (hourly scale)</td><td><Pill tone="muted">info</Pill></td></tr>
            <tr><td>Bias on members, model only</td><td className="num">{pct(m.counterfactual.uncorrectedBias, 1)}</td><td className="num">{pct(M.accuracy.counterfactualBiasUncorrected[1], 1)}</td><td>—</td><td /></tr>
            <tr><td>… after control-feeder correction</td><td className="num"><b>{pct(m.counterfactual.correctedBias, 1)}</b></td><td className="num"><b>{pct(M.accuracy.counterfactualBiasCorrected[1], 1)}</b></td><td>—</td><td /></tr>
          </tbody></table>
          <p className="card-note">Money is settled on season totals because weekly errors are noisy. 2024-25 was {Math.abs(m.seasonNeed.pilot / m.seasonNeed.shadow * 100 - 100).toFixed(0)}% {m.seasonNeed.pilot > m.seasonNeed.shadow ? 'drier and hotter' : 'cooler'} than 2023-24, which a last-season-average baseline would miss.</p>
        </Card>
        <Card title="4 · Can it be gamed?" sub="Windfall test on the control feeder: the lowest users 'volunteer'">
          <Bars items={[{ label: 'Village-average baseline', value: g.windfallNaive, color: '#c2410c' }, { label: 'Own metered baseline', value: g.windfallOurs, color: '#2f7d4f' }]} format={inr} />
          <p className="small">Paid to farmers who changed nothing. Baseline inflation: {g.inflators} members pumped extra in the trial season; the peer screen flagged {g.caught} of them and {g.falseFlags} of {g.honest} honest farmers.</p>
          <p className="small">Rule: a pump above {M.rules.flagRatio}× its village median is flagged and its baseline capped at {M.rules.capRatio}× until a re-test. Over 50 seasons inflators are paid {M.gaming.inflatorPaidVsTrue[1]}× their true saving and honest farmers {M.gaming.honestPaidVsTrue[1]}×, so cheating pays less than honesty ({pct(M.gaming.catchRate)} caught, {pct(M.gaming.falseFlagRate, 1)} false flags).</p>
        </Card>
      </div>
      <Card title="5 · How big must the paid pilot be?" sub="Chance of statistically proving a saving, feeders as the unit of analysis">
        <LineChart labels={effs.map(e => pct(+e) + ' cut')} series={M.power.map((p, i) => ({ name: `${p.feeders} + ${p.feeders} feeders`, color: ['#9aa3b5', '#5b6478', '#0b6e8a'][i], values: effs.map(e => p.power[e] * 100), dots: true }))} hline={80} yMin={0} yMax={100} unit="%" height={200} />
        <Legend items={M.power.map((p, i) => [['#9aa3b5', '#5b6478', '#0b6e8a'][i], `${p.feeders} + ${p.feeders} feeders`]).concat([[null, '80% power line', 'sw-hline']])} />
        <p className="small">2 + 2 feeders suit the unpaid trial season (measure baselines and noise); the paid pilot needs 6 + 6 to prove a 20% saving.</p>
      </Card>
    </>
  );
}
