// node test.cjs : adversarial tests for the Neer-Urja twin engine (v2). Each test checks a guarantee the deliverables
// rely on, not a number the code imposes. Exit code 1 on the first failure.
const assert = require('node:assert/strict');
const N = require('../core/engine.js');
const H = N.H, D = N.D;
const close = (a, b, tol = 1e-6, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), msg || `${a} != ${b}`);
const finite = (x, msg) => assert.ok(Number.isFinite(x), msg || `not finite: ${x}`);
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('ok', name); };

const base = N.run({});
const SC = [{}, { seed: 3 }, { pumps: 600, storage: 0.7 }, { hardRock: 1 }, { storage: 0, compliance: 0.7 }, { heat: 6, feederCap: 0.35 }, { rechargeCase: 'hi', enrolMode: 'individual' }, { cropShift: 0.6 }];

test('energy and water conservation, pump by pump and hour by hour', () => {
  for (const sc of SC) {
    const r = N.run(sc);
    for (const k of ['rabi', 'late', 'summer']) for (const pol of ['today', 'stagger', 'neer']) {
      const s = r.seasons[k][pol];
      close(s.load.reduce((a, b) => a + b, 0), s.kwh, 1e-6, `${k}/${pol}: load != kWh`);
      close(Array.from(s.perM3).reduce((a, b) => a + b, 0), s.m3, 1e-6, `${k}/${pol}: m3 sum`);
      const qs = pol === 'neer' ? r.seasons[k]._qs : r.population.pumps;
      const sim = pol === 'neer' ? r.seasons[k]._neer : pol === 'stagger' ? r.seasons[k]._stagSim : null;
      if (sim) qs.forEach((q, i) => { let kwh = 0; for (let h = 0; h < H; h++) kwh += sim.run[i][h] * q.kw; close(s.perM3[i], kwh * q.cf, 1e-6, 'm3 = kWh x pump factor'); });
      assert.ok(s.coverage >= 0 && s.coverage <= 1 + 1e-9);
    }
  }
});

test('finite tanks: stock stays within [0, capacity] and the balance closes', () => {
  for (const sc of SC) {
    const r = N.run(sc);
    for (const k of ['rabi', 'late', 'summer']) {
      const sim = r.seasons[k]._neer, t = sim.tank;
      close(t.start + t.in - t.out - t.loss, t.end, 1e-6, `${k}: tank balance`);
      for (const i in sim.inv) { const q = r.seasons[k]._qs[i]; for (let h = 0; h <= H; h++) { assert.ok(sim.inv[i][h] >= -1e-6, 'negative stock'); assert.ok(sim.inv[i][h] <= q.tankCap + 1e-3, 'stock above capacity'); } }
    }
  }
});

test('feeder limit holds for Tier 0 and Neer-Urja, overrides included', () => {
  for (const sc of SC) { const r = N.run(sc); for (const k of ['rabi', 'late', 'summer']) for (const pol of ['stagger', 'neer']) { const s = r.seasons[k][pol]; s.load.forEach((l, h) => assert.ok(l <= s.capMW * 1000 + 1e-6 + (pol === 'neer' ? r.seasons[k]._neer.boost[h] : 0), `${pol} over feeder limit`)); } }
});

test('participants are never scheduled in the evening peak; nonparticipants keep at least their Tier-0 supply, in the same hours', () => {
  for (const sc of SC) {
    const r = N.run(sc);
    for (const k of ['rabi', 'late', 'summer']) {
      const S = r.seasons[k], part = S.neer.part;
      for (let i = 0; i < part.length; i++) for (let h = 0; h < H; h++) {
        if (part[i] && h % 24 >= 18 && h % 24 < 22) assert.equal(S._neer.run[i][h], 0, 'participant in evening peak');
        if (!part[i] && !r.alloc.shifted[i]) assert.ok(S._neer.run[i][h] >= S._stagSim.run[i][h] - 1e-9 && (S._stagSim.run[i][h] > 0 || S._neer.run[i][h] === 0), 'nonparticipant lost Tier-0 supply or got new hours');
      }
    }
  }
});

test('operator never schedules beyond a participant allowance (conservative metered estimate)', () => {
  for (const sc of SC) { const r = N.run(sc); for (const [k, key] of [[0, 'rabi'], [1, 'late'], [2, 'summer']]) { const S = r.seasons[key]; S.neer.part.forEach((x, i) => { if (x) assert.ok(S._neer.used[i] <= r.alloc.capW[k][i] + 1e-6, 'allowance exceeded'); }); } }
});

