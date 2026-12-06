// node tests/test_r2.cjs : Round 2 checks. Real-data pipeline, calibration, planner rule, measurement and
// verification (M&V), settlement, DBT file, ingest validation and the API. Each test checks a property the
// submission relies on, not a number the code imposes. Exit code 1 on the first failure.
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..');
const N = require('../core/engine.js'), MV = require('../core/mv.js'), RD = require('../core/realdata.js');
const API = require('../api/server.js');
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/r2_results.json'), 'utf8'));
const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/real/dudu_weather.json'), 'utf8'));
const PROF = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/real/dudu_profile.json'), 'utf8'));
let passed = 0;
const pending = [];
const test = (name, fn) => { const r = fn(); if (r && r.then) pending.push(r.then(() => { passed++; console.log('ok', name); })); else { passed++; console.log('ok', name); } };
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, msg || `${a} vs ${b} (tol ${tol})`);

const BASEP = Object.assign({ etcOverride: R.profile.etcOverride, cropFracOverride: { summer: R.profile.summerShare } }, R.illustrative.params);
const CTRLP = Object.assign({}, BASEP, R.illustrative.controlParams);
const T = N.run(BASEP), C = N.run(CTRLP);
const mvRun = opt => MV.run({ treated: T, control: C, weather: W, options: opt || {} });
const M0 = mvRun();

// ---------- real data ----------
const csv = fs.readFileSync(path.join(ROOT, 'data/real/rajasthan_blocks_gwra2023.csv'), 'utf8').trim().split(/\r?\n/);
const head = csv[0].split(','), rows = csv.slice(1).map(l => { const c = l.split(','); return Object.fromEntries(head.map((h, i) => [h, isNaN(+c[i]) || c[i] === '' ? c[i] : +c[i]])); });

test('CGWB parse: Dudu block matches the published annexure and every row is internally consistent', () => {
  assert.ok(rows.length >= 280, 'most assessment units parsed');
  const d = rows.find(r => /\bDUDU$/i.test(String(r.name)));
  assert.ok(d, 'Dudu row present');
  close(d.stage_pct, 148.63, 0.01); close(d.total_extraction_ham, 8325.3, 0.1); close(d.extractable_ham, 5601.5, 0.1); close(d.total_recharge_ham, 6223.9, 0.1);
  let bad = 0;
  rows.forEach(r => {
    if (!(r.extractable_ham > 0)) return;
    if (Math.abs(r.total_extraction_ham / r.extractable_ham * 100 - r.stage_pct) > 0.6) bad++;                       // stage = extraction / extractable
    if (Math.abs(r.extr_irrigation_ham + r.extr_industrial_ham + r.extr_domestic_ham - r.total_extraction_ham) > 1.5) bad++; // parts add up
  });
  assert.ok(bad <= 3, `${bad} inconsistent rows`);
});

test('FAO-56 crop water need from NASA POWER is physically plausible and seasonal', () => {
  const et0 = W.daily.map(d => d.et0);
  assert.ok(Math.min(...et0) > 0.5 && Math.max(...et0) < 18, 'daily ET0 within 0.5-18 mm (late-May 2024 heatwave reached 47.9 C)');
  const mon = m => { const xs = W.daily.filter(d => d.date.slice(5, 7) === m).map(d => d.et0); return xs.reduce((a, b) => a + b, 0) / xs.length; };
  assert.ok(mon('05') > 2 * mon('01'), 'May ET0 more than twice January');
  const w = W.representativeWeeks;
  assert.ok(w.rabi.meanEtc > 2 && w.rabi.meanEtc < 4.5 && w.summer.meanEtc > 6 && w.summer.meanEtc < 11);
  const s = W.sunHourly.May, peak = s.indexOf(Math.max(...s));
  assert.ok(peak >= 11 && peak <= 13, 'solar peak at midday');
});

test('calibration: modelled stage of extraction today reproduces Dudu\'s 148.63%', () => {
  const st = RD.stageToday(N, { etcOverride: PROF.etcOverride, rechargeScale: PROF.rechargeScale });
  close(st, 1.4863, 0.005);
  assert.ok(PROF.rechargeScale > 0.5 && PROF.rechargeScale < 2);
});

