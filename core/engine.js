/* Neer-Urja feeder twin v2: an hourly planning simulator for one synthetic Rajasthan farm feeder.
   What it is: a reproducible scenario model built from published data and labelled assumptions (ASSUMPTIONS.md).
   It is not field-calibrated. Repairs over v1, from two independent red-team reviews:
   - Water budgets come from a separate hydrology model (recharge, natural discharge, a domestic reserve, the unit's
     other connections, a glide path). The pool is shared by crop duty at reference ET and a standard efficiency, the
     way Indian irrigation allocates water. Heat changes crop demand, never the allowance.
   - Finite tanks with a dawn deadline and booster energy; an individual crop-service floor; village caps that count
     nonparticipants; a soft cap that participants can override (they forfeit the bonus).
   - Three representative weeks (January rabi, March late rabi, May summer) with Rajasthan's winter-morning peak.
     Flood, sprinkler and drip with season-specific noon losses. Farm sizes nearer Rajasthan holdings.
   - Two explicit levers where caps alone cannot work: laser levelling for flood farms that join, and a crop-shift
     track for villages whose allowance cannot cover crop need.
   - Flexibility is a defined event product measured against the published Tier-0 block schedule: baseline, request,
     offer, acceptance, delivery. Regulatory value depends on the financial year and an explicit DISCOM shortfall.
   - Programme capex and opex are costed. The comparator is an optimised staggered daytime roster (Tier 0).
   ponytail: greedy hour-by-hour dispatch, not an optimal MILP. Swap in HiGHS/OR-Tools once real RMS data exists. */
