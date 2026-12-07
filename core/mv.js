/* Neer-Urja R2: measurement, verification and settlement (M&V).
   The question this module answers: "How do we know a farmer really saved water, before anyone is paid?"

   1. Meter data. Every member pump has a logger (kWh) and a one-time flow test (litres per kWh). We simulate those
      logs for a real-weather shadow season (rabi 2023-24) and pilot season (rabi 2024-25) for Dudu block. Pumping
      follows real daily crop water need (NASA POWER + FAO-56), the farm's habit, and random shocks.
   2. Baseline model. For each pump, a weather-normalised regression fitted on the shadow season:
        weekly kWh = a + b x (weekly crop water need, mm)
      pooled towards its village's slope (shrinkage) so 16 weeks of data are enough. It predicts what the pump would
      have used in the pilot season without Neer-Urja. This is the standard M&V approach for energy savings
      (IPMVP Option C, ASHRAE Guideline 14), applied to pumps.
   3. Control feeder. A matched feeder with no programme corrects for anything the weather model misses
      (difference-in-differences).
   4. Conservative settlement. Saving = adjusted baseline - metered use, minus one standard error, never below zero,
      forfeited in any week the farmer overrode the schedule, and nothing is paid on weeks with missing data.
   5. Gaming checks. (a) Windfall: paying against a village average pays low users for nothing (Gujarat 2016).
      (b) Baseline inflation: a farmer pumps extra during the shadow season to raise his baseline. Flagged against
      peers with the same crop need and capped.
   6. Pilot power. How small a saving can 2, 4 or 6 treatment feeders (with as many controls) detect? */
