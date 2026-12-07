// node analysis/generate_results.cjs : the single source of every number in the app, the solution document and the form.
// Inputs: real data in data/real (CGWB block row, NASA POWER weather), the planning engine and the M&V module.
// Outputs: results/r2_results.json, app/data.js (browser bundle), results/dbt_settlement_sample.csv,
//          data/sample/pump_logs_sample.csv.
const fs = require('fs'), path = require('path');
const N = require('../core/engine.js'), R = require('../core/realdata.js'), MV = require('../core/mv.js');
const ROOT = path.join(__dirname, '..'), t0 = Date.now();
const rd = (x, d = 0) => Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : x;
const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/real/dudu_weather.json'), 'utf8'));
const PROF = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/real/dudu_profile.json'), 'utf8'));
const TARGET = PROF.block.stage;
const SUMMER_SHARE = 0.15;   // share of farms irrigating a summer crop (assumption informed by small zaid area; tested 0.1-0.5)
// Red-team revision (Dec 2026): the DISCOM pays at least 30% of its gross gain into the programme, so both payers pay.
const DISCOM_FLOOR = 0.3;
const BASE = { etcOverride: PROF.etcOverride, cropFracOverride: { summer: SUMMER_SHARE }, discomFloor: DISCOM_FLOOR };
// Anti-gaming revision: flag at 1.15 x the peer median and cap flagged baselines at 0.9 x, so inflating never pays more than honesty.
const MV_RULES = { flagRatio: 1.15, capRatio: 0.9 };
const calibrated = extra => { const p = Object.assign({}, BASE, extra); p.rechargeScale = R.calibrate(N, p, TARGET).rechargeScale; return p; };
const WATER_TOL = 0.10;   // planner may give up at most 10% of the best water saving to pay members more (stated rule)
const planned = p => { const pl = N.plan(Object.assign({}, p, { waterTol: WATER_TOL })); return { pl, p: pl.best ? Object.assign({}, p, { flexPrice: pl.best.flexPrice, bonus: pl.best.bonus }) : null }; };
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

// 1. Robustness: 30 synthetic feeders, each calibrated to Dudu's published stage of extraction and re-planned.
const seeds = Array.from({ length: 30 }, (_, i) => i + 1);
const rows = seeds.map(seed => {
  const p = calibrated({ seed }), { pl, p: pp } = planned(p);
  if (!pp) return { seed, feasible: false, feasibleCount: 0 };
  const r = N.run(pp), e = r.econ;
  return { seed, feasible: true, feasibleCount: pl.feasibleCount, prices: [pp.flexPrice, pp.bonus], rechargeScale: p.rechargeScale, active: r.checks.tier1Villages, partN: e.partN,
    netVsToday: e.netM3Saved, netVsTier0: e.netVsStagger, m3PerHa: e.m3PerHa, farmerNetPer: e.farmerNetPer, discomNet: e.discomNet, firmMW: e.firmMW, publicCost: e.publicCost, publicPerM3: e.publicPerM3, co2: e.co2Saved, kwhPerHa: e.kwhPerHa };
});
const ok = rows.filter(r => r.feasible), Q = (k, d = 0) => [0.1, 0.5, 0.9].map(z => rd(N.quantile(ok.map(x => x[k]), z), d));
const stats = { active: Q('active', 1), partN: Q('partN'), netVsToday: Q('netVsToday'), netVsTier0: Q('netVsTier0'), m3PerHa: Q('m3PerHa'), farmerNetPer: Q('farmerNetPer'), discomNet: Q('discomNet'), firmMW: Q('firmMW', 3), publicCost: Q('publicCost'), publicPerM3: Q('publicPerM3', 2), co2: Q('co2'), kwhPerHa: Q('kwhPerHa') };
log('robustness', ok.length, '/ 30 pass');