(function (root) {
  'use strict';
  const H = 168, D = 7, NV = 12, VERSION = 'neer-urja-core 3.0';
  const NAMES = ['Bhojpura', 'Kheri Kalan', 'Ratanpura', 'Sanwarda', 'Dhani Meenan', 'Kalyanpura', 'Mokhampura', 'Jharnawas', 'Piplu', 'Govindpura', 'Sirsi Khurd', 'Nayagaon'];
  const BLOCKS = [[22, 6], [4, 6], [10, 6]];   // today's 6 h rotating roster: night, dawn, day (illustrative)
  const mid = a => (a[0] + a[1]) / 2;
  // Representative irrigation weeks. etc = crop evapotranspiration range (mm/day); cropFrac = share of farms that
  // irrigate in the season; critFrac = share of cropped farms in a moisture-critical stage (phenology proxy);
  // revHa = gross crop revenue per ha attributable to the season (assumption); ky = FAO yield response factor;
  // wheat = the season's crop can switch to mustard or gram on the crop-shift track.
  const SEASONS = [
    { key: 'rabi', name: 'Rabi', month: 'January', crop: 'wheat and mustard', weeks: 10, etc: [2.4, 3.2], cropFrac: 1.0, critFrac: 0.35, phase: 0.0, revHa: 55000, ky: 1.05, morningPeak: true, wheat: true },
    { key: 'late', name: 'Late rabi', month: 'March', crop: 'wheat at grain fill', weeks: 8, etc: [3.8, 4.6], cropFrac: 0.9, critFrac: 0.5, phase: 0.35, revHa: 55000, ky: 1.05, morningPeak: true, wheat: true },
    { key: 'summer', name: 'Summer', month: 'May', crop: 'vegetables and fodder', weeks: 10, etc: [4.8, 5.6], cropFrac: 0.5, critFrac: 0.3, phase: 0.7, revHa: 60000, ky: 1.1, morningPeak: false, wheat: false }
  ];
  const WEEKS = SEASONS.reduce((a, s) => a + s.weeks, 0);
  // Field-application efficiency at the hour of pumping, by method and season (rabi, late, summer). Noon = 11:00-16:00,
  // shoulder = 09:00-11:00 and 16:00-17:00. Assumptions; the summer flood value follows an arid-climate timing study.
  const LOSS = { flood: { noon: [0.96, 0.93, 0.87], sh: [0.99, 0.97, 0.95] }, sprinkler: { noon: [0.93, 0.88, 0.80], sh: [0.97, 0.94, 0.90] }, drip: { noon: [0.99, 0.98, 0.97], sh: [1, 0.99, 0.99] } };
  const IRR_EFF = { flood: 0.62, sprinkler: 0.75, drip: 0.85 }, PRESSURE = { flood: 0, sprinkler: 20, drip: 10 };
  const STD_EFF = 0.75;       // allocation assumes sprinkler-standard efficiency (duty), not the farm's own method
  const LEVEL_EFF = 0.72;     // flood after laser levelling: 15-30% less water in South Asian trials (low end used)
  const SHIFT_ETC = 0.7;      // mustard or gram instead of wheat: crop water about 30% lower (assumption)
  // Rajasthan GWRA 2025: recharge 12.87 BCM, extraction 17.10 BCM at a 147.11% stage, so extractable = 11.62 BCM.
  const ND = 1 - (17.10 / 1.4711) / 12.87;
  const FY = { '2026-27': { pct: 0.0025, penalty: false, n: 0 }, '2027-28': { pct: 0.01, penalty: true, n: 1 }, '2028-29': { pct: 0.015, penalty: true, n: 2 }, '2029-30': { pct: 0.02, penalty: true, n: 3 } };
  const RS_PER_MW = 0.20e7;   // RERC DF/DSM 2026: Rs 0.20 crore per MW of shortfall (penalty) or excess (incentive)
  const BOOST = 0.002725 * 10 / 0.5;   // kWh per m3 to lift pond water to the field at dawn (10 m, 50% efficient)

  const DEFAULTS = {
    pumps: 240, hardRock: 0.33, storage: 0.35, heat: 0, feederCap: 0.6, seed: 11, flexPrice: 3.5, bonus: 2.0,
    // R2 real-data hooks: rechargeScale multiplies village recharge (calibrated to a real CGWB block); etcOverride
    // replaces a season's crop water need range [lo, hi] mm/day (from real weather). Defaults reproduce R1 exactly.
    rechargeScale: 1, etcOverride: null, cropFracOverride: null,
    // water allocation
    rechargeCase: 'mid', allocYear: 1, glideStart: 1.40, glideYears: 5, otherShare: 0.4, returnFlow: 0.10, dayRebound: 1.08,
    // habitual over-irrigation range (farm draws uniformly in [overLo, overHi]); blockPeakPenalty (Rs/kWh) makes the
    // DISCOM's own block plan also avoid the winter-morning peak; discomFloor = share of the DISCOM's gross gain it
    // must pay into the programme (R2 red-team revisions; defaults reproduce R1).
    overLo: 1.2, overHi: 1.55, blockPeakPenalty: 0, discomFloor: 0,
    meterSd: 0.07, meterMargin: 0.05, compliance: 0.9, eligibleCover: 1.0, kappaMin: 1.10, onRamp: true, cropShift: 0,
    // enrolment: 'village' = gram-sabha group contract with individual opt-out; 'individual' = PBPK-style sign-up
    enrolMode: 'village', enrolCentre: 150, enrolScale: 80, maxEnrol: 0.6, optOut: 0.1,
    // flexibility product (standard window = Tuesday winter-morning peak)
    eventDay: 1, eventStart: 7, eventHours: 3, onlineProb: 0.92, respProb: 0.95, reboundHours: 48,
    // regulation and finance
    fy: '2027-28', peak2025: 19165, peakGrowth: 0.045, otherPortfolioMW: 100, countIncentive: false, regShare: 0,
    waterFund: 1.0, publicCapPer: 12000, discomShare: 0.2, surplusPrice: 0.6, tdLoss: 0.12, tariffRev: 0.6, curtailCredit: 0.5,
    // programme, farmer and public costs (Rs)
    capexPump: 6000, capexLife: 7, rate: 0.10, calibPump: 400, ivrMin: 0.6, jalSathiPumps: 100, jalSathiCost: 84000,
    platformPump: 150, verifyFeeder: 75000, aggMargin: 0.10, farmerCost: 500, tankOM: 1500, levelCost: 500, shiftPay: 8000, shiftRevLoss: 8000
  };
  const LIM = { rechargeScale: [0.2, 3], pumps: [60, 1200], hardRock: [0, 1], storage: [0, 1], heat: [0, 8], feederCap: [0.3, 1], flexPrice: [0, 6], bonus: [0, 8],
    allocYear: [1, 10], glideStart: [1, 2], glideYears: [2, 10], otherShare: [0, 0.8], returnFlow: [0, 0.5], dayRebound: [1, 1.5], meterSd: [0, 0.3], meterMargin: [0, 0.5], compliance: [0, 1], eligibleCover: [0.5, 1.5], kappaMin: [0, 2], cropShift: [0, 1],
    enrolCentre: [-1000, 2000], enrolScale: [10, 1000], maxEnrol: [0, 1], optOut: [0, 1],
    eventDay: [0, 6], eventStart: [5, 17], eventHours: [1, 6], onlineProb: [0, 1], respProb: [0, 1], reboundHours: [6, 96],
    peak2025: [1000, 60000], peakGrowth: [0, 0.2], otherPortfolioMW: [0, 2000], regShare: [0, 1], waterFund: [0, 1], publicCapPer: [0, 1e6], discomShare: [0, 1], surplusPrice: [0, 6], tdLoss: [0, 0.4], tariffRev: [0, 6], curtailCredit: [0, 1],
    capexPump: [0, 100000], capexLife: [1, 20], rate: [0, 0.3], calibPump: [0, 20000], ivrMin: [0, 10], jalSathiPumps: [10, 1000], jalSathiCost: [0, 1e6],
    platformPump: [0, 5000], verifyFeeder: [0, 1e7], aggMargin: [0, 1], farmerCost: [0, 50000], tankOM: [0, 50000], levelCost: [0, 20000], shiftPay: [0, 100000], shiftRevLoss: [0, 100000], seed: [0, 1e9] };

  function rng(seed) {
    let s = seed >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
  const sigmoid = x => 1 / (1 + Math.exp(-x));
  const sum = (a, f) => { let s = 0; for (let i = 0; i < a.length; i++) s += f ? f(a[i], i) : a[i]; return s; };
  const quantile = (xs, q) => { const a = xs.filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return NaN; const i = (a.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };

  function params(input) {
    const p = Object.assign({}, DEFAULTS, input || {});
    for (const k in LIM) { const v = Number(p[k]); if (!Number.isFinite(v)) throw new Error('Invalid ' + k); p[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], v)); }
    for (const k of ['pumps', 'allocYear', 'glideYears', 'eventDay', 'eventStart', 'eventHours', 'seed']) p[k] = Math.round(p[k]);
    if (p.eventStart + p.eventHours > 18) p.eventHours = 18 - p.eventStart;
    if (!FY[p.fy]) throw new Error('Invalid fy');
    if (!['lo', 'mid', 'hi'].includes(p.rechargeCase)) throw new Error('Invalid rechargeCase');
    if (!['village', 'individual'].includes(p.enrolMode)) throw new Error('Invalid enrolMode');
    if (p.etcOverride != null) { if (typeof p.etcOverride !== 'object') throw new Error('Invalid etcOverride'); for (const k in p.etcOverride) { const a = p.etcOverride[k]; if (!Array.isArray(a) || a.length !== 2 || !a.every(x => Number.isFinite(x) && x > 0 && x < 20) || a[0] > a[1]) throw new Error('Invalid etcOverride.' + k); } }
    if (p.cropFracOverride != null) { if (typeof p.cropFracOverride !== 'object') throw new Error('Invalid cropFracOverride'); for (const k in p.cropFracOverride) { const v = p.cropFracOverride[k]; if (!Number.isFinite(v) || v < 0 || v > 1) throw new Error('Invalid cropFracOverride.' + k); } }
    p.countIncentive = !!p.countIncentive; p.onRamp = p.onRamp !== false && p.onRamp !== 'false';
    return p;
  }

  // Hourly DISCOM signal for one season: marginal purchase price (Rs/kWh), surplus-solar flag, CO2 factor (kg/kWh).
  // Rabi weeks carry Rajasthan's winter-morning, agriculture-driven peak (07-10); summer carries an evening peak.
  // Day 2 is cloudy. Prices are planning assumptions, not a DISCOM's merit order.
  function gridSignal(p, k) {
    const sig = [], cc = p.curtailCredit, sp = p.surplusPrice, morning = SEASONS[k || 0].morningPeak;
    for (let h = 0; h < H; h++) {
      const d = Math.floor(h / 24), hod = h % 24, cloudy = d === 2;
      let price, ef, surplus = false, zone;
      if (morning && hod >= 7 && hod < 10) { price = 8.0; ef = 0.9; zone = 'peak'; }
      else if (hod >= 18 && hod < 22) { price = morning ? 6.5 : 9.5; ef = 0.88; zone = morning ? 'evening' : 'peak'; }
      else if (hod >= 10 && hod < 15 && !(cloudy && (hod < 11 || hod >= 13))) { price = cloudy ? 3.2 : sp; ef = cloudy ? 0.45 : 0.71 * (1 - cc); surplus = true; zone = 'surplus'; }
      else if (hod >= 22 || hod < 5) { price = 4.2; ef = 0.9; zone = 'night'; }
      else if (hod >= 8 && hod < 18) { price = 4.8; ef = 0.62; zone = 'day'; }
      else { price = 5.0; ef = 0.85; zone = 'shoulder'; }
      sig.push({ h, d, hod, price, ef, surplus, zone, cloudy });
    }
    return sig;
  }

  function population(p) {
    const r = rng(p.seed);
    const nHard = Math.round(NV * p.hardRock);
    const villages = [];
    for (let v = 0; v < NV; v++) { const hard = v >= NV - nHard; villages.push({ id: v, name: NAMES[v], hard, depth: hard ? 42 + r() * 20 : 11 + r() * 13, block: v % 3, pumps: [] }); }
    const pumps = [];
    for (let i = 0; i < p.pumps; i++) {
      const v = villages[i % NV];
      const u = r(), kw = u < 0.35 ? 3.7 : u < 0.85 ? 5.6 : 7.5;
      const eff = 0.36 + r() * 0.14, lift = v.depth + 6 + r() * 6;
      const area = Math.max(0.5, Math.exp(Math.log(1.5) + 0.45 * gauss(r))) * (v.hard ? 0.7 : 1);
      // A fixed number of draws per pump, so changing one share never reshuffles the other attributes.
      const us = r(), ut = r(), uc = r(), um = r(), etcF = r(), sowU = r(), cropU = r(), trust = r(), over = p.overLo + r() * (p.overHi - p.overLo);
      const meterErr = gauss(r) * p.meterSd, online = r() < p.onlineProb, respond = r(), ovU = [r(), r(), r()], shiftU = r();
      const storage = us < p.storage;
      // Small HDPE/ferrocement tank (under a day of water) or a lined farm pond (Khet Talai minimum 400 m3).
      const tankCap = storage ? (ut < 0.3 ? 30 + uc * 30 : 400 + uc * 400) : 0;
      const method = storage ? (um < 0.35 ? 'drip' : um < 0.7 ? 'sprinkler' : 'flood') : (um < 0.06 ? 'drip' : um < 0.46 ? 'sprinkler' : 'flood');
      const head = lift + PRESSURE[method], cf = eff / (0.002725 * head);   // m3 per kWh (pump physics)
      pumps.push({ id: i, v: v.id, hard: v.hard, kw, eff, head, cf, flow: kw * cf, area, small: area < 2, storage, tankCap, method, irrEff: IRR_EFF[method],
        type: storage ? 'tank' : 'direct', etcF, sowU, cropU, trust, over, meterErr, online, respond, ovU, shiftU });
      v.pumps.push(i);
    }
    return { villages, pumps };
  }

  // Gross daily water need of one farm in one season. o.shift = crop switched off wheat; efficiency from q.irrEff.
  function farmNeed(q, s, p, o) {
    const cropped = q.cropU < cropFracOf(p, s);
    const E = etcOf(p, s), etc = (E[0] + q.etcF * (E[1] - E[0])) * (1 + 0.035 * p.heat) * (o && o.shift && s.wheat ? SHIFT_ETC : 1);
    return { cropped, need: cropped ? q.area * 10 * etc / q.irrEff : 0, crit: cropped && ((q.sowU + s.phase) % 1) < s.critFrac };
  }

  // Crop water need range for a season: real-weather override if given, else the R1 assumption.
  function etcOf(p, s) { return (p.etcOverride && p.etcOverride[s.key]) || s.etc; }
  // Share of farms that irrigate in a season: data-informed override if given, else the R1 assumption.
  function cropFracOf(p, s) { const o = p.cropFracOverride; return o && o[s.key] != null ? o[s.key] : s.cropFrac; }

  function glide(p) { return p.allocYear >= p.glideYears ? 1 : p.glideStart - (p.glideStart - 1) * (p.allocYear - 1) / (p.glideYears - 1); }

  // Independent hydrology. Each village is an accounting unit for its share of the aquifer.
  // EGR = recharge x (1 - natural discharge). Domestic and livestock water is reserved first. The rest is the
  // sustainable irrigation pool for the feeder's pumps and the unit's other connections.
  function hydrology(p, pop) {
    const r = rng((p.seed * 7919 + 101) >>> 0), scale = p.pumps / 240;
    return pop.villages.map(v => {
      const A = (v.hard ? 800 + r() * 250 : 900 + r() * 250) * scale;    // ha of aquifer unit (scales with feeder size)
      const rMid = (v.hard ? 26 : 42) * p.rechargeScale * (0.9 + r() * 0.2);              // recharge, mm/yr
      const people = (1800 + r() * 1400) * scale;
      const qOther = (v.hard ? 9000 : 15000) * (0.9 + r() * 0.2);       // m3/yr per other connection (assumption)
      const nF = v.pumps.length, nOther = Math.round(nF * p.otherShare / (1 - p.otherShare));
      const dom = people * 70 * 365 / 1000;                               // 70 L/person/day incl. livestock
      const cases = {};
      for (const [k, f] of [['lo', 0.75], ['mid', 1], ['hi', 1.3]]) { const R = A * rMid * f * 10, EGR = R * (1 - ND); cases[k] = { R, EGR, pool: Math.max(0, EGR - dom) }; }
      return { id: v.id, A, rMid, people, dom, nF, nOther, qOther, otherUse: nOther * qOther, cases, sy: v.hard ? [0.01, 0.03] : [0.08, 0.16],
        boundary: v.hard ? 'Village: compartmentalised hard-rock aquifer' : 'Village share of a connected alluvial aquifer' };
    });
  }

  // Allocation by crop duty. Each connection's claim = its declared crops' reference need at a standard efficiency
  // (fixed constants: no heat, not the farm's own method). The unit's other connections claim the feeder average.
  // kappa = programme pool x glide factor / total claim: the share of standard crop need the allowance covers.
  // Villages with kappa below kappaMin cannot protect both crops and aquifer with a cap, so they go on the crop-shift
  // track; with cropShift > 0, a share of their farms moves rabi wheat to mustard or gram and kappa is recomputed.
  function allocate(p, pop, hyd) {
    const G = glide(p);
    const claim = (q, shift) => SEASONS.map(s => q.cropU < cropFracOf(p, s) ? q.area * 10 * mid(etcOf(p, s)) * (shift && s.wheat ? SHIFT_ETC : 1) * 7 / STD_EFF : 0);
    const kap = (v, shifted) => { const ids = pop.villages[v].pumps; const W = sum(ids, i => sum(SEASONS, (s, k) => s.weeks * claim(pop.pumps[i], shifted[i])[k])); const u = hyd[v]; return W > 0 ? u.cases[p.rechargeCase].pool * G / (W * (1 + u.nOther / u.nF)) : 0; };
    const none = pop.pumps.map(() => false);
    const kappa0 = pop.villages.map(v => kap(v.id, none));
    const shifted = pop.pumps.map(q => p.cropShift > 0 && kappa0[q.v] < p.kappaMin && q.shiftU < p.cropShift);
    const kappa = pop.villages.map(v => kap(v.id, shifted));
    const track = kappa.map(k => k >= p.kappaMin ? 'tier1' : 'cropShift');
    const capW = SEASONS.map((s, k) => pop.pumps.map(q => kappa[q.v] * claim(q, shifted[q.id])[k]));
    return { G, kappa0, kappa, track, shifted, capW };
  }

  function lossAt(q, hod, mode, k) {
    if (mode === 'refill') return 1;
    if (mode === 'base' && q.storage) return 0.99;           // tank owners can route daytime pumping through the tank
    const L = LOSS[q.method];
    return hod >= 11 && hod < 16 ? L.noon[k] : (hod >= 9 && hod < 11) || hod === 16 ? L.sh[k] : 1;
  }

  function blankSim(n) { return { run: Array.from({ length: n }, () => new Float64Array(H)), state: new Uint8Array(n * H), purpose: new Uint8Array(n * H), deliv: Array.from({ length: n }, () => new Float64Array(D)), reqH: new Float64Array(n), boost: new Float64Array(H), boostN: new Float64Array(n) }; }

  function simToday(p, ctx, k, farm) {
    const { pop } = ctx, sig = ctx.sig[k], out = blankSim(pop.pumps.length);
    pop.pumps.forEach((q, i) => {
      const need = farm[i].need; if (!need) return;
      const [start, len] = BLOCKS[pop.villages[q.v].block];
      for (let d = 0; d < D; d++) {
        let hrs = Math.min(len, need * q.over / q.flow); out.reqH[i] += hrs;
        for (let j = 0; j < len && hrs > 1e-9; j++) {
          const h = (d * 24 + start + j) % H, x = Math.min(1, hrs);
          out.run[i][h] = x; out.state[i * H + h] = sig[h].surplus ? 2 : 1; out.deliv[i][Math.floor(h / 24)] += x * q.flow * lossAt(q, h % 24, 'base', k); hrs -= x;
        }
      }
    });
    return out;
  }

  // Tier 0, the strongest no-incentive alternative: the DISCOM staggers village-group supply blocks (6 h within
  // 06-18) to minimise its purchase cost without overloading the feeder. Feeder-segment switching only: no per-pump
  // control, caps or payments. Neer-Urja's nonparticipants stay on these blocks, so they also define the baseline.
  function staggerBlocks(p, ctx, k, farm) {
    const { pop } = ctx, sig = ctx.sig[k], starts = [6, 7, 8, 9, 10, 11, 12], capKW = ctx.capKW;
    const prof = [0, 1, 2].map(g => starts.map(st => { const L = new Float64Array(24); pop.pumps.forEach((q, i) => { if (pop.villages[q.v].block !== g || !farm[i].need) return; let hrs = Math.min(6, farm[i].need * q.over * p.dayRebound / q.flow); for (let j = 0; j < 6 && hrs > 1e-9; j++) { const x = Math.min(1, hrs); L[st + j] += x * q.kw; hrs -= x; } }); return L; }));
    let best = null;
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) for (let c = 0; c < 7; c++) {
      let cost = 0;
      for (let hod = 0; hod < 24; hod++) { const l = prof[0][a][hod] + prof[1][b][hod] + prof[2][c][hod]; cost += Math.min(l, capKW) * sig[24 + hod].price + Math.max(0, l - capKW) * 50 + (SEASONS[k].morningPeak && hod >= 7 && hod < 10 ? p.blockPeakPenalty * l : 0); }
      if (!best || cost < best.cost - 1e-9) best = { cost, s: [starts[a], starts[b], starts[c]] };
    }
    return best.s;
  }

  function runBlocks(p, ctx, k, farm, out, load, who) {
    const { pop } = ctx, st = ctx.blocks[k], sig = ctx.sig[k];
    pop.pumps.forEach((q, i) => {
      if (!who(i) || !farm[i].need) return;
      const s0 = st[pop.villages[q.v].block];
      for (let d = 0; d < D; d++) {
        let hrs = Math.min(6, farm[i].need * q.over * p.dayRebound / q.flow); out.reqH[i] += hrs;
        for (let j = 0; j < 6 && hrs > 1e-9; j++) { const h = d * 24 + s0 + j, x = Math.min(1, hrs); out.run[i][h] = x; load[h] += x * q.kw; hrs -= x; }
      }
    });
    for (let h = 0; h < H; h++) {
      const sc = load[h] > ctx.capKW ? ctx.capKW / load[h] : 1;
      if (sc < 1) load[h] = ctx.capKW;
      pop.pumps.forEach((q, i) => { if (!who(i) || !out.run[i][h]) return; out.run[i][h] *= sc; out.state[i * H + h] = sc < 1 ? 3 : sig[h].surplus ? 2 : 1; out.deliv[i][Math.floor(h / 24)] += out.run[i][h] * q.flow * lossAt(q, h % 24, 'base', k); });
    }
  }

  function simStagger(p, ctx, k, farm) { const out = blankSim(ctx.pop.pumps.length), load = new Float64Array(H); runBlocks(p, ctx, k, farm, out, load, () => true); out.load = load; return out; }

  // Neer-Urja = Tier 0 blocks for nonparticipants (served first, rights unchanged) + Tier 1 for participants, who fill
  // the remaining capacity pump by pump. Tank farms draw the day's water at dawn (booster) and refill for tomorrow in
  // the cheapest hours. Direct farms pump the day's need in the hours with the lowest price per delivered m3.
  // The operator never schedules beyond a participant's weekly allowance on the conservative metered estimate. The
  // cap is soft: a participant who overrides pumps his habitual excess anyway and forfeits that week's bonus.
  function simNeer(p, ctx, k, part, farm, qs) {
    const { pop, capKW } = ctx, sig = ctx.sig[k], capW = ctx.alloc.capW[k], n = pop.pumps.length, out = blankSim(n), load = new Float64Array(H);
    runBlocks(p, ctx, k, farm, out, load, i => !part[i]);
    const inv = new Float64Array(n), invAt = {}, fillAt = {}, used = new Float64Array(n), tank = { in: 0, out: 0, loss: 0, start: 0, end: 0 };
    const est = q => (1 + q.meterErr) * (1 + p.meterMargin);
    const order = pop.pumps.map((q, i) => i).filter(i => part[i] && farm[i].need)
      .sort((a, b) => (farm[b].crit - farm[a].crit) || (pop.pumps[b].small - pop.pumps[a].small) || (pop.pumps[a].area - pop.pumps[b].area) || a - b);
    order.forEach(i => { const q = qs[i]; if (q.type === 'tank') { inv[i] = Math.min(q.tankCap, farm[i].need); tank.start += inv[i]; invAt[i] = new Float64Array(H + 1); fillAt[i] = new Float64Array(H); } });
    const DIRECT = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], ALL = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
    // Water first when the allowance is tight: if the week's allowance could not cover pumping everything at the
    // lossiest hour, direct pumping picks the hours that lose least, and price only breaks ties.
    const tight = order.reduce((m, i) => { m[i] = capW[i] / est(qs[i]) < farm[i].need * 7 / LOSS[qs[i].method].noon[k]; return m; }, {});
    function pumpFor(i, d, vol, hods, mode) {
      const q = qs[i], cap = capW[i], waterFirst = mode === 'direct' && tight[i];
      const hrs = hods.map(x => d * 24 + x).sort((a, b) => (waterFirst ? lossAt(q, b % 24, mode, k) - lossAt(q, a % 24, mode, k) : 0) || sig[a].price / lossAt(q, a % 24, mode, k) - sig[b].price / lossAt(q, b % 24, mode, k) || load[a] - load[b] || a - b);
      for (const h of hrs) {
        if (vol <= 1e-9) break;
        const loss = lossAt(q, h % 24, mode, k), room = Math.max(0, (capKW - load[h]) / q.kw), capH = Math.max(0, (cap - used[i]) / (q.flow * est(q)));
        const x = Math.min(1 - out.run[i][h], room, capH, vol / (q.flow * loss));
        if (x <= 1e-9) continue;
        out.run[i][h] += x; load[h] += x * q.kw; used[i] += x * q.flow * est(q); vol -= x * q.flow * loss;
        out.state[i * H + h] = sig[h].surplus ? 2 : 1; out.purpose[i * H + h] = mode === 'refill' ? 2 : 1;
        if (mode === 'refill') { inv[i] += x * q.flow; tank.in += x * q.flow; fillAt[i][h] += x * q.flow; } else out.deliv[i][d] += x * q.flow * loss;
      }
      return vol;
    }
    for (let d = 0; d < D; d++) {
      for (const i of order) {
        const q = qs[i], need = farm[i].need;
        let rem = need;
        if (q.type === 'tank') { const x = Math.min(inv[i], need); inv[i] -= x; tank.out += x; out.deliv[i][d] += x; rem -= x; const e = x * BOOST; out.boost[d * 24 + 5] += e; out.boostN[i] += e; }
        if (rem > 1e-9) rem = pumpFor(i, d, rem, DIRECT, 'direct');
        if (rem > 1e-6) { const h = d * 24 + 8; if (!out.run[i][h]) out.state[i * H + h] = 3; }
        if (q.type === 'tank') pumpFor(i, d, Math.max(0, Math.min(q.tankCap, need) - inv[i]), ALL, 'refill');
      }
      // Evaporation and seepage from tanks and ponds: 1% of stock per day (assumption).
      for (const i of order) if (qs[i].type === 'tank') { const l = inv[i] * 0.01; inv[i] -= l; tank.loss += l; }
    }
    order.forEach(i => { if (qs[i].type === 'tank') tank.end += inv[i]; });
    // Hourly tank stock for the event check (dawn draw at 05:00, evaporation at midnight).
    order.forEach(i => {
      const q = qs[i]; if (q.type !== 'tank') return;
      let s = Math.min(q.tankCap, farm[i].need);
      invAt[i][0] = s;
      for (let h = 0; h < H; h++) { if (h % 24 === 5) s -= Math.min(s, farm[i].need); s += fillAt[i][h]; invAt[i][h + 1] = s; if (h % 24 === 23) s *= 0.99; }
    });
    // Soft cap: overriding participants pump their habitual excess in the afternoon or at dawn, outside the schedule
    // (still within the feeder limit, which the substation enforces).
    const override = new Uint8Array(n);
    order.forEach(i => {
      const q = qs[i]; if (q.ovU[k] >= 1 - p.compliance) return;
      override[i] = 1;
      for (let d = 0; d < D; d++) {
        let hrs = farm[i].need * (q.over - 1) / q.flow;
        for (const hod of [15, 16, 17, 5, 6, 14]) { if (hrs <= 1e-9) break; const h = d * 24 + hod, x = Math.min(1 - out.run[i][h], hrs, Math.max(0, (capKW - load[h]) / q.kw)); if (x <= 1e-9) continue; out.run[i][h] += x; load[h] += x * q.kw; out.state[i * H + h] = 4; out.deliv[i][d] += x * q.flow * lossAt(q, hod, 'direct', k); hrs -= x; }
      }
    });
    out.used = used; out.inv = invAt; out.fill = fillAt; out.tank = tank; out.load = load; out.override = override;
    return out;
  }

  function summarise(p, ctx, k, sim, farm, qs, base, part, t0) {
    const { pop } = ctx, sig = ctx.sig[k], pumps = qs || pop.pumps, n = pumps.length;
    const load = new Float64Array(H), perM3 = new Float64Array(n), perKwh = new Float64Array(n), perSurplus = new Float64Array(n), perPeak = new Float64Array(n), cov = new Float64Array(n), minDay = new Float64Array(n);
    let kwh = 0, surplusKwh = 0, peakKwh = 0, co2 = 0, cost = 0, m3 = 0, servedH = 0, reqH = 0, boostKwh = 0;
    const vill = pop.villages.map(v => ({ id: v.id, name: v.name, hard: v.hard, depth: v.depth, block: v.block, n: v.pumps.length, track: ctx.alloc.track[v.id], status: part && part.status ? part.status[v.id] : null, kappa: ctx.alloc.kappa[v.id], part: 0, m3: 0, partM3: 0, nonM3: 0, budget: sum(v.pumps, i => ctx.alloc.capW[k][i]), storage: 0, pay: 0, kwh: 0, shortFarms: 0, overrides: 0 }));
    for (let i = 0; i < n; i++) {
      const q = pumps[i], run = sim.run[i];
      for (let h = 0; h < H; h++) { const x = run[h]; if (!x) continue; const e = x * q.kw, s = sig[h]; load[h] += e; perKwh[i] += e; perM3[i] += e * q.cf; servedH += x; if (s.surplus) perSurplus[i] += e; if (s.zone === 'peak') perPeak[i] += e; }
      reqH += sim.reqH[i] || 0;
      const need = farm[i].need;
      if (need) { let c = 0, mn = 1; for (let d = 0; d < D; d++) { const x = Math.min(1, sim.deliv[i][d] / need); c += x; mn = Math.min(mn, x); } cov[i] = c / D; minDay[i] = mn; } else { cov[i] = 1; minDay[i] = 1; }
      perKwh[i] += sim.boostN[i];
      kwh += perKwh[i]; surplusKwh += perSurplus[i]; m3 += perM3[i];
      const vv = vill[q.v]; vv.m3 += perM3[i]; vv.kwh += perKwh[i]; if (q.storage) vv.storage++;
      if (part && part[i]) { vv.part++; vv.partM3 += perM3[i]; if (sim.override && sim.override[i]) vv.overrides++; } else vv.nonM3 += perM3[i];
    }
    for (let h = 0; h < H; h++) { load[h] += sim.boost[h]; boostKwh += sim.boost[h]; const s = sig[h]; co2 += load[h] * s.ef; cost += load[h] * s.price / (1 - p.tdLoss); if (s.zone === 'peak') peakKwh += load[h]; }
    const peakHours = sig.filter(s => s.zone === 'peak').length;
    const cropped = pumps.filter((q, i) => farm[i].need), cmean = f => { const a = cropped.filter(f); return a.length ? sum(a, q => cov[q.id]) / a.length : 1; };
    const res = { load: Array.from(load), kwh, surplusKwh, peakKwh, peakMWavg: peakKwh / peakHours / 1000, boostKwh, co2, cost, revenue: kwh * p.tariffRev, m3, perM3, perKwh, perSurplus, perPeak, cov, minDay, villages: vill,
      coverage: cmean(() => true), coverageSmall: cmean(q => q.small), coverageHard: cmean(q => q.hard), trimmedHours: Math.max(0, reqH - servedH),
      state: sim.state, capMW: ctx.capKW / 1000, peakMW: Math.max(...load) / 1000, budget: sum(vill, v => v.budget) };
    res.villages.forEach(v => { v.used = v.budget > 0 ? v.m3 / v.budget : Infinity; v.over = v.m3 > v.budget * (1 + 1e-9); });
    res.villagesOver = res.villages.filter(v => v.over).length;
    if (part && base) {
      const perPay = new Float64Array(n), perFlex = new Float64Array(n), perBonus = new Float64Array(n), perSaved = new Float64Array(n);
      let flexPay = 0, bonusPay = 0, partN = 0, short = 0, tankN = 0, overrides = 0, shortCrit = 0;
      for (let i = 0; i < n; i++) {
        if (!part[i]) continue;
        partN++; if (pumps[i].type === 'tank') tankN++;
        const q = pumps[i], ov = sim.override && sim.override[i];
        if (ov) overrides++;
        const saved = Math.max(0, (base.perM3[i] - perM3[i]) * (1 + q.meterErr));   // paid on the metered estimate
        // Flex credit = verified grid service against the published Tier-0 schedule: kWh moved out of the peak plus
        // extra kWh absorbed in the surplus window. Bonus = metered water saved against the farm's own baseline.
        const f = p.flexPrice * (Math.max(0, t0.perPeak[i] - perPeak[i]) + Math.max(0, perSurplus[i] - t0.perSurplus[i])), b = ov ? 0 : p.bonus * saved;
        perFlex[i] = f; perBonus[i] = b; perPay[i] = f + b; perSaved[i] = saved; flexPay += f; bonusPay += b; res.villages[q.v].pay += f + b;
        if (farm[i].need) { const fl = serviceFloor(farm[i], base.cov[i], base.minDay[i]); if (cov[i] < fl.week - 1e-9 || minDay[i] < fl.day - 1e-9) { short++; if (farm[i].crit) shortCrit++; res.villages[q.v].shortFarms++; } }
      }
      Object.assign(res, { part: Array.from(part), partN, tankN, overrides, participation: partN / n, perPay, perFlex, perBonus, perSaved, flexPay, bonusPay, pay: flexPay + bonusPay, shortFarms: short, shortCrit, used: sim.used, tank: sim.tank });
    }
    return res;
  }
  // Individual crop-service floor: critical-stage farms keep 95% of weekly need, others 90%, and no day below 80%.
  // A farm already below that today must not get worse by more than 2 points.
  function serviceFloor(f, baseCov, baseMin) { return { week: Math.min(f.crit ? 0.95 : 0.9, baseCov - 0.02), day: Math.min(0.8, baseMin - 0.02) }; }

  // Enrolment. Each farmer estimates a weekly net benefit from the prices. 'individual' = PBPK-style voluntary
  // sign-up with a ceiling. 'village' = a gram-sabha group contract: a time-shift village adopts when most farmers
  // expect to gain; everyone is then enrolled by default and can opt out (soft cap, so joining never cuts supply).
  // Crop-shift-track villages are not offered the time-shift contract.
  // A farm is eligible only if its allowance covers eligibleCover (100%) of its
  // own crop need, after the levelling on-ramp, in every season it irrigates. Farms that fail are offered the
  // efficiency or crop-shift route instead of a cap that would starve them.
  function enrol(p, ctx, todays, t0s) {
    const { pop } = ctx;
    const eligible = pop.pumps.map((q, i) => SEASONS.every((s, k) => { const f = ctx.farm0[k][i]; if (!f.need) return true; const eff = p.onRamp && q.method === 'flood' ? q.irrEff / LEVEL_EFF : 1; return ctx.alloc.capW[k][i] / ((1 + q.meterErr) * (1 + p.meterMargin)) >= p.eligibleCover * f.need * 7 * eff; }));
    const net = pop.pumps.map((q, i) => {
      let pay = 0;
      SEASONS.forEach((s, k) => {
        const f = ctx.farm0[k][i], t = todays[k], z = t0s[k]; if (!f.need) return;
        const capWeek = ctx.alloc.capW[k][i] / ((1 + q.meterErr) * (1 + p.meterMargin));
        const planned = Math.min(f.need * 7 * (p.onRamp && q.method === 'flood' ? q.irrEff / LEVEL_EFF : 1), capWeek);
        const absorb = (q.type === 'tank' || LOSS[q.method].noon[k] >= 0.95) ? Math.max(0, planned / q.cf * 0.8 - z.perSurplus[i]) : 0;
        pay += s.weeks * (p.flexPrice * (absorb + z.perPeak[i] * 0.8) + p.bonus * Math.max(0, t.perM3[i] - planned));
      });
      return (pay - p.farmerCost - (q.type === 'tank' ? p.tankOM : 0)) / WEEKS;
    });
    const indiv = i => pop.pumps[i].trust < p.maxEnrol * sigmoid((net[i] - p.enrolCentre) / p.enrolScale);
    const part = new Uint8Array(pop.pumps.length), adopted = pop.villages.map(() => false);
    if (p.enrolMode === 'village') pop.villages.forEach(v => { adopted[v.id] = ctx.alloc.track[v.id] === 'tier1' && sum(v.pumps, i => eligible[i] && net[i] > 0 ? 1 : 0) >= v.pumps.length / 2; });
    pop.pumps.forEach((q, i) => { if (ctx.alloc.track[q.v] !== 'tier1' || !eligible[i]) return; part[i] = adopted[q.v] ? (net[i] > 0 && q.trust >= p.optOut ? 1 : 0) : (indiv(i) ? 1 : 0); });
    // Quorum: a village contract activates only if projected use (members at their plan, non-members at their Tier-0
    // habit) fits the village budget with a 3% reserve in every season. Otherwise nobody there is enrolled and the
    // village is reported as not protected, so a cap is never promised where non-members would break it.
    const status = pop.villages.map(v => ctx.alloc.track[v.id] === 'tier1' ? 'active' : 'cropShift');
    pop.villages.forEach(v => {
      if (status[v.id] !== 'active') return;
      if (!v.pumps.some(i => part[i])) { status[v.id] = 'notJoined'; return; }
      const ok = SEASONS.every((s, k) => {
        const proj = sum(v.pumps, i => { const q = pop.pumps[i], f = ctx.farm0[k][i]; if (!part[i]) return t0s[k].perM3[i]; const eff = p.onRamp && q.method === 'flood' ? q.irrEff / LEVEL_EFF : 1; return Math.min(f.need * 7 * eff, ctx.alloc.capW[k][i] / ((1 + q.meterErr) * (1 + p.meterMargin))); });
        return proj <= 0.97 * sum(v.pumps, i => ctx.alloc.capW[k][i]);
      });
      if (!ok) { status[v.id] = 'lowCoverage'; v.pumps.forEach(i => { part[i] = 0; }); }
    });
    part.adopted = adopted; part.net = net; part.eligible = eligible; part.status = status;
    return part;
  }

  // Neer-Urja's view of each farm: crop-shift farms grow mustard or gram in rabi; flood farms that join are laser-
  // levelled (the on-ramp). Pumps keep their physics; only the field efficiency and crop change.
  function neerFarms(p, ctx, part) {
    const qs = ctx.pop.pumps.map((q, i) => (part[i] && p.onRamp && q.method === 'flood') ? Object.assign({}, q, { irrEff: LEVEL_EFF, levelled: true }) : q);
    const farm = SEASONS.map(s => qs.map(q => farmNeed(q, s, p, { shift: ctx.alloc.shifted[q.id] })));
    return { qs, farm };
  }

  // Flexibility events (the product), measured against the published Tier-0 block schedule, which a verifier can
  // reconstruct. Direction 'relief': the DISCOM asks participants to vacate R MW from a window (default: the winter-
  // morning peak). Each participant's baseline pumping in the window must move to other hours of the same day: tank
  // farms into the tank (finite headroom), direct farms only into hours where their method loses under 5%. Moving water
  // can cost extra pumping where losses are higher; that extra must fit the weekly allowance and the village budget.
  // Direction 'absorb': the DISCOM asks for R MW of extra load in a window (default: noon surplus). A participant can
  // add load only if the water has somewhere useful to go (tank headroom, or today's own irrigation), and any water
  // beyond the rebound deadline's need is new water that must fit the allowance and the village budget.
  // In both, nonparticipant load is untouchable, so feeder headroom limits each hour; offline controllers cannot act;
  // offered = what passes every check; accepted = min(R, offered); delivered = accepted capacity whose controller
  // responds; payment is on delivered kWh only, so zero delivery earns zero.
  function eventEnvelope(res, opt) {
    const ctx = res._ctx, p = res.parameters;
    const o = Object.assign({ season: 'rabi', direction: 'relief', day: p.eventDay, requestMW: Infinity }, opt || {});
    const defWin = o.direction === 'relief' ? [p.eventStart, p.eventHours] : [11, 3];
    const k = Math.max(0, SEASONS.findIndex(s => s.key === o.season)), S = res.seasons[SEASONS[k].key], sim = S._neer, s = S.neer, farm = S._farm, qs = S._qs;
    const { pop, capKW } = ctx, n = pop.pumps.length;
    const start = Math.min(17, Math.max(5, Math.round(o.start != null ? o.start : defWin[0]))), hours = Math.max(1, Math.min(18 - start, Math.round(o.hours != null ? o.hours : defWin[1])));
    const day = Math.min(D - 1, Math.max(0, Math.round(o.day))), win = Array.from({ length: hours }, (_, j) => day * 24 + start + j), inWin = hod => hod >= start && hod < start + hours;
    const base = S._stagSim, part = s.part, est = q => (1 + q.meterErr) * (1 + p.meterMargin);
    const villLeft = s.villages.map(v => v.budget - v.m3);
    const status = new Array(n).fill(null), cand = [];
    let baseKW = 0;
    for (let i = 0; i < n; i++) {
      if (!part[i]) continue;
      const q = qs[i], f = farm[i], b = sum(win, h => base.run[i][h]) / hours * q.kw;
      baseKW += b;
      if (!f.need) { status[i] = 'notCropped'; continue; }
      if (!q.online) { status[i] = 'offline'; continue; }
      if (o.direction === 'relief') { if (b > 1e-9) cand.push({ i, b }); else status[i] = 'idle'; continue; }
      if (q.type !== 'tank' && win.some(h => lossAt(q, h % 24, 'direct', k) < 0.95)) { status[i] = 'noStorage'; continue; }
      const V = q.flow * hours;
      let use = V, add = 0, why = null;
      if (q.type === 'tank') {
        const stock = sim.inv[i][day * 24 + 6], room = q.tankCap - stock;
        if (room < use) { use = Math.max(0, room); why = 'tankFull'; }
        add = Math.max(0, use - Math.max(0, f.need * (1 + p.reboundHours / 24) - stock));
        if (add > 0) { const capLeft = Math.max(0, (ctx.alloc.capW[k][i] - sim.used[i]) / est(q)); if (capLeft < add) { use -= add - capLeft; add = capLeft; why = 'waterCap'; } }
      } else if (f.need < use) { use = f.need; why = 'served'; }
      const kw = q.kw * use / V;
      if (kw <= b + 1e-6) { status[i] = why || 'running'; continue; }
      cand.push({ i, kw, b, add, why });
    }
    let offeredKW = 0;
    if (o.direction === 'relief') {
      // Tier-0 load on this day: everyone on their village block. Re-place each participant's window pumping
      // elsewhere on the same day, largest movers first, within the feeder limit.
      const load = new Float64Array(24);
      for (let i = 0; i < n; i++) for (let hod = 0; hod < 24; hod++) load[hod] += base.run[i][day * 24 + hod] * pop.pumps[i].kw;
      const outside = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].filter(hod => !inWin(hod)), sig = ctx.sig[k];
      cand.sort((a, b) => b.b - a.b || a.i - b.i);
      for (const c of cand) {
        const q = qs[c.i], hoursIn = c.b / q.kw * hours;
        let target = hoursIn, why = null, extraM3 = 0;
        if (q.type === 'tank') { const room = Math.max(0, q.tankCap - sim.inv[c.i][day * 24 + 6]); if (room < q.flow * hoursIn) { target = room / q.flow; why = 'tankFull'; } }
        const opts = outside.filter(hod => q.type === 'tank' || lossAt(q, hod, 'direct', k) >= 0.95).sort((a, b) => sig[day * 24 + a].price - sig[day * 24 + b].price || a - b);
        let moved = 0;
        for (const hod of opts) {
          if (moved >= target - 1e-9) break;
          const x = Math.min(1 - base.run[c.i][day * 24 + hod], target - moved, Math.max(0, (capKW - load[hod]) / q.kw));
          if (x <= 1e-9) continue;
          if (q.type !== 'tank') extraM3 += x * q.flow * Math.max(0, lossAt(q, start, 'direct', k) / lossAt(q, hod, 'direct', k) - 1);
          load[hod] += x * q.kw; moved += x;
        }
        if (moved < target - 1e-6 && !why) why = q.type !== 'tank' && opts.length < outside.length ? 'noStorage' : 'feeder';
        if (extraM3 > 0 && (villLeft[q.v] < extraM3 || (ctx.alloc.capW[k][c.i] - sim.used[c.i]) / est(q) < extraM3)) { for (const hod of opts) load[hod] -= 0; moved = 0; why = 'waterCap'; }
        else villLeft[q.v] -= extraM3;
        c.inc = moved / hours * q.kw; offeredKW += c.inc;
        status[c.i] = c.inc <= 1e-6 ? (why || 'feeder') : why ? 'partial:' + why : 'offered';
      }
    } else {
      // Room for participants = limit minus nonparticipant (and dawn booster) load in each window hour.
      const np = win.map(h => { let l = sim.boost[h]; for (let i = 0; i < n; i++) if (!part[i]) l += sim.run[i][h] * pop.pumps[i].kw; return l; });
      const roomKW = Math.max(0, Math.min(...np.map(l => capKW - l)));
      let loadKW = baseKW;
      cand.sort((a, b) => a.add - b.add || (b.kw - b.b) - (a.kw - a.b) || a.i - b.i);
      for (const c of cand) {
        const q = qs[c.i];
        let kw = c.kw, add = c.add;
        if (add > 0 && villLeft[q.v] < add) { const keep = Math.max(0, villLeft[q.v]); kw = c.b + (kw - c.b) * Math.max(0, 1 - (add - keep) / (q.flow * hours)); add = keep; c.why = 'waterCap'; }
        const inc = Math.min(kw - c.b, Math.max(0, roomKW - loadKW));
        if (inc <= 1e-6) { status[c.i] = kw - c.b > 1e-6 ? 'feeder' : c.why || 'waterCap'; continue; }
        if (inc < kw - c.b - 1e-6) c.why = 'feeder';
        villLeft[q.v] -= add * inc / Math.max(1e-9, kw - c.b);
        loadKW += inc; offeredKW += inc; c.inc = inc;
        status[c.i] = c.why ? 'partial:' + c.why : 'offered';
      }
    }
    const reqKW = Number.isFinite(o.requestMW) ? Math.max(0, o.requestMW) * 1000 : offeredKW;
    let accKW = 0, delKW = 0;
    const order = cand.filter(c => c.inc > 1e-6).sort((a, b) => b.inc - a.inc || a.i - b.i);
    for (const c of order) {
      if (accKW >= reqKW - 1e-9) break;
      const x = Math.min(c.inc, reqKW - accKW); accKW += x;
      if (qs[c.i].respond < p.respProb) { delKW += x; status[c.i] = 'delivered'; } else status[c.i] = 'noResponse';
    }
    const groups = {}, kwBy = {}, villBlocked = s.villages.map(() => 0);
    status.forEach((st, i) => { if (!st) return; const g = st.replace('partial:', ''); groups[g] = (groups[g] || 0) + 1; kwBy[g] = (kwBy[g] || 0) + pop.pumps[i].kw / 1000; if (g === 'waterCap') villBlocked[pop.pumps[i].v] += 1; });
    const offeredMW = offeredKW / 1000, acceptedMW = accKW / 1000, deliveredMW = delKW / 1000, requestMW = reqKW / 1000, refusedMW = Math.max(0, requestMW - acceptedMW);
    // Binding constraint: the largest group of participants stopped by a physical or water rule.
    // Load in the window that belongs to nonparticipants (untouchable) under the Tier-0 baseline.
    const winLoad = sum(win, h => { let l = 0; for (let i = 0; i < n; i++) l += base.run[i][h] * pop.pumps[i].kw; return l; }) / hours / 1000;
    let binding = null;
    if (refusedMW > 1e-6 && o.direction === 'relief' && requestMW > baseKW / 1000 - 1e-6) binding = 'baseline';
    else if (refusedMW > 1e-6) {
      // Pumps that are idle or not cropped cannot help; if nothing else blocks, the rest of the load is nonparticipants'.
      const g = ['feeder', 'waterCap', 'tankFull', 'served', 'noStorage', 'offline'].map(key => ({ key, n: sum(status, st => st && st.replace('partial:', '') === key ? 1 : 0) })).sort((a, b) => b.n - a.n)[0];
      binding = g && g.n > 0 ? g.key : 'nonparticipants';
    }
    return { season: SEASONS[k].key, direction: o.direction, day, start, hours, baselineMW: baseKW / 1000, windowLoadMW: winLoad, nonPartMW: Math.max(0, winLoad - baseKW / 1000), requestMW, offeredMW, acceptedMW, refusedMW, deliveredMW, verifiedMW: deliveredMW,
      capMW: capKW / 1000, deliveredKwh: delKW * hours, payment: p.flexPrice * delKW * hours, byStatus: kwBy, groups, binding, villBlocked, status };
  }

  // What the daily dispatch delivers in the standard window, measured against the Tier-0 baseline (x response rate).
  function realised(p, ctx, k, sim, base, part, qs) {
    const win = Array.from({ length: p.eventHours }, (_, j) => p.eventDay * 24 + p.eventStart + j);
    let a = 0, b = 0;
    qs.forEach((q, i) => { if (!part[i]) return; for (const h of win) { a += sim.run[i][h] * q.kw; b += base.run[i][h] * q.kw; } });
    return { relief: Math.max(0, (b - a) / win.length / 1000) * p.respProb, absorb: Math.max(0, (a - b) / win.length / 1000) * p.respProb };
  }

  function peakMW(p, fyKey) { return p.peak2025 * Math.pow(1 + p.peakGrowth, FY[fyKey].n); }   // previous year's peak
  function regulatory(p, firmMW) {
    const fy = FY[p.fy], target = fy.pct * peakMW(p, p.fy), shortfall = Math.max(0, target - p.otherPortfolioMW);
    if (!fy.penalty) return { fy: p.fy, targetMW: target, shortfallMW: shortfall, penaltyAvoided: 0, incentive: 0, counted: 0, note: 'Preparatory year: no underachievement penalty, and no excess incentive assumed.' };
    const pen = RS_PER_MW * Math.min(firmMW, shortfall), inc = RS_PER_MW * Math.max(0, firmMW - shortfall);
    return { fy: p.fy, targetMW: target, shortfallMW: shortfall, penaltyAvoided: pen, incentive: inc, counted: pen + (p.countIncentive ? inc : 0),
      note: shortfall > 0 ? 'Avoided penalty on verified peak-relief MW, up to the DISCOM shortfall.' : 'No shortfall: any value is a contingent excess incentive.' };
  }

  function programmeCost(p, partN) {
    const crf = p.rate / (1 - Math.pow(1 + p.rate, -p.capexLife));
    const capex = partN * p.capexPump, capexAnnual = capex * crf;
    const ivr = partN * (p.ivrMin * 7 * WEEKS + 0.2 * WEEKS), jal = Math.ceil(partN / p.jalSathiPumps) * p.jalSathiCost;
    const opex = partN * (p.calibPump + p.platformPump) + ivr + jal + (partN ? p.verifyFeeder : 0);
    const total = (capexAnnual + opex) * (1 + p.aggMargin);
    return { capex, capexAnnual, opex, ivr, jalSathi: jal, calib: partN * p.calibPump, platform: partN * p.platformPump, verify: partN ? p.verifyFeeder : 0, margin: (capexAnnual + opex) * p.aggMargin, total, jalSathis: Math.ceil(partN / p.jalSathiPumps), perPumpWeek: partN ? total / partN / WEEKS : 0 };
  }

  function economics(p, ctx, S) {
    const keys = SEASONS.map(s => s.key), w = SEASONS.map(s => s.weeks), pumps = ctx.pop.pumps;
    const ann = f => sum(keys, (k, j) => w[j] * f(S[k], j));
    const avoidedOf = (a, b) => (a.cost - b.cost) - (a.revenue - b.revenue);
    const tier0 = ann(s => avoidedOf(s.today, s.stagger)), tier1 = ann(s => avoidedOf(s.stagger, s.neer));
    // Verified MW = delivered peak relief in the standard event (offered on the Tier-0 baseline, x controller
    // response); firm = the weaker winter-peak season. Its energy value is already in the dispatch economics.
    const peakKeys = keys.filter((k, j) => SEASONS[j].morningPeak);
    const firmMW = Math.min(...peakKeys.map(k => S[k].event.deliveredMW)), absorbMW = Math.min(...keys.map(k => S[k].realised.absorb));
    const offeredMW = Math.min(...peakKeys.map(k => S[k].event.offeredMW)), dispatchMW = Math.min(...peakKeys.map(k => S[k].realised.relief));
    const flexPay = ann(s => s.neer.flexPay), bonusPay = ann(s => s.neer.bonusPay), farmerGross0 = flexPay + bonusPay;
    const partN = S[keys[0]].neer.partN, tankN = S[keys[0]].neer.tankN;
    const qs = S[keys[0]]._qs, part = S[keys[0]].neer.part;
    const levelHa = sum(qs, (q, i) => part[i] && q.levelled ? q.area : 0), shiftHa = sum(pumps, (q, i) => ctx.alloc.shifted[i] ? q.area : 0);
    const prog = programmeCost(p, partN), reg = regulatory(p, firmMW);
    // Payer split. The DISCOM's decision is incremental to Tier 0, which it can do alone at no cost, so it pays only
    // performance credits for verified grid service (plus any water bonus no contract covers). The state water
    // programme pays for water: the bonus, metering and operations, levelling, crop shift, and a top-up if water-first
    // dispatch raises the DISCOM's purchase cost (so the DISCOM is never worse off than under Tier 0).
    const avoided = tier1;
    const waterContract = p.waterFund * bonusPay;
    const levelling = levelHa * p.levelCost, shiftPayments = shiftHa * p.shiftPay;
    const topUp = Math.max(0, -avoided);
    const discomGross = avoided + topUp + reg.counted;
    // Floor: the DISCOM pays at least discomFloor x its gross gain; anything above its flex credits funds the programme.
    const discomContribution = Math.max(0, p.discomFloor * Math.max(0, discomGross) - flexPay - (bonusPay - waterContract));
    const discomPays = flexPay + (bonusPay - waterContract) + discomContribution, discomNet = discomGross - discomPays;
    const publicCost = waterContract + prog.total + levelling + shiftPayments + topUp - discomContribution;
    const farmerGross = farmerGross0 + shiftPayments;
    const farmerCosts = partN * p.farmerCost + tankN * p.tankOM + shiftHa * p.shiftRevLoss;
    // Yield proxy: Ky x change in crop-water coverage vs today x seasonal revenue per ha (participants only).
    let yieldChange = 0;
    keys.forEach((k, j) => { const sn = S[k].neer, st = S[k].today, s = SEASONS[j]; pumps.forEach((q, i) => { if (!sn.part[i] || !S[k]._farm[i].need) return; yieldChange += s.ky * (sn.cov[i] - st.cov[i]) * s.revHa * q.area; }); });
    const farmerNet = farmerGross - farmerCosts + yieldChange;
    const partArea = sum(pumps, (q, i) => part[i] ? q.area : 0), feederArea = sum(pumps, q => q.area);
    const partCash = farmerGross0 - partN * p.farmerCost - tankN * p.tankOM, partNet = partCash + yieldChange;   // cash net excludes the yield proxy
    const lostRev = ann(s => s.stagger.revenue - s.neer.revenue);
    // TRC: resource view, transfers (payments, avoided penalties) and the yield proxy excluded. RIM: the DISCOM's
    // ratepayers, so only what the DISCOM pays counts as cost.
    const resCost = prog.total + farmerCosts + levelling, rimDen = discomPays + Math.max(0, lostRev);
    const gross = ann(s => s.today.m3 - s.neer.m3), grossVsStag = ann(s => s.stagger.m3 - s.neer.m3), grossStag = ann(s => s.today.m3 - s.stagger.m3);
    const partM3Saved = ann(s => sum(pumps, (q, i) => s.neer.part[i] ? s.today.perM3[i] - s.neer.perM3[i] : 0));
    const kwhSaved = ann(s => s.today.kwh - s.neer.kwh), partKwhSaved = ann(s => sum(pumps, (q, i) => s.neer.part[i] ? s.today.perKwh[i] - s.neer.perKwh[i] : 0));
    const peakShaved = Math.min(...peakKeys.map(k => S[k].today.peakMWavg - S[k].neer.peakMWavg));
    const peakShavedStag = Math.min(...peakKeys.map(k => S[k].today.peakMWavg - S[k].stagger.peakMWavg));
    const netVsStag = grossVsStag * (1 - p.returnFlow);
    const opCash = avoided + reg.counted + waterContract - flexPay - bonusPay - prog.opex * (1 + p.aggMargin);
    return {
      tier0, tier1, avoided, offeredMW, dispatchMW, reg, regToProgramme: p.regShare * reg.counted, firmMW, absorbMW, peakShaved, peakShavedStag,
      flexPay, bonusPay, farmerGross, farmerCosts, yieldChange, farmerNet, levelHa, shiftHa, levelling, shiftPayments, publicCost,
      farmerGrossPer: partN ? farmerGross0 / partN : 0, farmerNetPer: partN ? partCash / partN : 0, farmerNetHa: partArea ? partCash / partArea : 0, farmerNetPerYield: partN ? partNet / partN : 0, yieldPer: partN ? yieldChange / partN : 0,
      prog, waterContract, topUp, discomContribution, discomPays, discomGross, discomNet, discomShareOk: discomGross > 1e-6 ? discomNet >= p.discomShare * discomGross - 1e-6 : discomPays <= 1e-6,
      fundingGap: Math.max(0, p.discomShare * Math.max(0, discomGross) - discomNet), trc: resCost > 0 ? avoided / resCost : 0, trcWithYield: resCost > 0 ? (avoided + yieldChange) / resCost : 0, rim: rimDen > 0 ? (avoided + reg.counted) / rimDen : 0,
      socialNet: avoided - resCost + shiftHa * p.shiftRevLoss, socialNetWithYield: avoided + yieldChange - resCost + shiftHa * p.shiftRevLoss,
      grossM3Saved: gross, netM3Saved: gross * (1 - p.returnFlow), grossVsStagger: grossVsStag, netVsStagger: netVsStag, grossStag,
      m3PerHa: partArea ? partM3Saved / partArea : 0, kwhPerHa: partArea ? partKwhSaved / partArea : 0, partM3Saved, kwhSaved,
      publicPerM3: netVsStag > 0 ? publicCost / netVsStag : Infinity,
      costPerMWyr: firmMW > 0 ? (prog.total + flexPay) / firmMW : Infinity,
      paybackYears: opCash > 0 ? prog.capex / opCash : Infinity,
      co2Saved: ann(s => (s.today.co2 - s.neer.co2) / 1000), co2SavedStag: ann(s => (s.today.co2 - s.stagger.co2) / 1000),
      co2AvgEF: kwhSaved * 0.71 / 1000, partN, tankN, partArea, feederArea
    };
  }

  // Aquifer-unit balance, per year: stage of extraction and a bounded water-table change (no multi-year forecast).
  function aquiferUnits(p, ctx, S) {
    const keys = SEASONS.map(s => s.key);
    return ctx.hyd.map((u, v) => {
      const yr = pol => sum(keys, (k, j) => SEASONS[j].weeks * S[k][pol].villages[v].m3);
      const out = {};
      for (const pol of ['today', 'stagger', 'neer']) {
        const feeder = yr(pol), total = feeder + u.otherUse + u.dom;
        const soe = {}, dS = {}, wt = {};
        for (const c of ['lo', 'mid', 'hi']) { soe[c] = total / u.cases[c].EGR; dS[c] = u.cases[c].EGR - total; }
        // Water-table change range: storage change / (area x specific yield), across recharge and Sy bounds.
        const area = u.A * 1e4, rates = [];
        for (const c of ['lo', 'hi']) for (const sy of u.sy) rates.push(dS[c] / (area * sy));
        wt.lo = Math.min(...rates); wt.hi = Math.max(...rates); wt.mid = dS.mid / (area * (u.sy[0] + u.sy[1]) / 2);
        out[pol] = { feeder, total, soe, dS, wt };
      }
      // If every connection in the unit (not just this feeder) cut pumping by the same share as this feeder.
      const cut = out.today.feeder > 0 ? 1 - out.neer.feeder / out.today.feeder : 0;
      out.fullUnit = { soeMid: (out.neer.feeder + u.otherUse * (1 - cut) + u.dom) / u.cases.mid.EGR };
      return Object.assign({ id: v, name: ctx.pop.villages[v].name, hard: ctx.pop.villages[v].hard, boundary: u.boundary, A: u.A, EGR: u.cases.mid.EGR, dom: u.dom, otherUse: u.otherUse, nOther: u.nOther,
        kappa: ctx.alloc.kappa[v], kappa0: ctx.alloc.kappa0[v], track: ctx.alloc.track[v] }, out);
    });
  }

  let cache = null;
  const NOT_STRUCTURAL = ['flexPrice', 'bonus', 'waterFund', 'publicCapPer', 'regShare', 'fy', 'otherPortfolioMW', 'countIncentive', 'discomShare', 'peak2025', 'peakGrowth', 'enrolMode', 'enrolCentre', 'enrolScale', 'maxEnrol', 'optOut', 'compliance', 'onRamp',
    'capexPump', 'capexLife', 'rate', 'calibPump', 'ivrMin', 'jalSathiPumps', 'jalSathiCost', 'platformPump', 'verifyFeeder', 'aggMargin', 'farmerCost', 'tankOM', 'levelCost', 'shiftPay', 'shiftRevLoss', 'eventDay', 'eventStart', 'eventHours', 'respProb', 'reboundHours'];
  function baseCtx(p) {
    const kp = Object.assign({}, p); NOT_STRUCTURAL.forEach(k => { delete kp[k]; });
    const key = JSON.stringify(kp);
    if (cache && cache.key === key) return cache;
    const pop = population(p), hyd = hydrology(p, pop);
    const ctx = { pop, hyd, sig: SEASONS.map((s, k) => gridSignal(p, k)), capKW: p.feederCap * sum(pop.pumps, q => q.kw), farm0: SEASONS.map(s => pop.pumps.map(q => farmNeed(q, s, p))) };
    ctx.alloc = allocate(p, pop, hyd);
    ctx.blocks = SEASONS.map((s, k) => staggerBlocks(p, ctx, k, ctx.farm0[k]));
    const today = SEASONS.map((s, k) => summarise(p, ctx, k, simToday(p, ctx, k, ctx.farm0[k]), ctx.farm0[k]));
    const stagSims = SEASONS.map((s, k) => simStagger(p, ctx, k, ctx.farm0[k]));
    const stagger = stagSims.map((sim, k) => summarise(p, ctx, k, sim, ctx.farm0[k]));
    cache = { key, ctx, today, stagger, stagSims };
    return cache;
  }

  function run(input) {
    const p = params(input), base = baseCtx(p), ctx = base.ctx;
    const part = enrol(p, ctx, base.today, base.stagger);
    const { qs, farm } = neerFarms(p, ctx, part);
    const seasons = {};
    SEASONS.forEach((s, k) => {
      const sim = simNeer(p, ctx, k, part, farm[k], qs);
      const neer = summarise(p, ctx, k, sim, farm[k], qs, base.today[k], part, base.stagger[k]);
      seasons[s.key] = { today: base.today[k], stagger: base.stagger[k], neer, _neer: sim, _stagSim: base.stagSims[k], _farm: farm[k], _qs: qs, blocks: ctx.blocks[k], weeks: s.weeks, signal: ctx.sig[k],
        realised: realised(p, ctx, k, sim, base.stagSims[k], part, qs) };
    });
    const res = { version: VERSION, parameters: p, population: ctx.pop, hydrology: ctx.hyd, alloc: ctx.alloc, seasons, adopted: Array.from(part.adopted), villageStatus: part.status, eligible: Array.from(part.eligible, x => x ? 1 : 0), _ctx: ctx };
    SEASONS.forEach(s => { seasons[s.key].event = eventEnvelope(res, { season: s.key, direction: 'relief' }); });
    res.econ = economics(p, ctx, seasons);
    res.aquifer = aquiferUnits(p, ctx, seasons);
    res.checks = checks(p, res);
    return res;
  }

  // Feasibility. Water: every activated village stays within its budget in every season, counting nonparticipants,
  // overrides and metering error. Villages that are not protected (crop-shift track, low coverage, not joined) are
  // reported with their own budget use, never hidden.
  function checks(p, res) {
    const keys = SEASONS.map(s => s.key);
    const overV = [], overShift = [], shortF = [];
    keys.forEach(k => { res.seasons[k].neer.villages.forEach(v => { const row = { season: k, village: v.name, used: v.used, nonM3: v.nonM3, part: v.part, n: v.n, track: v.track };
      if (v.over) (v.status === 'active' ? overV : overShift).push(row); if (v.shortFarms) shortF.push({ season: k, village: v.name, farms: v.shortFarms }); }); });
    const e = res.econ;
    // Public budget: the water contract, levelling and crop-shift payments per participant must fit within a share of
    // what the state already spends on each metered farmer's power subsidy (MMKMUY pays up to Rs 12,000 a year).
    const c = { water: overV.length === 0, service: shortF.length === 0, discom: e.discomShareOk, budget: e.partN > 0 && e.publicCost / e.partN <= p.publicCapPer + 1e-6, enrolled: e.partN > 0 };
    return Object.assign(c, { feasible: c.water && c.service && c.discom && c.budget && c.enrolled, overVillages: overV, overCropShift: overShift, shortFarms: shortF, fundingGap: e.fundingGap,
      tier1Villages: res.villageStatus.filter(t => t === 'active').length, cropShiftVillages: res.villageStatus.filter(t => t === 'cropShift').length,
      lowCoverageVillages: res.villageStatus.filter(t => t === 'lowCoverage').length, notJoinedVillages: res.villageStatus.filter(t => t === 'notJoined').length });
  }

  // Incentive design search: every (flex credit, water bonus) pair is a full three-season simulation. A design passes
  // only if no time-shift village breaches its budget, no participant falls below the service floor, the DISCOM keeps
  // its share of the incremental value, public spending per participant fits the budget, and someone enrols.
  // Objective: groundwater kept in the ground versus Tier 0 (the mission); ties go to farmer net income.
  // An empty result is a valid answer.
  function evaluate(input, flexPrice, bonus) {
    const r = run(Object.assign({}, input, { flexPrice, bonus })), e = r.econ, c = r.checks;
    return { flexPrice, bonus, feasible: c.feasible, checks: { water: c.water, service: c.service, discom: c.discom, budget: c.budget, enrolled: c.enrolled }, netVsStagger: e.netVsStagger, publicPer: e.partN ? e.publicCost / e.partN : 0, overVillages: c.overVillages.length, shortFarms: sum(c.shortFarms, x => x.farms),
      farmerNet: e.farmerNet, farmerNetPer: e.farmerNetPer, farmerGrossPer: e.farmerGrossPer, discomNet: e.discomNet, fundingGap: e.fundingGap, participation: e.partN / r.population.pumps.length, firmMW: e.firmMW, netM3Saved: e.netM3Saved, publicCost: e.publicCost };
  }
  const AXIS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
  function climb(grid) {
    const path = []; let best = null;
    for (let a = 0; a < grid.length; a++) for (let b = 0; b < grid[a].length; b++) {
      const c = grid[a][b];
      if (c && c.feasible && (!best || c.netVsStagger > best.netVsStagger + 1 || (Math.abs(c.netVsStagger - best.netVsStagger) <= 1 && c.farmerNet > best.farmerNet))) { best = c; path.push([a, b]); }
    }
    return { path, best };
  }
  // R2: optional water tolerance. With waterTol = 0 (default) the planner keeps R1's rule: most water kept, ties to
  // farmer income. With waterTol = 0.1 it may give up at most 10% of the best water saving to pay members more,
  // because enrolment (and so the water saving itself) depends on income. The DISCOM-share rule still binds.
  function plan(input) {
    const p = params(input), tol = Math.max(0, Math.min(0.5, Number((input && input.waterTol) || 0)));
    const grid = AXIS.map(a => AXIS.map(b => evaluate(p, a, b)));
    let { path, best } = climb(grid);
    if (best && tol > 0) {
      const floor = best.netVsStagger * (1 - tol);
      grid.flat().forEach(c => { if (c.feasible && c.netVsStagger >= floor - 1e-6 && (c.farmerNet > best.farmerNet + 1 || (Math.abs(c.farmerNet - best.farmerNet) <= 1 && c.netVsStagger > best.netVsStagger))) best = c; });
    }
    return { prices: AXIS, bonuses: AXIS, grid, best, path, feasibleCount: sum(grid, row => sum(row, c => c.feasible ? 1 : 0)) };
  }

  // Robustness: the same design across many synthetic village draws. Returns P10/P50/P90 and the pass rate.
  function robustness(input, seeds) {
    const rows = (seeds || Array.from({ length: 30 }, (_, i) => i + 1)).map(seed => {
      const r = run(Object.assign({}, input, { seed })), e = r.econ;
      return { seed, feasible: r.checks.feasible, water: r.checks.water, service: r.checks.service, discom: r.checks.discom, part: e.partN / r.population.pumps.length,
        netM3: e.netM3Saved, netVsStag: e.netVsStagger, m3PerHa: e.m3PerHa, farmerNetPer: e.farmerNetPer, discomNet: e.discomNet, firmMW: e.firmMW, co2: e.co2Saved, publicCost: e.publicCost, tier1: r.checks.tier1Villages };
    });
    const stat = key => ({ p10: quantile(rows.map(r => r[key]), 0.1), p50: quantile(rows.map(r => r[key]), 0.5), p90: quantile(rows.map(r => r[key]), 0.9) });
    const keys = ['part', 'netM3', 'netVsStag', 'm3PerHa', 'farmerNetPer', 'discomNet', 'firmMW', 'co2', 'publicCost', 'tier1'];
    return { n: rows.length, passRate: rows.filter(r => r.feasible).length / rows.length, waterRate: rows.filter(r => r.water).length / rows.length, serviceRate: rows.filter(r => r.service).length / rows.length, discomRate: rows.filter(r => r.discom).length / rows.length, stats: Object.fromEntries(keys.map(k => [k, stat(k)])), rows };
  }

  const api = { VERSION, DEFAULTS, LIM, H, D, NAMES, BLOCKS, SEASONS, LOSS, IRR_EFF, STD_EFF, LEVEL_EFF, SHIFT_ETC, ND, FY, RS_PER_MW, BOOST, WEEKS, AXIS,
    params, etcOf, cropFracOf, gridSignal, population, hydrology, allocate, farmNeed, glide, peakMW, run, evaluate, climb, plan, robustness, eventEnvelope, regulatory, programmeCost, serviceFloor, quantile };
  root.NeerUrja = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
