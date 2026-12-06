/* Neer-Urja reference API (no dependencies; Node 18+).
 *
 *   node api/server.js            -> http://localhost:8080  (serves the web app too)
 *   PORT=9000 node api/server.js
 *
 * The same engine that runs in the browser answers these calls. Contract: api/openapi.yaml.
 * Data: real block account and weather (data/real), simulated feeder, pumps and payments. Prototype only:
 * no authentication, nothing is stored beyond memory, no pump is switched by this server.
 */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const N = require('../core/engine.js'), MV = require('../core/mv.js');
const ROOT = path.join(__dirname, '..');
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/r2_results.json'), 'utf8'));
const WX = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/real/dudu_weather.json'), 'utf8'));
const FEEDER = 'DUDU-11KV-F07';
const BASEP = Object.assign({ etcOverride: R.profile.etcOverride, cropFracOverride: { summer: R.profile.summerShare } }, R.illustrative.params);
let RES = null; const engine = () => RES || (RES = N.run(BASEP));
let MVRUN = null; const mvRun = () => MVRUN || (MVRUN = MV.run({ weather: WX, treated: engine(), control: N.run(Object.assign({}, BASEP, R.illustrative.controlParams)) }));
const pumpRef = i => 'NU-DUDU-' + String(i).padStart(4, '0');
const SEASON = { rabi: 0, late: 1, summer: 2 };
const flexLog = [], readings = [];

// ---------- validation for logger / RMS uploads (also used by tests) ----------
const READING_FIELDS = ['pump_ref', 'feeder_ref', 'date', 'kwh', 'run_minutes', 'source', 'data_quality'];
const SOURCES = ['logger_gsm', 'pm_kusum_rms', 'smart_meter', 'manual_jal_sathi'];
function validateReading(x, kwRated) {
  const err = [];
  for (const f of READING_FIELDS) if (x[f] == null || x[f] === '') err.push(`${f} missing`);
  if (err.length) return err;
  if (!/^NU-[A-Z]+-\d{4}$/.test(x.pump_ref)) err.push('pump_ref must look like NU-DUDU-0010');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date) || isNaN(Date.parse(x.date))) err.push('date must be YYYY-MM-DD');
  const kwh = +x.kwh, mins = +x.run_minutes;
  if (!Number.isFinite(kwh) || kwh < 0) err.push('kwh must be a number >= 0');
  if (!Number.isFinite(mins) || mins < 0 || mins > 1440) err.push('run_minutes must be 0-1440');
  if (!SOURCES.includes(x.source)) err.push('source must be one of ' + SOURCES.join(', '));
  if (!['ok', 'gap', 'estimated'].includes(x.data_quality)) err.push('data_quality must be ok, gap or estimated');
  if (!err.length && mins > 0) {
    const kw = kwh / (mins / 60), rated = kwRated || 7.5;
    if (kw > rated * 1.3) err.push(`implied power ${kw.toFixed(1)} kW is above 130% of the ${rated} kW nameplate: check the logger`);
  }
  if (!err.length && mins === 0 && kwh > 0.2) err.push('kwh recorded with zero run time');
  return err;
}
function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/), head = lines.shift().split(',').map(s => s.trim());
  return lines.filter(Boolean).map(l => { const c = l.split(','); return Object.fromEntries(head.map((h, i) => [h, (c[i] || '').trim()])); });
}

