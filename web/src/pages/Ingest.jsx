import React, { useEffect, useRef, useState } from 'react';
import { ING, run, num, R, WX, pumpRef, farmers } from '../lib/model.js';
import sample from '../../../data/sample/pump_logs_sample.csv?raw';
import { Card, PageHead, Btn, Pill, Icon, DataTable, useToast, useStored, Prov, Dl, Empty } from '../components/ui.jsx';
import { useApp } from '../App.jsx';
import { nowH } from '../lib/clock.js';

const BAD = sample.trim() + '\nNU-DUDU-0096,DUDU-11KV-F07,2024-12-09,19.4,40,logger_gsm,ok\nNU-DUDU-0120,DUDU-11KV-F07,2024-13-02,3.1,30,logger_gsm,ok\nNU-DUDU-0144,DUDU-11KV-F07,2024-12-09,2.2,0,pm_kusum_rms,ok\n';
const CONNECTORS = [
  ['GSM pump loggers', 'logger_gsm', 'Daily kWh and run time per member pump', 'live', '06:12 today'],
  ['PM-KUSUM remote monitoring', 'pm_kusum_rms', 'Solar-pump RMS feed, where it already exists', 'live', '05:50 today'],
  ['DISCOM meter data (feeder + DT)', 'smart_meter', 'Feeder and transformer meters for weekly reconciliation', 'pending', 'MoU under DF/DSM programme'],
  ['Jal Sathi field app', 'manual_jal_sathi', 'Enrolments, flow tests, manual readings (offline sync)', 'live', '21:40 yesterday'],
  ['NASA POWER weather', 'api', 'Daily and hourly weather for FAO-56 crop water need', 'live', `${WX.monthly[WX.monthly.length - 1].month} (latest month)`],
  ['CGWB GWRA block account', 'file', 'Recharge, extraction, stage of extraction (288 units)', 'live', 'GWRA 2023 · Dudu 148.63%'],
];

/* Readings as they arrive. In a pilot this is the logger gateway; here the engine's simulated pumps report every few seconds,
   and roughly one in twelve readings breaks a rule so the checks are visible. */
function LiveStream() {
  const fs = useRef(farmers().filter(f => f.member)).current;
  const pumps = run().population.pumps;
  const [rows, setRows] = useState([]);
  const [on, setOn] = useState(true);
  const [tot, setTot] = useState({ ok: 1434, bad: 3 });
  const n = useRef(0), t0 = useRef({ h: nowH(), ms: Date.now() });
  useEffect(() => {
    if (!on) return;
    const add = (ago = 0) => {
      const k = n.current++, f = fs[(k * 17 + 5) % fs.length], bad = k % 12 === 4;
      const mins = 60 + ((k * 37) % 240), kwh = +(f.kw * mins / 60 * (0.78 + ((k * 13) % 20) / 100) * (bad ? 1.9 : 1)).toFixed(1);
      const x = { pump_ref: f.ref, feeder_ref: 'DUDU-11KV-F07', date: '2025-01-21', kwh: String(kwh), run_minutes: String(mins), source: k % 3 ? 'logger_gsm' : 'pm_kusum_rms', data_quality: 'ok' };
      const e = ING.validateReading(x, pumps[f.i] && pumps[f.i].kw);
      const sec = Math.floor(t0.current.h * 3600 + (Date.now() - t0.current.ms) / 1000 - ago), p2 = v => String(v).padStart(2, '0');
      setRows(r => [{ id: k, at: `${p2(Math.floor(sec / 3600) % 24)}:${p2(Math.floor(sec / 60) % 60)}:${p2(sec % 60)}`, name: f.name, village: f.village, ...x, errors: e }, ...r].slice(0, 7));
      setTot(t0 => e.length ? { ...t0, bad: t0.bad + 1 } : { ...t0, ok: t0.ok + 1 });
    };
    if (!n.current) for (let j = 6; j >= 0; j--) add(j * 9); else add(); const t = setInterval(() => add(), 2600); return () => clearInterval(t);
  }, [on]);
  return (
    <Card title="Arriving now" sub="Readings from member pumps, checked the moment they land" action={<Btn kind="ghost" icon={on ? 'pause' : 'play'} onClick={() => setOn(!on)}>{on ? 'Pause' : 'Resume'}</Btn>} pad={false}>
      <div className="stream-sum"><span><i className={'live-dot' + (on ? '' : ' off')} />{on ? 'Live' : 'Paused'}</span><span><b>{num(tot.ok)}</b> accepted today</span><span><b className={tot.bad ? 't-bad' : ''}>{tot.bad}</b> rejected</span></div>
      <ul className="stream" data-tour="stream">{rows.map(r => <li key={r.id} className={r.errors.length ? 'bad' : ''}>
        <span className="st-t mono">{r.at}</span>
        <div><b className="mono">{r.pump_ref}</b><span>{r.name} · {r.village}</span></div>
        <span className="st-v">{r.kwh} kWh · {r.run_minutes} min</span>
        {r.errors.length ? <Pill tone="bad">Rejected</Pill> : <Pill tone="ok">OK</Pill>}
        {r.errors.length ? <p className="st-e">{r.errors.join('; ')}</p> : null}
      </li>)}</ul>
    </Card>
  );
}