test('R1 behaviour is unchanged when no R2 override is given', () => {
  const r = N.run({});
  close(r.econ.netVsStagger, 223197, 1, 'R1 headline water saving');
  assert.equal(N.etcOf(N.params({}), N.SEASONS[0]), N.SEASONS[0].etc);
});

test('planner tolerance: gives up at most 10% of water and never pays members less', () => {
  const strict = N.plan(Object.assign({}, BASEP, { waterTol: 0 })), tol = N.plan(Object.assign({}, BASEP, { waterTol: 0.1 }));
  assert.ok(strict.best && tol.best, 'both plans feasible');
  assert.ok(tol.best.netVsStagger >= strict.best.netVsStagger * 0.9 - 1e-6, 'water within tolerance');
  assert.ok(tol.best.farmerNet >= strict.best.farmerNet - 1e-6, 'members not worse off');
});

// ---------- M&V ----------
test('M&V: with no true effect the trial says "it worked" about 5% of the time or less', () => {
  const pw = MV.power({ effects: [0], reps: 1500, feeders: [2, 4, 6] });
  pw.forEach(row => assert.ok(row.power[0] <= 0.075, `false positive ${row.power[0]} at ${row.feeders} feeders`));
});

test('M&V: power rises with feeders and effect size', () => {
  const pw = MV.power({ effects: [0.1, 0.2], reps: 1000 });
  for (let i = 1; i < pw.length; i++) assert.ok(pw[i].power[0.2] >= pw[i - 1].power[0.2] - 0.02);
  pw.forEach(row => assert.ok(row.power[0.2] >= row.power[0.1] - 0.02));
});

test('settlement: nothing is paid for override or missing-data weeks', () => {
  M0.settlement.lines.forEach(l => { if (l.override || l.gap) assert.equal(l.water, 0); });
  assert.ok(M0.settlement.lines.some(l => l.override) && M0.settlement.lines.some(l => l.gap), 'both cases occur');
});

test('settlement: advances + true-up = season total, never negative, paid at the lower bound', () => {
  let tot = 0;
  M0.settlement.seasonRows.forEach(x => { close(x.advances + x.trueUp, x.finalPay, 1e-6); assert.ok(x.finalPay >= 0 && x.finalM3 >= 0); tot += x.finalPay; });
  close(tot, M0.settlement.paidWater, 1e-6);
  assert.ok(M0.settlement.verifiedSaved <= M0.settlement.trueSaved * 1.35, 'verified saving not wildly above truth');
});

test('DBT file: totals by payer equal the settlement, IDs are pseudonymous', () => {
  const lines = MV.dbtCsv(M0.settlement).trim().split(/\r?\n/), hdr = lines[0].split(',');
  assert.deepEqual(hdr.slice(0, 5), ['beneficiary_ref', 'village', 'payer', 'scheme_head', 'amount_inr']);
  let state = 0, discom = 0;
  lines.slice(1).forEach(l => { const c = l.split(','); assert.match(c[0], /^NU-DUDU-\d{4}$/); (c[2].startsWith('State') ? (state += +c[4]) : (discom += +c[4])); });
  close(state, M0.settlement.paidWater, M0.settlement.members, 'state total (rounding per line)');
  close(discom, M0.settlement.paidFlex, M0.settlement.members + 1, 'DISCOM total');
});

test('gaming: own metered baseline removes most of the village-average windfall', () => {
  assert.ok(M0.gaming.windfallNaive > 0);
  assert.ok(M0.gaming.windfallOurs < 0.1 * M0.gaming.windfallNaive, `${M0.gaming.windfallOurs} vs ${M0.gaming.windfallNaive}`);
});