// 2. Illustrative feeder = the draw closest to the median (not the best one), with some verified peak relief.
const z = (x, k) => Math.abs(x[k] - stats[k][1]) / Math.max(1e-9, stats[k][2] - stats[k][0]);
const illus = ok.filter(x => x.firmMW > 0).sort((a, b) => (z(a, 'netVsTier0') + z(a, 'farmerNetPer') + z(a, 'firmMW') + z(a, 'discomNet')) - (z(b, 'netVsTier0') + z(b, 'farmerNetPer') + z(b, 'firmMW') + z(b, 'discomNet')))[0];
const P0 = calibrated({ seed: illus.seed }), { pl: PLAN, p: DESIGN } = planned(P0);
const res = N.run(DESIGN), e = res.econ, ck = res.checks;
log('illustrative seed', illus.seed, 'prices', DESIGN.flexPrice, DESIGN.bonus);

const seasonRows = N.SEASONS.map(s => { const S = res.seasons[s.key], row = {}; for (const pol of ['today', 'stagger', 'neer']) { const x = S[pol]; row[pol] = { m3: rd(x.m3), kwh: rd(x.kwh), surplusKwh: rd(x.surplusKwh), peakMWavg: rd(x.peakMWavg, 3), maxMW: rd(x.peakMW, 3), coverage: rd(x.coverage, 4), co2t: rd(x.co2 / 1000, 2) }; }
  row.event = { offeredMW: rd(S.event.offeredMW, 3), deliveredMW: rd(S.event.deliveredMW, 3), baselineMW: rd(S.event.baselineMW, 3) }; return { season: s.key, name: s.name, month: s.month, crop: s.crop, weeks: s.weeks, etcR1: s.etc, etcReal: PROF.etcOverride[s.key], ...row }; });
const profiles = Object.fromEntries(N.SEASONS.map(s => [s.key, Object.fromEntries(['today', 'stagger', 'neer'].map(pol => { const L = res.seasons[s.key][pol].load, D = L.length / 24; return [pol, Array.from({ length: 24 }, (_, h) => { let t = 0; for (let d = 0; d < D; d++) t += L[d * 24 + h]; return rd(t / D); })]; }))]));
const villages = res.aquifer.map(a => ({ name: a.name, aquifer: a.hard ? 'hard rock' : 'alluvial', status: res.villageStatus[a.id], kappa: rd(a.kappa, 2), soeToday: rd(a.today.soe.mid * 100), soeTier0: rd(a.stagger.soe.mid * 100), soeNeer: rd(a.neer.soe.mid * 100),
  part: res.seasons.rabi.neer.villages[a.id].part, n: res.seasons.rabi.neer.villages[a.id].n, budgetUse: N.SEASONS.map(s => rd(res.seasons[s.key].neer.villages[a.id].used * 100)) }));
const ladder = (dir, season) => [0.02, 0.05, 0.1, 0.15, 0.2, 0.3].map(Rq => { const ev = N.eventEnvelope(res, { season, direction: dir, requestMW: Rq }); return { requestMW: Rq, offeredMW: rd(ev.offeredMW, 3), acceptedMW: rd(ev.acceptedMW, 3), deliveredMW: rd(ev.deliveredMW, 3), refusedMW: rd(ev.refusedMW, 3), binding: ev.binding }; });
const planGrid = PLAN.grid.map(row => row.map(c => ({ f: c.feasible ? 1 : 0, w: rd(c.netVsStagger), checks: c.checks })));