export default function Ingest() {
  const { acks, setAcks } = useApp();
  const toast = useToast();
  const [res, setRes] = useState(null);
  const [drag, setDrag] = useState(false);
  const [hist, setHist] = useStored('uploads', [{ name: 'loggers_2025-01-21.csv', at: '21 Jan 06:10', ok: 1437, bad: 3 }, { name: 'loggers_2025-01-20.csv', at: '20 Jan 06:08', ok: 1440, bad: 0 }]);
  const file = useRef();
  const pumps = run().population.pumps;
  const check = (text, name) => {
    let rows; try { rows = ING.parseCsv(text); } catch { toast('Could not read that file as CSV.', 'bad'); return; }
    const kwOf = ref => { const i = +String(ref).slice(-4); return pumps[i] ? pumps[i].kw : undefined; };
    const ok = [], bad = [];
    rows.forEach((x, i) => { const e = ING.validateReading(x, kwOf(x.pump_ref)); (e.length ? bad : ok).push({ row: i + 2, ...x, errors: e }); });
    setRes({ name, ok, bad, total: rows.length });
    setHist([{ name, at: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), ok: ok.length, bad: bad.length }, ...hist].slice(0, 8));
    if (!bad.length) setAcks({ ...acks, upload: true });
    toast(bad.length ? `${ok.length} rows accepted, ${bad.length} rejected with reasons.` : `${ok.length} rows accepted.`, bad.length ? 'bad' : 'ok');
  };
  const onFile = f => { if (!f) return; const rd = new FileReader(); rd.onload = () => check(String(rd.result), f.name); rd.readAsText(f); };
  const dl = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([sample], { type: 'text/csv' })); a.download = 'neer-urja_meter_template.csv'; a.click(); };
  return (
    <>
      <PageHead title="Meter data" sub="Pump readings from loggers, PM-KUSUM remote monitoring, DISCOM meters and Jal Sathis. A reading counts toward a payment only after it passes every check."
        src="Readings are simulated from the engine's pumps. Weather (NASA POWER) and the block account (CGWB) are real feeds.">
        <Btn icon="download" onClick={dl}>CSV template</Btn>
      </PageHead>
      <div className="grid-main">
        <div className="stack">
          <LiveStream />
          <Card title="Upload meter readings" sub="CSV with pump_ref, feeder_ref, date, kwh, run_minutes, source, data_quality">
            <div className={'drop' + (drag ? ' over' : '')} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]); }}
              onClick={() => file.current.click()} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && file.current.click()}>
              <Icon name="upload" size={22} /><b>Drop a CSV here, or click to choose</b><span>Same rules as <code>POST /api/meter-readings</code></span>
              <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={e => onFile(e.target.files[0])} />
            </div>
            <div className="row-btns"><Btn kind="ghost" onClick={() => check(sample, 'sample_clean.csv')}>Try the clean sample</Btn><Btn kind="ghost" onClick={() => check(BAD, 'loggers_2025-01-21.csv')}>Try today's file (3 bad rows)</Btn></div>
          </Card>
          {res ? <Card title={res.name} sub={`${res.total} rows checked`} action={res.bad.length ? <Pill tone="bad">{res.bad.length} rejected</Pill> : <Pill tone="ok">all accepted</Pill>} pad={false}>
            <div className="figs pad"><div className="hi"><b>{res.ok.length}</b><span>accepted</span></div><div className={res.bad.length ? 'warn' : ''}><b>{res.bad.length}</b><span>rejected</span></div><div><b>{num(res.ok.reduce((a, x) => a + +x.kwh, 0), 1)}</b><span>kWh accepted</span></div></div>
            {res.bad.length > 0 && <DataTable rowKey={r => r.row} rows={res.bad} pageSize={8} columns={[
              { key: 'row', label: 'Row', num: true }, { key: 'pump_ref', label: 'Pump', render: r => <span className="mono">{r.pump_ref}</span> }, { key: 'date', label: 'Date' },
              { key: 'kwh', label: 'kWh', num: true }, { key: 'errors', label: 'Why it was rejected', nosort: true, render: r => <span className="t-bad">{r.errors.join('; ')}</span> }]} />}
            {res.ok.length > 0 && <details className="pad"><summary>Show accepted rows</summary><DataTable rowKey={r => r.row} rows={res.ok} pageSize={8} columns={[
              { key: 'pump_ref', label: 'Pump', render: r => <span className="mono">{r.pump_ref}</span> }, { key: 'date', label: 'Date' }, { key: 'kwh', label: 'kWh', num: true }, { key: 'run_minutes', label: 'Minutes', num: true }, { key: 'source', label: 'Source' }]} /></details>}
          </Card> : <Card><Empty icon="ingest" title="No file checked yet">Upload a CSV or try a sample. Rejected rows are listed with the rule they broke; nothing unvalidated reaches settlement.</Empty></Card>}
        </div>
        <div className="stack">
          <Card title="Connected sources" pad={false}>
            <ul className="conns">{CONNECTORS.map(([n, k, d, s, t]) => <li key={n}><span className={'dot ' + s} /><div><b>{n}</b><span>{d}</span><small>{s === 'live' ? 'Last sync ' + t : t}</small></div><Pill tone={s === 'live' ? 'ok' : 'sun'}>{s === 'live' ? 'Connected' : 'Pending'}</Pill></li>)}</ul>
          </Card>
          <Card title="Recent uploads" pad={false}>
            <ul className="hist">{hist.map((h, i) => <li key={i}><Icon name="ingest" /><div><b>{h.name}</b><span>{h.at}</span></div><span className="num">{num(h.ok)} ok{h.bad ? <em> · {h.bad} bad</em> : ''}</span></li>)}</ul>
          </Card>
          <Card title="Validation rules">
            <ul className="rules"><li>Pump ID format NU-DUDU-0000; date YYYY-MM-DD</li><li>kWh ≥ 0; run time 0–1,440 minutes</li><li>Implied power ≤ 130% of the pump's nameplate</li><li>No energy recorded with zero run time</li><li>Source must be a registered channel</li><li>Weekly totals reconciled with feeder and transformer meters</li></ul>
          </Card>
        </div>
      </div>
    </>
  );
}