test('water budgets are independent of crop demand: heat and storage never move them', () => {
  const a = N.run({ heat: 0 }), b = N.run({ heat: 4 }), c = N.run({ storage: 0.1 }), d = N.run({ storage: 0.7 });
  for (const r of [b, c, d]) {
    r.hydrology.forEach((u, v) => { close(u.cases.mid.EGR, a.hydrology[v].cases.mid.EGR, 1e-12, 'EGR moved'); close(r.alloc.kappa[v], a.alloc.kappa[v], 1e-12, 'kappa moved'); });
    r.alloc.capW.forEach((row, k) => row.forEach((x, i) => close(x, a.alloc.capW[k][i], 1e-12, 'allowance moved')));
  }
  // ...while heat does raise crop demand.
  const need = r => r._ctx.farm0[2].reduce((s, f) => s + f.need, 0);
  close(need(b) / need(a), 1 + 0.035 * 4, 1e-9, 'heat must scale crop need');
});

test('allocation: kappa = pool x glide / (feeder claim + other connections), and the glide reaches 100%', () => {
  const r = base, p = r.parameters;
  r.hydrology.forEach((u, v) => {
    const ids = r.population.villages[v].pumps, claim = N.WEEKS && ids.reduce((s, i) => s + N.SEASONS.reduce((t, ss, k) => t + ss.weeks * r.alloc.capW[k][i] / r.alloc.kappa[v], 0), 0);
    close(r.alloc.kappa[v] * claim * (1 + u.nOther / u.nF), u.cases.mid.pool * N.glide(p), 1e-9, 'kappa identity');
  });
  assert.equal(N.glide(N.params({ allocYear: 5 })), 1);
});

test('village caps hold in every active village, counting nonparticipants, in a feasible design', () => {
  for (const sc of [{}, { seed: 2 }, { seed: 6 }, { rechargeCase: 'hi' }]) {
    const pl = N.plan(sc); if (!pl.best) continue;
    const r = N.run(Object.assign({}, sc, { flexPrice: pl.best.flexPrice, bonus: pl.best.bonus }));
    for (const k of ['rabi', 'late', 'summer']) r.seasons[k].neer.villages.forEach(v => { if (v.status === 'active') assert.ok(v.m3 <= v.budget + 1e-6, `${v.name} over budget in ${k}`); });
  }
});

test('every participant meets the individual crop-service floor in a feasible design', () => {
  const r = base; assert.ok(r.checks.feasible, 'default design must be feasible');
  for (const k of ['rabi', 'late', 'summer']) { const S = r.seasons[k]; S.neer.part.forEach((x, i) => { if (!x || !S._farm[i].need) return; const fl = N.serviceFloor(S._farm[i], S.today.cov[i], S.today.minDay[i]); assert.ok(S.neer.cov[i] >= fl.week - 1e-9 && S.neer.minDay[i] >= fl.day - 1e-9, 'service floor'); }); }
});

test('soft cap: an overriding participant forfeits the water bonus that week', () => {
  const r = N.run({ compliance: 0.5 });
  let n = 0; for (const k of ['rabi', 'late', 'summer']) { const S = r.seasons[k]; S.neer.part.forEach((x, i) => { if (x && S._neer.override[i]) { n++; assert.equal(S.neer.perBonus[i], 0); } }); }
  assert.ok(n > 0, 'expected some overrides at 50% compliance');
});

test('flex credits pay only verified service against the Tier-0 baseline', () => {
  const r = base, p = r.parameters;
  for (const k of ['rabi', 'late', 'summer']) { const S = r.seasons[k]; S.neer.part.forEach((x, i) => { if (!x) return; close(S.neer.perFlex[i], p.flexPrice * (Math.max(0, S.stagger.perPeak[i] - S.neer.perPeak[i]) + Math.max(0, S.neer.perSurplus[i] - S.stagger.perSurplus[i])), 1e-9); }); }
});