// 3. Scenarios (each calibrated to Dudu and re-planned).
const scen = [
  // [key, label, change, recalibrate?]. Changes to the data-informed baseline (summer cropping) are re-calibrated to
  // Dudu's published stage; shocks (heat, low recharge, behaviour, policy) hit the calibrated feeder as they would in reality.
  ['base', 'Base case (real Dudu data, 15% summer cropping)', {}, false],
  ['summer10', 'Summer cropping 10% of farms', { cropFracOverride: { summer: 0.10 } }, true],
  ['summer25', 'Summer cropping 25% of farms', { cropFracOverride: { summer: 0.25 } }, true],
  ['summer50', 'Summer cropping 50% (R1 assumption) with real May heat', { cropFracOverride: { summer: 0.50 } }, true],
  ['heat', 'Heatwave +4 °C (crop need up ~14%)', { heat: 4 }, false],
  ['lowRecharge', 'Recharge 25% lower (drought year)', { rechargeCase: 'lo' }, false],
  ['storage15', 'Only 15% of farms have a tank or pond', { storage: 0.15 }, false],
  ['compliance80', '20% of member-weeks overridden', { compliance: 0.8 }, false],
  ['individual', 'Individual sign-up instead of a village contract', { enrolMode: 'individual' }, false],
  ['noContract', 'No state water contract (DISCOM-only Plan B)', { waterFund: 0 }, false],
  ['fy27', 'FY2026-27 (no flexibility penalty yet)', { fy: '2026-27' }, false],
  ['year3', 'Glide path year 3 (allowance 120% of sustainable)', { allocYear: 3 }, false],
  // Red-team additions
  ['rebound0', 'No daytime rebound (daytime blocks add no pumping)', { dayRebound: 1.0 }, false],
  ['rebound16', 'Daytime rebound 16%', { dayRebound: 1.16 }, false],
  ['rebound39', 'Daytime rebound 39% (top of the solar-pump evidence)', { dayRebound: 1.39 }, false],
  ['peakAware', 'DISCOM plans its own blocks to avoid the 07-10 peak', { blockPeakPenalty: 30 }, false],
  ['over105', 'Over-irrigation only 5-20% (base 20-55%)', { overLo: 1.05, overHi: 1.20 }, true],
  ['over110', 'Over-irrigation 10-30%', { overLo: 1.10, overHi: 1.30 }, true],
  ['noFloor', 'No DISCOM floor (Round 2 first draft)', { discomFloor: 0 }, false],
  ['year2', 'Glide path year 2 (allowance 130%)', { allocYear: 2 }, false],
  ['year3budget16', 'Year 3 with a Rs 16,000 per member state budget', { allocYear: 3, publicCapPer: 16000 }, false],
  ['year3budget20', 'Year 3 with a Rs 20,000 per member state budget', { allocYear: 3, publicCapPer: 20000 }, false],
  ['year4', 'Glide path year 4 (allowance 110%)', { allocYear: 4 }, false],
];
const scenarios = scen.map(([key, name, sc, recal]) => {
  const p = recal ? calibrated(Object.assign({ seed: illus.seed }, sc)) : Object.assign({}, P0, sc);
  const { pl, p: pp } = planned(p), rr = N.run(pp || Object.assign({}, p, { flexPrice: DESIGN.flexPrice, bonus: DESIGN.bonus })), x = rr.econ;
  return { key, name, feasible: !!pp, feasibleCount: pl.feasibleCount, prices: pp ? [pp.flexPrice, pp.bonus] : null, active: rr.checks.tier1Villages, partN: x.partN, netVsTier0: rd(x.netVsStagger), netVsToday: rd(x.netM3Saved), farmerNetPer: rd(x.farmerNetPer), discomNet: rd(x.discomNet), firmMW: rd(x.firmMW, 3), publicPerM3: rd(x.publicPerM3, 2),
    peakToday: rd(rr.seasons.rabi.today.peakMWavg, 3), peakTier0: rd(rr.seasons.rabi.stagger.peakMWavg, 3), peakNeer: rd(rr.seasons.rabi.neer.peakMWavg, 3), publicPerMember: rd(x.publicCost / Math.max(1, x.partN)), discomPays: rd(x.discomPays),
    why: pp ? null : { water: rr.checks.water, service: rr.checks.service, discom: rr.checks.discom, budget: rr.checks.budget, enrolled: rr.checks.enrolled } };
});
log('scenarios done');