// ---------- handlers ----------
function villages() {
  const r = engine();
  return r.population.villages.map((v, i) => {
    const iv = R.illustrative.villages[i];
    return { village_id: 'V' + String(i + 1).padStart(2, '0'), name: v.name, aquifer: v.hard ? 'hard rock' : 'alluvial', pumps: v.pumps.length, supply_group: 'G' + (v.block + 1),
      status: r.villageStatus[i], kappa: +r.alloc.kappa[i].toFixed(2), members: iv ? iv.part : null,
      stage_of_extraction_pct: iv ? { today: iv.soeToday, daytime_blocks: iv.soeTier0, neer_urja: iv.soeNeer } : null,
      allowance_use_pct_by_season: iv ? iv.budgetUse : null };
  });
}
function schedule(season) {
  const r = engine(), k = SEASON[season] != null ? SEASON[season] : 0, S = r.seasons[N.SEASONS[k].key], hh = h => String(h % 24).padStart(2, '0') + ':00';
  const groups = S.blocks.map((st, g) => ({ group: 'G' + (g + 1), supply: `${hh(st)}-${hh(st + 6)}`, villages: r.population.villages.filter(v => v.block === g).map(v => v.name) }));
  const part = r.seasons.rabi.neer.part, members = r.population.pumps.map((q, i) => part[i] ? i : -1).filter(i => i >= 0);
  const peak = season === 'summer' ? null : '07:00-10:00';
  return { feeder: FEEDER, season: N.SEASONS[k].key, tier0_daytime_blocks: groups,
    member_rule: { avoid: peak, prefer: '11:00-15:00 (spare solar)', weekly_water_allowance: 'see /api/villages', override: 'always allowed; forfeits that week\'s water payment only' },
    members: members.length, member_refs_sample: members.slice(0, 10).map(pumpRef),
    hourly_feeder_mw: { today: S.today.load ? Array.from(S.today.load.slice(24, 48), x => +(x / 1000).toFixed(3)) : undefined, neer_urja: S.neer.load ? Array.from(S.neer.load.slice(24, 48), x => +(x / 1000).toFixed(3)) : undefined } };
}
function flexRequest(body) {
  const err = [];
  const dir = body.direction || 'relief';
  if (!['relief', 'absorb'].includes(dir)) err.push('direction must be relief (cut load) or absorb (add load)');
  if (body.season && SEASON[body.season] == null) err.push('season must be rabi, late or summer');
  const start = body.start_hour != null ? +body.start_hour : (dir === 'relief' ? 7 : 11), hours = body.hours != null ? +body.hours : 3, kw = +body.request_kw;
  if (!Number.isFinite(kw) || kw <= 0 || kw > 5000) err.push('request_kw must be between 0 and 5000');
  if (!Number.isInteger(start) || start < 5 || start > 17) err.push('start_hour must be an integer 5-17');
  if (!Number.isInteger(hours) || hours < 1 || hours > 6) err.push('hours must be an integer 1-6');
  if (err.length) return { status: 400, body: { errors: err } };
  const ev = N.eventEnvelope(engine(), { direction: dir, season: body.season || 'rabi', start, hours, requestMW: kw / 1000 });
  const kWf = v => Math.round(v * 1000);
  const out = { request_id: 'FX-' + crypto.randomBytes(4).toString('hex').toUpperCase(), feeder: FEEDER, direction: dir, season: ev.season, interval: { start: `${String(ev.start).padStart(2, '0')}:00`, hours: ev.hours },
    requested_kw: kWf(ev.requestMW), accepted_kw: kWf(ev.acceptedMW), refused_kw: kWf(ev.refusedMW), members_could_provide_kw: kWf(ev.offeredMW), binding_constraint: ev.refusedMW > 1e-6 ? ev.binding : null,
    baseline: 'published Tier-0 daytime blocks for this feeder and day', expected_kwh: Math.round(ev.deliveredKwh), flex_price_inr_per_kwh: engine().parameters.flexPrice, indicative_payment_inr: Math.round(ev.payment),
    settlement: 'paid on verified kWh only (logger vs baseline), weekly', created_at: new Date().toISOString() };
  flexLog.push(out); return { status: 201, body: out };
}
function ingest(rows) {
  const r = engine(), kwOf = ref => { const i = +String(ref).slice(-4); return r.population.pumps[i] ? r.population.pumps[i].kw : undefined; };
  const accepted = [], rejected = [];
  rows.forEach((x, i) => { const e = validateReading(x, kwOf(x.pump_ref)); if (e.length) rejected.push({ row: i + 1, pump_ref: x.pump_ref || null, errors: e }); else accepted.push(x); });
  readings.push(...accepted);
  return { status: rejected.length && !accepted.length ? 422 : 200, body: { accepted: accepted.length, rejected: rejected.length, errors: rejected.slice(0, 50), stored_in_memory: readings.length } };
}
function settlements() {
  const s = mvRun().settlement;
  return { season: 'rabi (15 weeks, simulated)', rule: '80% weekly advance; season true-up to the lower confidence bound; override weeks forfeit; logger-gap weeks unpaid',
    totals: { members: s.members, water_payment_inr: Math.round(s.paidWater), flex_payment_inr: Math.round(s.paidFlex), verified_m3: Math.round(s.verifiedSaved), true_m3_simulated: Math.round(s.trueSaved), capture_rate: +s.captureRate.toFixed(3) },
    lines: s.seasonRows.slice(0, 200).map(x => ({ pump_ref: pumpRef(x.pump), village: x.village, weeks_paid: x.weeksPaid, advances_inr: Math.round(x.advances), verified_m3: Math.round(x.finalM3),
      season_total_inr: Math.round(x.finalPay), true_up_inr: Math.round(x.trueUp), baseline_flagged: x.flagged, simulated_true_m3: Math.round(x.trueM3) })) };
}

