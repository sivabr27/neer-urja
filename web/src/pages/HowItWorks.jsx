import React from 'react';
import archUrl from '../../../docs/architecture.svg?url';
import { R, BL, IL, S, WX, N, num, inr, pct, run } from '../lib/model.js';
import { Card, PageHead, Prov, Pill, Icon } from '../components/ui.jsx';
import { Bars, LineChart, Legend } from '../components/charts.jsx';

const LOOP = [
  ['villages', 'Allowance', "Each village's groundwater allowance from its own recharge (CGWB method), tightened 140% → 100% over five years."],
  ['schedule', 'Schedule', 'A deterministic planner moves member pumps out of the 07–10 winter peak into spare-solar hours, inside the allowance, above a crop service floor.'],
  ['phone', 'One call', 'At 7 pm each member gets one Hindi call: 1 accept, 2 override (power is never cut), 9 talk to the Jal Sathi.'],
  ['verify', 'Measure', 'Pump logger + one-time flow test turn kWh into m³; a weather-adjusted baseline per pump, corrected by a control feeder, proves the saving.'],
  ['pay', 'Pay', 'State pays per verified m³ by DBT (weekly 80% advance, season true-up); the DISCOM pays per verified kWh moved.'],
];
const TOC = [['loop', 'The loop'], ['arch', 'Architecture'], ['data', 'Real data'], ['prov', 'Where numbers come from'], ['api', 'API'], ['stress', 'Stress tests'], ['limits', 'Tests & limits']];