// 4. Measurement and verification on the illustrative feeder plus a matched control feeder.
const CTRL = calibrated({ seed: illus.seed + 100 }), resC = N.run(CTRL);
const mvMain = MV.run({ treated: res, control: resC, weather: W, options: Object.assign({ bonus: DESIGN.bonus, flexPrice: DESIGN.flexPrice }, MV_RULES) });
// Monte Carlo over 50 independent M&V draws (shocks, noise, who games) for stable averages.
const mc = Array.from({ length: 50 }, (_, i) => { const m = MV.run({ treated: res, control: resC, weather: W, options: Object.assign({ bonus: DESIGN.bonus, flexPrice: DESIGN.flexPrice, seed: 100 + i }, MV_RULES) });
  return { cfRaw: m.counterfactual.uncorrectedBias, cfCor: m.counterfactual.correctedBias, cvW: m.accuracy.weeklyPump.cvrmse, cvS: m.accuracy.seasonPump.cvrmse, nmbe: m.accuracy.seasonPump.nmbe, feederBias: m.accuracy.feeder.bias, naive: m.naive.bias, capture: m.settlement.captureRate, overpay: m.settlement.overpayment,
    windNaive: m.gaming.windfallNaive, windOurs: m.gaming.windfallOurs, caught: m.gaming.caught, infl: m.gaming.inflators, fals: m.gaming.falseFlags, honest: m.gaming.honest, inflRatio: m.gaming.inflTrue > 0 ? m.gaming.inflPaid / m.gaming.inflTrue : NaN, honRatio: m.settlement.honestPaidVsTrue }; });