// ---------- HTTP ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.csv': 'text/csv; charset=utf-8', '.png': 'image/png', '.md': 'text/markdown; charset=utf-8', '.yaml': 'text/yaml; charset=utf-8' };
function send(res, status, body, type) {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body, null, 1);
  res.writeHead(status, { 'Content-Type': type || 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' });
  res.end(data);
}
function readBody(req) { return new Promise((ok, no) => { let b = ''; req.on('data', c => { b += c; if (b.length > 2e6) { no(new Error('body too large')); req.destroy(); } }); req.on('end', () => ok(b)); req.on('error', no); }); }

async function handle(req, res) {
  const u = new URL(req.url, 'http://x'), p = u.pathname;
  try {
    if (req.method === 'OPTIONS') return send(res, 204, '');
    if (p === '/api/health') return send(res, 200, { ok: true, engine: N.VERSION, results_generated: R.generated, feeder: FEEDER });
    if (p === '/api/block') return send(res, 200, { block: R.block, source: R.profile.source, weather_based_crop_water_need_mm_day: R.profile.etcOverride });
    if (p === '/api/villages') return send(res, 200, { feeder: FEEDER, villages: villages() });
    if (p === '/api/schedule') return send(res, 200, schedule(u.searchParams.get('season') || 'rabi'));
    if (p === '/api/flex/requests' && req.method === 'GET') return send(res, 200, { requests: flexLog });
    if (p === '/api/flex/requests' && req.method === 'POST') { let b; try { b = JSON.parse(await readBody(req) || '{}'); } catch (e) { return send(res, 400, { errors: ['body must be JSON'] }); } const r = flexRequest(b); return send(res, r.status, r.body); }
    if (p === '/api/meter-readings' && req.method === 'POST') {
      const raw = await readBody(req), ct = req.headers['content-type'] || '';
      let rows; try { rows = ct.includes('csv') ? parseCsv(raw) : JSON.parse(raw); } catch (e) { return send(res, 400, { errors: ['body must be CSV (text/csv) or a JSON array'] }); }
      if (!Array.isArray(rows)) return send(res, 400, { errors: ['expected an array of readings'] });
      const r = ingest(rows); return send(res, r.status, r.body);
    }
    if (p === '/api/settlements') return send(res, 200, settlements());
    if (p === '/api/settlements.csv') return send(res, 200, MV.dbtCsv(mvRun().settlement), 'text/csv; charset=utf-8');
    if (p.startsWith('/api/')) return send(res, 404, { errors: ['no such endpoint; see api/openapi.yaml'] });
    // static files (the web app)
    const f = path.normalize(path.join(ROOT, decodeURIComponent(p === '/' ? '/index.html' : p)));
    if (!f.startsWith(ROOT) || /[\\/]\.|node_modules/.test(f.slice(ROOT.length))) return send(res, 403, 'forbidden', 'text/plain');
    fs.readFile(f, (e, d) => e ? send(res, 404, 'not found', 'text/plain') : send(res, 200, d, TYPES[path.extname(f)] || 'application/octet-stream'));
  } catch (e) { send(res, 500, { errors: [String(e.message || e)] }); }
}

if (require.main === module) {
  const port = +process.env.PORT || 8080;
  http.createServer(handle).listen(port, () => console.log(`Neer-Urja prototype on http://localhost:${port}  (API under /api, contract in api/openapi.yaml)`));
}
module.exports = { handle, validateReading, parseCsv, flexRequest, ingest, schedule, villages, settlements };