export default function HowItWorks() {
  const mo = WX.monthly.filter(m => m.month >= '2022-10');
  const r = run(), modelled = r.aquifer.reduce((a, u) => a + u.today.total, 0) / r.aquifer.reduce((a, u) => a + u.EGR, 0);
  return (
    <div className="how">
      <PageHead title="How it works" sub="The engine behind the console, the real data it runs on, how a DISCOM or state system plugs in, and where it fails."
        src="Every number in the console carries a tag: Real, Derived, Simulated or Assumption. This page lists the sources." />
      <nav className="toc" aria-label="On this page">{TOC.map(([id, t]) => <a key={id} href={'#/how'} onClick={e => { e.preventDefault(); document.getElementById('h-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{t}</a>)}</nav>

      <section id="h-loop" className="how-s"><h2>The loop</h2>
        <ol className="loop">{LOOP.map(([i, t, d], k) => <li key={t}><span className="loop-i"><Icon name={i} size={18} /></span><b>{t}</b><p>{d}</p></li>)}</ol>
      </section>

      <section id="h-arch" className="how-s"><h2>Architecture</h2>
        <Card pad={false}><img className="arch-img" src={archUrl} alt="Neer-Urja architecture: data sources, engine, API, operator console, field apps, payers" /></Card>
        <p className="how-p">One deterministic engine runs in the browser and behind the Node API. No AI model issues a pump command; if the platform fails, pumps fall back to the DISCOM's published blocks.</p>
      </section>

      <section id="h-data" className="how-s"><h2>Real data: Dudu block, Jaipur</h2>
        <div className="kpis k4">
          <div className="kpi"><div className="kpi-label">Annual recharge</div><div className="kpi-value">{num(BL.rechargeHam)}<small> ham</small></div><div className="kpi-sub"><Prov k="real" /></div></div>
          <div className="kpi"><div className="kpi-label">Safe to extract</div><div className="kpi-value">{num(BL.extractableHam)}<small> ham</small></div><div className="kpi-sub"><Prov k="real" /></div></div>
          <div className="kpi"><div className="kpi-label">Extracted</div><div className="kpi-value">{num(BL.totalExtractionHam)}<small> ham</small></div><div className="kpi-sub"><Prov k="real" /></div></div>
          <div className="kpi"><div className="kpi-label">Stage of extraction</div><div className="kpi-value">{(BL.stage * 100).toFixed(1)}%</div><div className="kpi-sub"><Prov k="real" /><span>over-exploited</span></div></div>
        </div>
        <div className="grid-2">
          <Card title="Dudu's water account" sub="ham a year · CGWB GWRA 2023 block annexure">
            <Bars items={[['Recharge', BL.rechargeHam, '#0b6e8a'], ['Safe to extract', BL.extractableHam, '#0b6e8a'], ['Irrigation', BL.irrigationHam, '#d9480f'], ['Domestic', BL.domesticHam, '#e58b5c'], ['Total pumped', BL.totalExtractionHam, '#a8360b']].map(([label, value, color]) => ({ label, value, color }))} format={v => num(v)} />
          </Card>
          <Card title="Crop water need from real weather" sub="Monthly mean ET0, mm/day · NASA POWER → FAO-56">
            <LineChart labels={mo.map(m => m.month.slice(2).replace('-', '/'))} series={[{ name: 'ET0', color: '#0b6e8a', values: mo.map(m => m.et0) }]} unit="mm/day" height={180} />
            <p className="small">May needs {R.compare.inputs.find(x => x.season === 'Summer')?.realEtcMean} mm/day, 1.7× the Round 1 assumption, so the design works only where summer cropping is limited.</p>
          </Card>
        </div>
        <Card title="Calibration" sub="The only free number, the recharge scale, is fixed by a published fact">
          <dl className="dl"><dt>Target stage of extraction</dt><dd>{(BL.stage * 100).toFixed(1)}% (CGWB)</dd><dt>Modelled on the pilot feeder</dt><dd>{(modelled * 100).toFixed(1)}%</dd><dt>Recharge scaling</dt><dd>×{IL.params.rechargeScale.toFixed(3)}</dd><dt>Summer cropping share</dt><dd>{pct(R.profile.summerShare)} <Prov k="assumed" /></dd></dl>
        </Card>
      </section>

      <section id="h-prov" className="how-s"><h2>Where numbers come from</h2>
        <Card pad={false}><table className="tbl"><tbody>
          <tr><td><Prov k="real" /></td><td>CGWB block groundwater account (288 units parsed; Dudu 148.63%); state 147.11%, 213 of 302 units over-exploited; NASA POWER daily and hourly weather Oct 2022–Jun 2025; RERC DF/DSM 2026; Rajasthan peak 19,165 MW; MMKMUY ₹12,000; MSP 2026-27</td></tr>
          <tr><td><Prov k="derived" /></td><td>FAO-56 crop water need; recharge calibration; village allowances; prices from the 81-design planner</td></tr>
          <tr><td><Prov k="verified" /></td><td>Reserved for the pilot: savings and peak relief measured on real meters after the control-feeder correction. Nothing in this prototype is verified yet, so those numbers carry the Simulated tag.</td></tr>
          <tr><td><Prov k="assumed" /></td><td>Summer cropping 15%; pump sizes and heads; over-pumping; storage share; enrolment; unit costs (logger ₹6,000, flow test ₹400, Jal Sathi ₹7,000/month). Full register in docs/ASSUMPTIONS.md</td></tr>
          <tr><td><Prov k="sim" /></td><td>30 feeders of 240 pumps in 12 villages; farmer register; pump logs; payments. No real person's data.</td></tr>
        </tbody></table></Card>
      </section>

      <section id="h-api" className="how-s"><h2>API for DISCOM and state systems</h2>
        <Card pad={false}><table className="tbl"><tbody>
          {[['GET', '/api/block', 'Block groundwater account and calibration'], ['GET', '/api/villages', 'Allowance, κ, track and members per village'], ['GET', '/api/schedule?season=rabi', 'Day-ahead feeder load by policy'], ['POST', '/api/flex/requests', 'Flexibility request → offer, refusal and binding reason'], ['POST', '/api/meter-readings', 'Ingest logger / RMS rows (CSV or JSON) with validation'], ['GET', '/api/settlements[.csv]', 'Season settlement and DBT-ready file']].map(([m, p, d]) => <tr key={p}><td><Pill tone={m === 'GET' ? 'water' : 'sun'}>{m}</Pill></td><td className="mono">{p}</td><td>{d}</td></tr>)}
        </tbody></table></Card>
        <p className="how-p">Run it: <code>npm start</code> → http://localhost:8080 (no dependencies). Contract: <a href="api/openapi.yaml">api/openapi.yaml</a>. Ingest format: <a href="data/sample/pump_logs_sample.csv">pump_logs_sample.csv</a>.</p>
      </section>

      <section id="h-stress" className="how-s"><h2>Stress tests on the pilot feeder</h2>
        <Card pad={false}><table className="tbl"><thead><tr><th>Scenario</th><th>Result</th><th className="num">Villages</th><th className="num">Members</th><th className="num">Water kept</th><th className="num">Member cash</th><th className="num">DISCOM net</th></tr></thead><tbody>
          {R.scenarios.map(s => <tr key={s.key}><td>{s.name}</td><td>{s.feasible ? <Pill tone="ok">passes · ₹{s.prices[0]} + ₹{s.prices[1]}</Pill> : <Pill tone="bad">no design passes</Pill>}</td><td className="num">{s.active}</td><td className="num">{s.partN}</td><td className="num">{num(s.netVsTier0)} m³</td><td className="num">{inr(s.farmerNetPer)}</td><td className="num">{inr(s.discomNet)}</td></tr>)}
        </tbody></table></Card>
        <p className="how-p">Where no design passes (heat, drought, 50% summer cropping, individual sign-up), villages go to crop shift, drip and recharge. {R.robustness.pass} of 30 calibrated feeders pass every rule; median {num(S.netVsTier0[1])} m³ kept a year.</p>
      </section>

      <section id="h-limits" className="how-s"><h2>Tests & limits</h2>
        <div className="grid-2">
          <Card title="34 automated tests"><p className="small">Engine guarantees (water and energy conservation, feeder limit, allowances, service floor, payer split, refusal, determinism) and Round 2 checks (CGWB parse, FAO-56 ranges, calibration, planner tolerance, M&V false positives, settlement, DBT totals, ingest validation, API). Run <code>npm test</code>.</p></Card>
          <Card title="What this prototype does not prove"><p className="small">That real farmers behave like the model, that pump baselines reach these accuracies on real logs, or that a DISCOM will share data. A 24-week unpaid trial season on 2 + 2 feeders (₹20.8 lakh) measures exactly that before anyone is paid.</p></Card>
        </div>
      </section>
    </div>
  );
}