// Hostile test: farmers irrigate in fixed turns that ignore weekly weather. Shows where the weather baseline breaks.
const hostileRuns = Array.from({ length: 20 }, (_, i) => MV.run({ treated: res, control: resC, weather: W, options: Object.assign({ bonus: DESIGN.bonus, flexPrice: DESIGN.flexPrice, seed: 300 + i, logModel: 'turns' }, MV_RULES) }));
const hq = f => rd(N.quantile(hostileRuns.map(f), 0.5), 3);
const hostile = { model: 'fixed irrigation turns every 10-14 days, sized to the season average, ignoring weekly weather', seasonPumpCvRmse: hq(m => m.accuracy.seasonPump.cvrmse), weeklyPumpCvRmse: hq(m => m.accuracy.weeklyPump.cvrmse), seasonNmbe: hq(m => m.accuracy.seasonPump.nmbe), captureRate: hq(m => m.settlement.captureRate) };
const mq = (k, d = 3) => [0.1, 0.5, 0.9].map(q => rd(N.quantile(mc.map(x => x[k]), q), d)), msum = k => mc.reduce((a, x) => a + x[k], 0);
const power = MV.power({ effects: [0.05, 0.10, 0.15, 0.20, 0.25], reps: 4000 });
const memberShares = MV.pumpsFromEngine(res, true).filter(p => p.member).map(p => p.saveShare), meanShare = memberShares.reduce((a, b) => a + b, 0) / Math.max(1, memberShares.length);
const mv = {
  seasonNeedMm: { shadow2023_24: rd(mvMain.seasonNeed.shadow), pilot2024_25: rd(mvMain.seasonNeed.pilot) },
  weeks: mvMain.weeks, ctrlFactor: rd(mvMain.ctrlFactor, 3),
  accuracy: { counterfactualBiasUncorrected: mq('cfRaw'), counterfactualBiasCorrected: mq('cfCor'), weeklyPumpCvRmse: mq('cvW'), seasonPumpCvRmse: mq('cvS'), seasonNmbe: mq('nmbe'), feederBias: mq('feederBias'), naiveBias: mq('naive'), ashrae: { monthlyCvRmseMax: 0.15, monthlyNmbeMax: 0.05 } },
  settlement: { captureRate: mq('capture'), overpayment: mq('overpay'), main: { members: mvMain.settlement.members, paidWater: rd(mvMain.settlement.paidWater), advances: rd(mvMain.settlement.advances), recovered: rd(mvMain.settlement.recovered), paidFlex: rd(mvMain.settlement.paidFlex), trueSavedM3: rd(mvMain.settlement.trueSaved), verifiedM3: rd(mvMain.settlement.verifiedSaved), forfeited: rd(mvMain.settlement.forfeited), overrideWeeks: mvMain.settlement.overrideWeeks, gapWeeks: mvMain.settlement.gapWeeks } },
  gaming: { windfallNaive: rd(msum('windNaive') / mc.length), windfallOurs: rd(msum('windOurs') / mc.length), catchRate: rd(msum('caught') / Math.max(1, msum('infl')), 3), falseFlagRate: rd(msum('fals') / Math.max(1, msum('honest')), 3), inflatorPaidVsTrue: mq('inflRatio', 2), honestPaidVsTrue: mq('honRatio', 2) },
  power, hostile, rules: MV_RULES, memberSaveShare: rd(meanShare, 3), options: mvMain.options
};
// Charts for the app: weekly baseline vs metered for the member feeder total, and one example pump.
const memIdx = mvMain.treated.filter(p => p.member).map(p => p.id);
const feederWeekly = mvMain.weeks.pilot.map((w, k) => ({ week: w.start, need: w.need, metered: rd(memIdx.reduce((a, i) => a + mvMain.logs.Tpilot[i][k].kwh, 0)), baseline: rd(memIdx.reduce((a, i) => a + mvMain.ctrlFactor * MV.predict(mvMain.baselines[i], w.need), 0)), habit: rd(memIdx.reduce((a, i) => a + mvMain.logs.Tpilot[i][k].habitM3 / mvMain.treated[i].cf, 0)) }));
const exPump = memIdx.slice().sort((a, b) => mvMain.treated[b].area - mvMain.treated[a].area)[Math.floor(memIdx.length / 2)];
const exampleShadow = mvMain.weeks.shadow.map((w, k) => ({ week: w.start, need: w.need, kwh: rd(mvMain.logs.Tshadow[exPump][k].kwh, 1), fit: rd(MV.predict(mvMain.baselines[exPump], w.need), 1) }));
const examplePilot = mvMain.weeks.pilot.map((w, k) => { const l = mvMain.logs.Tpilot[exPump][k]; return { week: w.start, need: w.need, kwh: rd(l.kwh, 1), baseline: rd(mvMain.ctrlFactor * MV.predict(mvMain.baselines[exPump], w.need), 1), override: l.override, gap: l.gap }; });
const exampleLines = mvMain.settlement.lines.filter(l => l.pump === exPump).map(l => ({ week: l.week, metered: rd(l.meteredKwh, 1), baseline: rd(l.baselineKwh, 1), savedM3: rd(l.savedM3, 1), water: rd(l.water), flex: rd(l.flex), override: l.override, gap: l.gap }));
const exP = mvMain.treated[exPump], exampleFarm = { pump: exPump, village: exP.village, kw: exP.kw, areaHa: rd(exP.area, 2), pumpFactor: rd(exP.cf, 2), method: res.population.pumps[exPump].method, storage: res.population.pumps[exPump].type };
fs.writeFileSync(path.join(ROOT, 'results/dbt_settlement_sample.csv'), MV.dbtCsv(mvMain.settlement));
// Sample logger file in the ingest format (daily rows for 5 member pumps, pilot season).
const hdr = 'pump_ref,feeder_ref,date,kwh,run_minutes,source,data_quality';
const sampleRows = [];
memIdx.slice(0, 5).forEach(i => { const p = mvMain.treated[i]; mvMain.weeks.pilot.forEach((w, k) => { const l = mvMain.logs.Tpilot[i][k]; for (let d = 0; d < 7; d++) { const dt = new Date(Date.parse(w.start) + d * 864e5).toISOString().slice(0, 10); const kwh = l.kwh / 7 * (0.85 + ((i * 31 + k * 7 + d * 13) % 30) / 100); sampleRows.push([`NU-DUDU-${String(i).padStart(4, '0')}`, 'DUDU-11KV-F07', dt, kwh.toFixed(2), Math.round(kwh / p.kw * 60), 'logger_gsm', l.gap && d > 3 ? 'gap' : 'ok'].join(',')); } }); });
fs.writeFileSync(path.join(ROOT, 'data/sample/pump_logs_sample.csv'), hdr + '\n' + sampleRows.join('\n') + '\n');
log('M&V done');

