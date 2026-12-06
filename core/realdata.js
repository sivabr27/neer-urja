/* Neer-Urja R2: turns real public data for one Rajasthan block into planning-engine inputs.
   Inputs (all in data/real/, produced by data/pipeline/*.py):
   - CGWB Dynamic Ground Water Resources of Rajasthan 2023, block annexure row for the chosen block (real).
   - NASA POWER daily weather -> FAO-56 crop water need for the engine's three representative weeks (real data, FAO method).
   What it produces:
   - etcOverride: each season's crop water need range. The centre is the real 3-year monthly mean; the spread across
     farms (sowing date, variety) keeps R1's relative width, which is an assumption.
   - rechargeScale: village recharge scaled so the synthetic feeder's modelled stage of extraction equals the block's
     published stage (calibration target, not a free parameter). */
(function (root) {
  'use strict';
  const SPREAD = { rabi: 0.14, late: 0.10, summer: 0.08 };   // half-width of R1 ranges relative to their midpoint

  function etcFromWeather(weather) {
    const w = weather.representativeWeeks, o = {};
    for (const k of ['rabi', 'late', 'summer']) { const m = w[k].meanEtc; o[k] = [+(m * (1 - SPREAD[k])).toFixed(2), +(m * (1 + SPREAD[k])).toFixed(2)]; }
    return o;
  }

  function stageToday(N, params) {
    const r = N.run(params), a = r.aquifer;
    return a.reduce((s, u) => s + u.today.total, 0) / a.reduce((s, u) => s + u.EGR, 0);
  }

  // Bisection on rechargeScale: modelled stage falls as recharge rises.
  function calibrate(N, base, targetStage) {
    let lo = 0.5, hi = 2.0;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2, s = stageToday(N, Object.assign({}, base, { rechargeScale: mid }));
      if (s > targetStage) lo = mid; else hi = mid;
    }
    const scale = (lo + hi) / 2;
    return { rechargeScale: +scale.toFixed(4), modelledStage: stageToday(N, Object.assign({}, base, { rechargeScale: scale })) };
  }

  // block: one parsed CGWB row (ham units; 1 ham = 10,000 m3).
  function blockFacts(block) {
    const toMm = ham => ham * 1e4 / (block.recharge_worthy_ha * 1e4) * 1000;
    return {
      name: block.name, category: block.category, stage: block.stage_pct / 100,
      areaHa: block.area_ha, rechargeWorthyHa: block.recharge_worthy_ha,
      rechargeHam: block.total_recharge_ham, naturalDischargeHam: block.natural_discharge_ham, extractableHam: block.extractable_ham,
      irrigationHam: block.extr_irrigation_ham, industrialHam: block.extr_industrial_ham, domesticHam: block.extr_domestic_ham, totalExtractionHam: block.total_extraction_ham,
      rechargeMm: +toMm(block.total_recharge_ham).toFixed(1), extractableMm: +toMm(block.extractable_ham).toFixed(1), extractionMm: +toMm(block.total_extraction_ham).toFixed(1),
      irrigationShare: block.extr_irrigation_ham / block.total_extraction_ham, domesticShare: block.extr_domestic_ham / block.total_extraction_ham,
      overdraftHam: block.total_extraction_ham - block.extractable_ham
    };
  }

  function buildProfile(N, block, weather) {
    const facts = blockFacts(block), etcOverride = etcFromWeather(weather);
    const cal = calibrate(N, { etcOverride }, facts.stage);
    return { block: facts, etcOverride, rechargeScale: cal.rechargeScale, modelledStageToday: +cal.modelledStage.toFixed(4),
      r1Etc: Object.fromEntries(N.SEASONS.map(s => [s.key, s.etc])), realEtcMean: Object.fromEntries(['rabi', 'late', 'summer'].map(k => [k, weather.representativeWeeks[k].meanEtc])) };
  }

  const api = { etcFromWeather, calibrate, blockFacts, buildProfile, stageToday, SPREAD };
  root.NeerReal = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