(function (root) {
  'use strict';
  function rng(seed) { let s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
  const sum = (a, f) => { let s = 0; for (let i = 0; i < a.length; i++) s += f ? f(a[i], i) : a[i]; return s; };
  const mean = a => a.length ? sum(a) / a.length : 0;
  const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : NaN; };

  // Assumptions (labelled; ranges tested in tests/test_r2.cjs and docs/ASSUMPTIONS.md).
  const MV_DEFAULTS = {
    seed: 7,
    dailyNoise: 0.18,        // day-to-day variation in a farm's pumping around its habit (SD, share)
    villageShock: 0.05,      // village-season shock (SD): local events, labour, power quality
    feederShock: 0.05,       // feeder-season shock (SD): supply hours, outages
    regionShock: 0.06,       // shock common to both feeders in a season (SD): prices, policy, anything weather misses
    outageDays: 0.04,        // share of days a feeder has no supply
    loggerGap: 0.03,         // share of pump-weeks with incomplete logger data (not paid that week)
    flowTestSd: 0.07,        // pump-factor error after a flow test (same as the engine's meterSd)
    compliance: 0.9,         // share of member-weeks that follow the schedule (else override, payment forfeited)
    inflators: 0.15,         // share of members who pump extra in the shadow season to inflate their baseline
    inflateBy: 0.25,         // how much extra they pump (+25%)
    flagRatio: 1.2,          // flag if method-adjusted water per mm of crop need exceeds 1.2 x the village peer median
    capRatio: 1.1,           // a flagged baseline is capped at 1.1 x the peer median (the farm keeps a 10% margin)
    logModel: 'weather',     // 'weather' = pumping follows daily crop need; 'turns' = hostile test: fixed irrigation turns every 10-14 days
    bonus: 2.0, flexPrice: 3.5
  };

  function weekly(series) {
    const weeks = [];
    for (let i = 0; i + 7 <= series.length; i += 7) {
      const w = series.slice(i, i + 7);
      weeks.push({ start: w[0].date, need: sum(w, d => Math.max(0, d.etc - d.effRain)), etc: sum(w, d => d.etc), days: w });
    }
    return weeks;
  }

  // One feeder's pumps for M&V: from the planning engine's population (kW, pump factor, area, method, habit).
  function pumpsFromEngine(res, treated) {
    const pop = res.population, part = res.seasons.rabi.neer.part, today = res.seasons.rabi.today, neer = res.seasons.rabi.neer;
    return pop.pumps.map((q, i) => ({ id: i, v: q.v, village: pop.villages[q.v].name, kw: q.kw, cf: q.cf, area: q.area, irrEff: q.irrEff, over: q.over, flow: q.flow,
      member: treated ? !!part[i] : false,
      // The engine's planned weekly saving share for this pump in January (allowance + schedule + levelling); 0 for non-members.
      saveShare: treated && part[i] && today.perM3[i] > 0 ? Math.max(0, Math.min(0.6, 1 - neer.perM3[i] / today.perM3[i])) : 0,
      flexWeek: treated && part[i] ? (neer.perFlex ? neer.perFlex[i] : 0) : 0 }));
  }

  // Simulate daily logger data for one feeder over a season. Returns weekly true m3, metered kWh and flags per pump.
  function simulateSeason(pumps, weeks, o, r, shocks, opt) {
    const nV = Math.max(...pumps.map(p => p.v)) + 1;
    const vShock = Array.from({ length: nV }, () => gauss(r) * o.villageShock);
    const outage = weeks.map(w => w.days.map(() => r() < o.outageDays));
    return pumps.map(p => {
      const inflate = opt.shadow && p.inflator ? 1 + o.inflateBy : 1;
      // Hostile log model: the farmer irrigates in fixed turns (every 10-14 days, two days per turn) sized to the season's
      // average need, ignoring week-to-week weather. A weather regression should do badly here.
      const allDays = weeks.flatMap(w => w.days), avgNeed = mean(allDays.map(d => Math.max(0, d.etc - d.effRain)));
      const hostile = o.logModel === 'turns', period = hostile ? 10 + Math.floor(r() * 5) : 12, phase = hostile ? Math.floor(r() * period) : 0; let dayNo = 0;
      const out = weeks.map((w, wi) => {
        let m3 = 0, habit = 0;
        w.days.forEach((d, di) => {
          if (outage[wi][di]) return;
          const turn = (dayNo++ + phase) % period < 2;
          const need = o.logModel === 'turns' ? (turn ? p.area * 10 * avgNeed * period / 2 / p.irrEff : 0) : p.area * 10 * Math.max(0, d.etc - d.effRain) / p.irrEff;
          const h = need * p.over * (1 + shocks.feeder + shocks.region + vShock[p.v]) * Math.max(0.2, 1 + gauss(r) * o.dailyNoise);
          const cap = p.flow * 6;   // six-hour supply block
          habit += Math.min(cap, h * inflate);
          m3 += Math.min(cap, h * inflate);
        });
        let override = false;
        if (opt.treat && p.member) {
          override = r() > o.compliance;
          if (!override) m3 = habit * (1 - p.saveShare);
        }
        const kwh = m3 / p.cf;
        const gap = r() < o.loggerGap;
        return { m3, kwh: kwh * (1 + gauss(r) * 0.01), override, gap, habitM3: habit };
      });
      return out;
    });
  }

  // Ordinary least squares y = a + b x.
  function ols(x, y) {
    const n = x.length, mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
    const b = sxx > 0 ? sxy / sxx : 0, a = my - b * mx;
    const res = y.map((yi, i) => yi - a - b * x[i]), s = Math.sqrt(sum(res, e => e * e) / Math.max(1, n - 2));
    return { a, b, s, n, mx, sxx };
  }

  // Fit each pump's baseline on the shadow season, with shrinkage of the slope towards the village's pooled slope.
  // Pumps flagged for baseline inflation are capped at the peer median intensity (water per mm of need per ha) x 1.1.
  function fitBaselines(pumps, shadowWeeks, shadowLogs, o) {
    const x = shadowWeeks.map(w => w.need);
    const fits = pumps.map((p, i) => { const y = shadowLogs[i].map(l => l.gap ? NaN : l.kwh); const xs = x.filter((_, k) => Number.isFinite(y[k])), ys = y.filter(Number.isFinite); return ols(xs, ys); });
    // Water intensity: metered m3 per (mm of crop need x ha), corrected for the irrigation method the Jal Sathi records
    // at enrolment (flood needs more water than drip for the same crop). Comparable across farm sizes and methods.
    const intensity = pumps.map((p, i) => p.irrEff * sum(shadowLogs[i], l => l.gap ? 0 : l.kwh * p.cf) / Math.max(1e-9, p.area * sum(shadowWeeks, (w, k) => shadowLogs[i][k].gap ? 0 : w.need)));
    const villages = [...new Set(pumps.map(p => p.v))];
    const peer = {}, pooled = {};
    villages.forEach(v => {
      const ids = pumps.filter(p => p.v === v).map(p => p.id);
      peer[v] = median(ids.map(i => intensity[i]));
      pooled[v] = median(ids.map(i => fits[i].b / Math.max(1e-9, pumps[i].area)));   // slope per ha
    });
    return pumps.map((p, i) => {
      const f = fits[i], prior = pooled[p.v] * p.area, w = f.sxx / (f.sxx + 4 * (f.s * f.s) / Math.max(1e-9, (0.25 * prior) ** 2));
      const b = w * f.b + (1 - w) * prior, a = mean(shadowLogs[i].filter(l => !l.gap).map(l => l.kwh)) - b * f.mx;
      const flagged = intensity[i] > o.flagRatio * peer[p.v];
      const cap = flagged ? (o.capRatio * peer[p.v]) / intensity[i] : 1;   // scale a flagged baseline down to capRatio x peer median
      return { a: a * cap, b: b * cap, s: f.s * cap, flagged, intensity: intensity[i], peer: peer[p.v], n: f.n, mx: f.mx, sxx: f.sxx };
    });
  }

  const predict = (bl, need) => Math.max(0, bl.a + bl.b * need);

  // Accuracy of the baseline on untreated pumps (control feeder) in the pilot season: CV(RMSE) and NMBE.
  function accuracy(pumps, baselines, weeks, logs) {
    const actW = [], preW = [], actS = [], preS = [];
    pumps.forEach((p, i) => {
      let as = 0, ps = 0;
      weeks.forEach((w, k) => { const l = logs[i][k]; if (l.gap) return; const pr = predict(baselines[i], w.need); actW.push(l.kwh); preW.push(pr); as += l.kwh; ps += pr; });
      actS.push(as); preS.push(ps);
    });
    const m = (act, pre) => { const mu = mean(act), rm = Math.sqrt(sum(act, (a, i) => (a - pre[i]) ** 2) / Math.max(1, act.length - 1)); return { cvrmse: rm / mu, nmbe: sum(act, (a, i) => a - pre[i]) / (act.length * mu) }; };
    return { weeklyPump: m(actW, preW), seasonPump: m(actS, preS), feeder: { actual: sum(actS), predicted: sum(preS), bias: sum(preS) / sum(actS) - 1 } };
  }

  function run(input) {
    const o = Object.assign({}, MV_DEFAULTS, input.options || {});
    const r = rng(o.seed);
    const shadowWeeks = weekly(input.weather.rabiSeasons['2023-24']), pilotWeeks = weekly(input.weather.rabiSeasons['2024-25']);
    const T = pumpsFromEngine(input.treated, true), C = pumpsFromEngine(input.control, false);
    T.forEach(p => { p.inflator = p.member && r() < o.inflators; p.pfErr = gauss(r) * o.flowTestSd; });
    const region = { shadow: gauss(r) * o.regionShock, pilot: gauss(r) * o.regionShock };
    const sh = { T: { feeder: gauss(r) * o.feederShock, region: region.shadow }, C: { feeder: gauss(r) * o.feederShock, region: region.shadow } };
    const pi = { T: { feeder: gauss(r) * o.feederShock, region: region.pilot }, C: { feeder: gauss(r) * o.feederShock, region: region.pilot } };
    const logs = {
      Tshadow: simulateSeason(T, shadowWeeks, o, r, sh.T, { shadow: true }), Tpilot: simulateSeason(T, pilotWeeks, o, r, pi.T, { treat: true }),
      Cshadow: simulateSeason(C, shadowWeeks, o, r, sh.C, {}), Cpilot: simulateSeason(C, pilotWeeks, o, r, pi.C, {})
    };
    const blT = fitBaselines(T, shadowWeeks, logs.Tshadow, o), blC = fitBaselines(C, shadowWeeks, logs.Cshadow, Object.assign({}, o, { flagRatio: Infinity }));
    const acc = accuracy(C, blC, pilotWeeks, logs.Cpilot);
    // Naive baseline for comparison: last season's average week, no weather normalisation.
    const naive = C.map((p, i) => mean(logs.Cshadow[i].filter(l => !l.gap).map(l => l.kwh)));
    const naiveAct = sum(C, (p, i) => sum(logs.Cpilot[i], l => l.gap ? 0 : l.kwh)), naivePre = sum(C, (p, i) => sum(logs.Cpilot[i], l => l.gap ? 0 : naive[i]));
    // Control correction (difference-in-differences factor): how far reality ran from the model on the control feeder.
    const ctrlFactor = acc.feeder.actual / acc.feeder.predicted;

    // Settlement, member by member. Weekly: an advance of 80% of the point estimate of water saved (paid only in weeks
    // the farmer followed the schedule and the logger reported). Season end: a true-up to the lower confidence bound
    // of the season's saving (point estimate minus one standard error); a negative true-up is recovered from advances.
    const lines = [], seasonRows = [];
    let paidWater = 0, paidFlex = 0, trueSaved = 0, verifiedSaved = 0, forfeited = 0, overrideWeeks = 0, gapWeeks = 0, advances = 0, recovered = 0;
    let cfPred = 0, cfPredRaw = 0, cfTrue = 0;
    T.forEach((p, i) => {
      if (!p.member) return;
      const bl = blT[i], pfEst = p.cf * (1 + (p.pfErr || 0));
      let pointKwh = 0, nValid = 0, adv = 0, trueP = 0;
      pilotWeeks.forEach((w, k) => {
        const l = logs.Tpilot[i][k];
        const cf = ctrlFactor * predict(bl, w.need);          // counterfactual kWh, control-corrected
        cfPred += cf; cfPredRaw += predict(bl, w.need); cfTrue += l.habitM3 / p.cf;
        const point = cf - l.kwh, m3 = Math.max(0, point) * pfEst;
        const ok = !l.override && !l.gap, a = ok ? 0.8 * o.bonus * m3 : 0;
        if (ok) { pointKwh += point; nValid++; }
        if (l.override) { forfeited += o.bonus * m3; overrideWeeks++; }
        if (l.gap) gapWeeks++;
        const truth = Math.max(0, l.habitM3 - l.m3);
        trueSaved += truth; if (ok) trueP += truth;
        const flex = l.gap ? 0 : p.flexWeek;
        adv += a; paidFlex += flex;
        lines.push({ pump: p.id, village: p.village, week: w.start, meteredKwh: l.kwh, baselineKwh: cf, savedM3: ok ? m3 : 0, trueM3: truth, override: l.override, gap: l.gap, water: a, flex, flagged: bl.flagged, inflator: !!p.inflator });
      });
      const seSeason = bl.s * Math.sqrt(Math.max(1, nValid));
      const finalM3 = Math.max(0, pointKwh - seSeason) * pfEst, finalPay = o.bonus * finalM3, trueUp = finalPay - adv;
      if (trueUp < 0) recovered += -trueUp;
      advances += adv; paidWater += finalPay; verifiedSaved += finalM3;
      seasonRows.push({ pump: p.id, village: p.village, weeksPaid: nValid, advances: adv, finalM3, finalPay, trueUp, trueM3: trueP, flagged: bl.flagged, inflator: !!p.inflator });
    });

    // Gaming check A: windfall under a naive "village average" baseline.
    // Low users are paid for being below average although they changed nothing. Measured on the control feeder,
    // where nobody changed anything, so every rupee paid is a windfall.
    const ctrlSeason = C.map((p, i) => sum(logs.Cpilot[i], l => l.gap ? 0 : l.kwh * p.cf));
    const perHa = C.map((p, i) => ctrlSeason[i] / p.area), vAvg = {};
    [...new Set(C.map(p => p.v))].forEach(v => { const ids = C.filter(p => p.v === v).map(p => p.id); vAvg[v] = mean(ids.map(i => perHa[i])); });
    // Half the pumps (the lowest users) "enrol" voluntarily, as in Gujarat.
    const sorted = C.map((p, i) => i).sort((a, b) => perHa[a] / vAvg[C[a].v] - perHa[b] / vAvg[C[b].v]);
    const volunteers = sorted.slice(0, Math.round(C.length * 0.3));
    const windfallNaive = sum(volunteers, i => o.bonus * Math.max(0, vAvg[C[i].v] * C[i].area - ctrlSeason[i]));
    const windfallOurs = sum(volunteers, i => { const bl = blC[i]; return o.bonus * C[i].cf * Math.max(0, sum(pilotWeeks, (w, k) => logs.Cpilot[i][k].gap ? 0 : Math.max(0, ctrlFactor * predict(bl, w.need) - logs.Cpilot[i][k].kwh - bl.s))); });
    // Gaming check B: baseline inflation detection on the treated feeder.
    const members = T.filter(p => p.member), infl = members.filter(p => p.inflator), honest = members.filter(p => !p.inflator);
    const caught = infl.filter(p => blT[p.id].flagged).length, falseFlags = honest.filter(p => blT[p.id].flagged).length;
    const inflPaid = sum(seasonRows.filter(x => x.inflator), x => x.finalPay);
    const inflTrue = sum(seasonRows.filter(x => x.inflator), x => o.bonus * x.trueM3);

    const totalTrueWaterValue = sum(seasonRows, x => o.bonus * x.trueM3);
    return {
      options: o, weeks: { shadow: shadowWeeks.map(w => ({ start: w.start, need: +w.need.toFixed(1) })), pilot: pilotWeeks.map(w => ({ start: w.start, need: +w.need.toFixed(1) })) },
      seasonNeed: { shadow: sum(shadowWeeks, w => w.need), pilot: sum(pilotWeeks, w => w.need) },
      accuracy: acc, naive: { bias: naivePre / naiveAct - 1 }, ctrlFactor,
      settlement: { members: members.length, lines, seasonRows, paidWater, paidFlex, advances, recovered, trueSaved, verifiedSaved, forfeited, overrideWeeks, gapWeeks, captureRate: paidWater / Math.max(1, totalTrueWaterValue), overpayment: paidWater / Math.max(1, totalTrueWaterValue) - 1, honestPaidVsTrue: sum(seasonRows.filter(x => !x.inflator), x => x.finalPay) / Math.max(1, sum(seasonRows.filter(x => !x.inflator), x => o.bonus * x.trueM3)) },
      counterfactual: { uncorrectedBias: cfPredRaw / cfTrue - 1, correctedBias: cfPred / cfTrue - 1 },
      gaming: { windfallNaive, windfallOurs, volunteers: volunteers.length, inflators: infl.length, caught, falseFlags, honest: honest.length, inflPaid, inflTrue },
      treated: T, control: C, baselines: blT, logs
    };
  }

  // Pilot power: village-level difference-in-differences across K treatment and K control feeders.
  // The noise in a village's season-on-season change comes from the same shocks as above, plus pump noise averaged
  // over the village's members (n pumps). Simulated, not a formula, so clustering is respected.
  function power(opt) {
    const o = Object.assign({ feeders: [2, 4, 6], villagesPerFeeder: 4, pumpsPerVillage: 15, effects: [0.05, 0.10, 0.15, 0.20], reps: 2000, pumpSeasonSd: 0.12, seed: 3 }, MV_DEFAULTS, opt || {});
    const r = rng(o.seed), z = 1.96, out = [];
    for (const K of o.feeders) {
      const row = { feeders: K, villages: K * o.villagesPerFeeder, power: {} };
      for (const eff of o.effects) {
        let hits = 0;
        for (let rep = 0; rep < o.reps; rep++) {
          const vill = arm => { const xs = []; for (let f = 0; f < K; f++) { const fs = gauss(r) * o.feederShock * Math.SQRT2; for (let v = 0; v < o.villagesPerFeeder; v++) xs.push((arm ? -eff : 0) + fs + gauss(r) * o.villageShock * Math.SQRT2 + gauss(r) * o.pumpSeasonSd * Math.SQRT2 / Math.sqrt(o.pumpsPerVillage)); } return xs; };
          // Feeder means are the unit of inference (conservative: villages on one feeder share its shock).
          const fm = xs => { const m = []; for (let f = 0; f < K; f++) m.push(mean(xs.slice(f * o.villagesPerFeeder, (f + 1) * o.villagesPerFeeder))); return m; };
          const t = fm(vill(true)), c = fm(vill(false));
          const d = mean(c) - mean(t), sv = a => sum(a, x => (x - mean(a)) ** 2) / Math.max(1, a.length - 1);
          const se = Math.sqrt(sv(t) / K + sv(c) / K);
          const tcrit = { 2: 4.303, 4: 2.447, 6: 2.228 }[K] || z;   // t, df = 2K-2
          if (d / se > tcrit) hits++;
        }
        row.power[eff] = hits / o.reps;
      }
      out.push(row);
    }
    return out;
  }

  // DBT-ready settlement file (one line per member per payer), pseudonymous IDs only.
  function dbtCsv(settle, prefix) {
    const flexBy = {};
    settle.lines.forEach(l => { flexBy[l.pump] = (flexBy[l.pump] || 0) + l.flex; });
    const rows = [['beneficiary_ref', 'village', 'payer', 'scheme_head', 'amount_inr', 'basis', 'evidence']];
    settle.seasonRows.forEach(x => {
      const id = (prefix || 'NU-DUDU-') + String(x.pump).padStart(4, '0');
      if (flexBy[x.pump] > 0) rows.push([id, x.village, 'DISCOM (JVVNL) DF/DSM cell', 'Flexibility credit', flexBy[x.pump].toFixed(0), 'verified kWh moved vs published Tier-0 blocks', 'feeder and logger event data']);
      if (x.finalPay > 0) rows.push([id, x.village, 'State water programme', 'Groundwater saving payment (season total)', x.finalPay.toFixed(0), `${x.finalM3.toFixed(0)} m3 at lower confidence bound; ${x.weeksPaid} weeks on schedule; advances ${x.advances.toFixed(0)}`, 'logger + flow test + control feeder']);
    });
    return rows.map(r => r.map(v => /[",]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(',')).join('\n');
  }

  const api = { MV_DEFAULTS, weekly, pumpsFromEngine, simulateSeason, ols, fitBaselines, accuracy, run, power, dbtCsv, predict };
  root.NeerMV = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