// 5. Costs: prototype, pilot and scale (unit costs from the engine's programme-cost model; stated assumptions).
const DF = N.DEFAULTS, pc = e.prog, unit = { loggerStarter: DF.capexPump, flowTest: DF.calibPump, jalSathiYear: DF.jalSathiCost, platformPumpYear: DF.platformPump, verifyFeederYear: DF.verifyFeeder };
const ctrlPumpsPerFeeder = 60;
const pilotCost = (K, membersPerFeeder, months) => { const members = K * membersPerFeeder, ctrl = K * ctrlPumpsPerFeeder, loggers = members + ctrl;
  return { treatmentFeeders: K, controlFeeders: K, members, controlPumps: ctrl, loggers, capex: loggers * unit.loggerStarter, flowTests: loggers * unit.flowTest, jalSathi: 0, comms: rd(members * 0.6 * 7 * 4.3 * months + 20000), fieldOps: 40000 * months * Math.ceil(K / 2), evaluation: K <= 2 ? 150000 : 400000, months }; };
const shadow = pilotCost(2, stats.partN[1], 6), paid = pilotCost(6, stats.partN[1], 6);
[shadow, paid].forEach(c => { c.jalSathi = Math.max(2, Math.ceil(c.treatmentFeeders * stats.partN[1] / 100)) * 7000 * 6; c.total = c.capex + c.flowTests + c.jalSathi + c.comms + c.fieldOps + c.evaluation; });
const perFeederYear = { programme: rd(pc.total), capexAnnual: rd(pc.capexAnnual), opex: rd(pc.opex), publicCost: rd(e.publicCost), perMemberPublic: rd(e.publicCost / Math.max(1, e.partN)) };
// Rajasthan scale (stated arithmetic, not a forecast): feeders where the screen passes.
const blocksCsv = fs.readFileSync(path.join(ROOT, 'data/real/rajasthan_blocks_gwra2023.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));
const oeBlocks = blocksCsv.filter(c => c[c.length - 1] === 'OE'), oeIrr = oeBlocks.reduce((a, c) => a + (+c[10]), 0);
const scale = { oeBlocksParsed: oeBlocks.length, blocksParsed: blocksCsv.length, oeIrrigationDraftHam: rd(oeIrr),
  feeders1000: { feeders: 1000, waterM3: rd(1000 * stats.netVsTier0[1]), publicCr: rd(1000 * stats.publicCost[1] / 1e7, 1), capexCr: rd(1000 * stats.partN[1] * unit.loggerStarter / 1e7, 1), members: 1000 * stats.partN[1], peakMW: rd(1000 * stats.firmMW[1], 1) } };

// 5b. Red-team context numbers: how much of Dudu's overdraft one feeder type closes, cost per m3 against today, farmer gain in context.
const feederTodayM3 = N.SEASONS.reduce((a, s) => a + s.weeks * res.seasons[s.key].today.m3, 0);
const duduIrrM3 = PROF.block.irrigationHam ? PROF.block.irrigationHam * 1e4 : null;
const blk = blocksCsv.map(c => ({ stage: +c[16], irr: +c[10], extr: +c[13], extractable: +c[9], cat: c[17] }));
const band = (lo, hi) => { const b = blk.filter(x => x.stage > lo && x.stage <= hi); return { blocks: b.length, irrigationHam: rd(b.reduce((a, x) => a + x.irr, 0)) }; };
const context = {
  feederTodayM3: rd(feederTodayM3), duduIrrigationM3: duduIrrM3 ? rd(duduIrrM3) : null,
  duduFeederEquivalents: duduIrrM3 ? rd(duduIrrM3 / feederTodayM3, 1) : null,
  duduOverdraftM3: rd((PROF.block.totalExtractionHam - PROF.block.extractableHam) * 1e4),
  publicPerM3VsToday: rd(e.publicCost / Math.max(1, e.netM3Saved), 2), publicPerM3VsTodayMedian: rd(stats.publicCost[1] / Math.max(1, stats.netVsToday[1]), 2),
  farmerWeeklyGain: rd(stats.farmerNetPer[1] / N.SEASONS.reduce((a, s) => a + s.weeks, 0)), wheatRevenuePerHa: N.SEASONS[0].revHa, memberMeanHa: rd(e.partArea / Math.max(1, e.partN), 2),
  stageBands: { upTo100: band(-1, 100), from100to130: band(100, 130), above130: band(130, 1e9) }
};
if (duduIrrM3) { context.closedShareVsTier0 = rd(context.duduFeederEquivalents * stats.netVsTier0[1] / context.duduOverdraftM3, 4); context.closedShareVsToday = rd(context.duduFeederEquivalents * stats.netVsToday[1] / context.duduOverdraftM3, 4); }

// 6. R1 vs R2: what real data changed.
const r1 = N.run({});
const compare = {
  inputs: N.SEASONS.map(s => ({ season: s.name, month: s.month, r1Etc: s.etc, realEtcMean: PROF.realEtcMean[s.key], realEtc: PROF.etcOverride[s.key], r1CropShare: s.cropFrac, r2CropShare: N.cropFracOf(BASE, s) })),
  stage: { r1Target: 1.4711, r2Target: TARGET }, rechargeMm: { block: PROF.block.rechargeMm, r1Weighted: rd(42 * 0.67 + 26 * 0.33, 1), r2Calibrated: rd((42 * 0.67 + 26 * 0.33) * illus.rechargeScale, 1) },
  r1Headline: { netVsTier0: 140000, farmerNetPer: 3600, discomNet: 240000, firmMW: 0.045, pass: '26 of 30' },
  r2Headline: { netVsTier0: stats.netVsTier0[1], farmerNetPer: stats.farmerNetPer[1], discomNet: stats.discomNet[1], firmMW: stats.firmMW[1], pass: `${ok.length} of 30` }
};

const out = {
  generated: new Date().toISOString().slice(0, 10), engine: N.VERSION, runtimeSeconds: rd((Date.now() - t0) / 1000, 1),
  block: PROF.block, profile: { etcOverride: PROF.etcOverride, summerShare: SUMMER_SHARE, sunHourly: PROF.sunHourly, source: PROF.source, stateContext: PROF.stateContext },
  robustness: { draws: 30, pass: ok.length, stats, rows, discomFloor: DISCOM_FLOOR, flexPositive: ok.filter(x => x.prices[0] > 0).length, waterTol: WATER_TOL },
  illustrative: { seed: illus.seed, params: { seed: illus.seed, rechargeScale: P0.rechargeScale, flexPrice: DESIGN.flexPrice, bonus: DESIGN.bonus }, controlParams: { seed: CTRL.seed, rechargeScale: CTRL.rechargeScale }, feasibleDesigns: PLAN.feasibleCount, planGrid, axis: N.AXIS,
    feeder: { pumps: DESIGN.pumps || 240, villages: 12, active: ck.tier1Villages, cropShift: ck.cropShiftVillages, lowCoverage: ck.lowCoverageVillages, notJoined: ck.notJoinedVillages, members: e.partN, memberHa: rd(e.partArea, 1), feederHa: rd(e.feederArea, 1) },
    water: { netVsTier0: rd(e.netVsStagger), netVsToday: rd(e.netM3Saved), m3PerHa: rd(e.m3PerHa), tier0VsToday: rd(-e.grossStag * 0.9) },
    energy: { kwhPerHa: rd(e.kwhPerHa), co2VsToday: rd(e.co2Saved), co2Tier0: rd(e.co2SavedStag) },
    grid: { firmMW: rd(e.firmMW, 3), peakToday: rd(res.seasons.rabi.today.peakMWavg, 3), peakTier0: rd(res.seasons.rabi.stagger.peakMWavg, 3), peakNeer: rd(res.seasons.rabi.neer.peakMWavg, 3), feederLimitMW: rd(res.seasons.rabi.neer.capMW, 3) },
    money: { flexPay: rd(e.flexPay), bonusPay: rd(e.bonusPay), farmerNetPer: rd(e.farmerNetPer), farmerGrossPer: rd(e.farmerGrossPer), discomNet: rd(e.discomNet), discomGross: rd(e.discomGross), discomPays: rd(e.discomPays), publicCost: rd(e.publicCost), publicPerM3: rd(e.publicPerM3, 2), waterContract: rd(e.waterContract), programme: Object.fromEntries(Object.entries(pc).map(([k, v]) => [k, rd(v)])), trc: rd(e.trc, 2), rim: rd(e.rim, 2), reg: e.reg },
    checks: { feasible: ck.feasible, water: ck.water, service: ck.service, discom: ck.discom, budget: ck.budget },
    seasons: seasonRows, profiles, villages, refusal: { reliefRabi: ladder('relief', 'rabi'), absorbRabi: ladder('absorb', 'rabi') } },
  scenarios, mv, mvExample: { farm: exampleFarm, shadow: exampleShadow, pilot: examplePilot, lines: exampleLines, feederWeekly },
  context, costs: { unit, shadowPilot: shadow, paidPilot: paid, perFeederYear, prototypeCashInr: 0 }, scale, compare
};
fs.writeFileSync(path.join(ROOT, 'results/r2_results.json'), JSON.stringify(out, null, 1));
const weatherLite = { site: W.site, source: W.source, method: W.method, representativeWeeks: W.representativeWeeks, sunHourly: W.sunHourly, rabiSeasons: W.rabiSeasons,
  monthly: Object.values(W.daily.reduce((m, d) => { const k = d.date.slice(0, 7); (m[k] = m[k] || { month: k, et0: 0, rain: 0, n: 0 }); m[k].et0 += d.et0; m[k].rain += d.rain; m[k].n++; return m; }, {})).map(m => ({ month: m.month, et0: rd(m.et0 / m.n, 2), rain: rd(m.rain, 1) })) };
fs.writeFileSync(path.join(ROOT, 'app/data.js'), '/* Generated by analysis/generate_results.cjs. Do not edit. */\nwindow.NU_RESULTS = ' + JSON.stringify(out) + ';\nwindow.NU_WEATHER = ' + JSON.stringify(weatherLite) + ';\n');
log('wrote results/r2_results.json and app/data.js');
console.log(JSON.stringify({ pass: ok.length, stats, illus: out.illustrative.feeder, water: out.illustrative.water, money: { farmer: e.farmerNetPer, discom: e.discomNet, perM3: e.publicPerM3, flex: DESIGN.flexPrice, bonus: DESIGN.bonus }, grid: out.illustrative.grid }, null, 0));
console.log('MV', JSON.stringify({ acc: mv.accuracy, settle: mv.settlement.captureRate, over: mv.settlement.overpayment, gaming: mv.gaming, share: mv.memberSaveShare }));
console.log('power', JSON.stringify(power));
console.log('costs', JSON.stringify(out.costs));
console.log('scale', JSON.stringify(scale));
console.log('flex>0 feeders', out.robustness.flexPositive);
scenarios.forEach(s => console.log(s.key.padEnd(13), s.feasible ? 'OK ' + s.prices.join('+') : 'NO DESIGN', s.why ? JSON.stringify(s.why) : '', 'active', s.active, 'members', s.partN, 'vsT0', s.netVsTier0, 'vsToday', s.netVsToday, 'farmer', s.farmerNetPer, 'discom', s.discomNet, 'MW', s.firmMW));