test('gaming: peer screening flags inflated baselines and cuts what inflators are paid', () => {
  const opt = { inflators: 0.5, inflateBy: 0.5, seed: 11 };
  const on = mvRun(opt), off = mvRun(Object.assign({}, opt, { flagRatio: Infinity }));
  assert.ok(on.gaming.caught > 0, 'some inflators caught');
  assert.ok(on.gaming.inflPaid < off.gaming.inflPaid, 'screening reduces payment to inflators');
  assert.ok(on.gaming.falseFlags <= Math.max(2, 0.1 * on.gaming.honest), 'few honest farmers flagged');
});

test('M&V is deterministic for a given seed', () => {
  const a = mvRun({ seed: 21 }), b = mvRun({ seed: 21 });
  assert.equal(a.settlement.paidWater, b.settlement.paidWater);
  assert.deepEqual(a.accuracy, b.accuracy);
});

// ---------- interfaces ----------
test('ingest: the published sample file passes and bad rows are rejected with reasons', () => {
  const sample = API.parseCsv(fs.readFileSync(path.join(ROOT, 'data/sample/pump_logs_sample.csv'), 'utf8'));
  assert.ok(sample.length > 100);
  sample.forEach(x => assert.deepEqual(API.validateReading(x, 7.5), []));
  const good = sample[0];
  const cases = [[{ date: '2024-13-40' }, /date/], [{ source: 'whatsapp' }, /source/], [{ kwh: '-1' }, /kwh/], [{ kwh: '40', run_minutes: '60' }, /nameplate/], [{ run_minutes: '0', kwh: '3' }, /zero run time/], [{ pump_ref: 'X1' }, /pump_ref/]];
  cases.forEach(([chg, re]) => { const e = API.validateReading(Object.assign({}, good, chg), 7.5); assert.ok(e.some(m => re.test(m)), JSON.stringify(chg) + ' -> ' + e.join('; ')); });
  const res = API.ingest([good, Object.assign({}, good, { source: 'x' })]);
  assert.equal(res.body.accepted, 1); assert.equal(res.body.rejected, 1);
});

test('flex request: accepted + refused = request, refusals carry a reason, bad input is a 400', () => {
  for (const [dir, kw] of [['relief', 50], ['relief', 400], ['absorb', 100]]) {
    const r = API.flexRequest({ direction: dir, request_kw: kw });
    assert.equal(r.status, 201);
    close(r.body.accepted_kw + r.body.refused_kw, kw, 1.01);
    assert.ok(r.body.accepted_kw <= r.body.members_could_provide_kw + 1);
    if (r.body.refused_kw > 0) assert.ok(r.body.binding_constraint);
  }
  assert.equal(API.flexRequest({ direction: 'up', request_kw: 0 }).status, 400);
  const sc = API.schedule('rabi');
  assert.equal(sc.tier0_daytime_blocks.length, 3);
  assert.equal(sc.tier0_daytime_blocks.flatMap(g => g.villages).length, 12);
});

test('HTTP API: health, villages, settlements CSV, 404 and path traversal', () => new Promise((ok, fail) => {
  const srv = http.createServer(API.handle).listen(0, async () => {
    const port = srv.address().port, get = p => new Promise((res, rej) => http.get({ port, path: p }, r => { let b = ''; r.on('data', c => b += c); r.on('end', () => res({ s: r.statusCode, b, t: r.headers['content-type'] })); }).on('error', rej));
    try {
      const h = await get('/api/health'); assert.equal(h.s, 200); assert.equal(JSON.parse(h.b).ok, true);
      const v = await get('/api/villages'); assert.equal(JSON.parse(v.b).villages.length, 12);
      const c = await get('/api/settlements.csv'); assert.equal(c.s, 200); assert.match(c.t, /csv/); assert.match(c.b, /^beneficiary_ref,/);
      assert.equal((await get('/api/nope')).s, 404);
      assert.notEqual((await get('/..%2f..%2fWindows%2fwin.ini')).s, 200);
      assert.equal((await get('/')).s, 200);
      srv.close(); ok();
    } catch (e) { srv.close(); fail(e); }
  });
}));

Promise.all(pending).then(() => console.log(`\nAll ${passed} Round 2 tests passed.`)).catch(e => { console.error(e); process.exit(1); });