test('events: zero delivery earns zero; offers never exceed baseline (relief) or feeder room (absorb); refusals name a binding constraint', () => {
  const r = N.run({ respProb: 0 });
  for (const dir of ['relief', 'absorb']) for (const season of ['rabi', 'late']) {
    const e = N.eventEnvelope(r, { season, direction: dir, requestMW: 5 });
    assert.equal(e.deliveredMW, 0); assert.equal(e.payment, 0);
    assert.ok(e.acceptedMW <= e.offeredMW + 1e-9 && e.offeredMW >= 0);
    if (dir === 'relief') assert.ok(e.offeredMW <= e.baselineMW + 1e-9, 'relief beyond baseline');
    assert.ok(e.refusedMW > 0 && e.binding, 'a refusal must carry a reason');
  }
  const S = base.seasons.rabi, ab = N.eventEnvelope(base, { season: 'rabi', direction: 'absorb', requestMW: 5 });
  const win = [ab.day * 24 + ab.start]; for (let j = 1; j < ab.hours; j++) win.push(win[0] + j);
  const np = Math.max(...win.map(h => S.neer.load[h] - S.neer.part.reduce((a, x, i) => a + (x ? S._neer.run[i][h] * S._qs[i].kw : 0), 0)));
  assert.ok(ab.baselineMW + ab.offeredMW <= S.neer.capMW - np / 1000 + 1e-6, 'absorb offer beyond feeder room');
});

test('regulatory value is conditional on financial year and shortfall', () => {
  assert.equal(N.regulatory(N.params({ fy: '2026-27' }), 1).counted, 0);
  const p = N.params({ fy: '2027-28', otherPortfolioMW: 0 }); close(N.regulatory(p, 0.5).penaltyAvoided, 0.5 * N.RS_PER_MW);
  const q = N.params({ fy: '2027-28', otherPortfolioMW: 5000 }); assert.equal(N.regulatory(q, 0.5).counted, 0, 'no shortfall: incentive is contingent, not counted');
  assert.ok(N.regulatory(N.params({ fy: '2027-28', otherPortfolioMW: 5000, countIncentive: true }), 0.5).counted > 0);
  assert.equal(N.run({ fy: '2026-27' }).econ.reg.counted, 0);
});

test('payer split: the DISCOM is never worse off than under Tier 0; the state budget is enforced', () => {
  for (const sc of [{}, { seed: 4 }, { seed: 7 }]) {
    const r = N.run(sc), e = r.econ; assert.ok(e.topUp >= 0);
    if (e.discomPays > 0 && e.discomGross <= 0) assert.equal(r.checks.discom, false, 'a DISCOM paying for nothing must fail the check');
    const pl = N.plan(sc); if (pl.best) { const f = N.run(Object.assign({}, sc, { flexPrice: pl.best.flexPrice, bonus: pl.best.bonus })).econ; assert.ok(f.discomNet >= 0, 'feasible design leaves the DISCOM worse off'); }
  }
  assert.equal(N.run({ publicCapPer: 0 }).checks.feasible, false);
});

test('the planner returns no design when none exists', () => {
  assert.equal(N.plan({ rechargeCase: 'lo' }).best, null, 'low recharge: every village fails the allowance test');
  assert.equal(N.plan({ kappaMin: 3 }).best, null);
  assert.equal(N.plan({ publicCapPer: 0 }).best, null);
});

test('extreme inputs give finite, bounded outputs and no invented water-table levels', () => {
  for (const sc of [{ heat: 8, pumps: 1200, hardRock: 1, storage: 0, feederCap: 0.3 }, { pumps: 60, storage: 1, heat: 0, rechargeCase: 'hi' }, { compliance: 0, meterSd: 0.3 }]) {
    const r = N.run(sc);
    r.aquifer.forEach(a => { for (const pol of ['today', 'stagger', 'neer']) { finite(a[pol].soe.mid); assert.ok(a[pol].soe.mid > 0); finite(a[pol].wt.lo); finite(a[pol].wt.hi); assert.ok(a[pol].wt.lo <= a[pol].wt.hi); } assert.equal(a.path, undefined, 'no multi-year depth path'); });
    for (const k of ['rabi', 'late', 'summer']) { const s = r.seasons[k].neer; assert.ok(s.coverage >= 0 && s.coverage <= 1 + 1e-9); finite(s.kwh); }
    for (const v of Object.values(r.econ)) if (typeof v === 'number') assert.ok(!Number.isNaN(v), 'NaN in econ');
  }
});

test('determinism', () => { assert.deepEqual(N.run({ seed: 5 }).seasons.rabi.neer.load, N.run({ seed: 5 }).seasons.rabi.neer.load); });

test('robustness summary is well formed', () => { const rb = N.robustness({}, [1, 2, 3]); assert.equal(rb.n, 3); assert.ok(rb.passRate >= 0 && rb.passRate <= 1); });

console.log(`\nAll ${passed} adversarial tests passed.`);
