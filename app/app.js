/* Neer-Urja R2 app: five screens on one engine. Data: window.NU_RESULTS (generated), window.NU_WEATHER (real). */
(function () {
  'use strict';
  const R = window.NU_RESULTS, WX = window.NU_WEATHER, N = window.NeerUrja, MV = window.NeerMV, C = window.NUCharts;
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const lakh = v => (v / 1e5).toFixed(v >= 1e6 ? 1 : 2).replace(/\.?0+$/, '') + ' lakh';
  const inr = v => '₹' + Math.round(v).toLocaleString('en-IN');
  const num = (v, d = 0) => Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });
  const pct = (v, d = 0) => (v * 100).toFixed(d) + '%';
  const rng3 = (a, f) => `${f(a[1])} <span class="small">(P10–P90 ${f(a[0])} to ${f(a[2])})</span>`;
  const B = { real: '<span class="badge real">Real data</span>', derived: '<span class="badge derived">Derived</span>', assumed: '<span class="badge assumed">Assumption</span>', sim: '<span class="badge sim">Simulated</span>', built: '<span class="badge built">Built</span>' };
  const S = R.robustness.stats, IL = R.illustrative, BL = R.block;
  const BASEP = Object.assign({ etcOverride: R.profile.etcOverride, cropFracOverride: { summer: R.profile.summerShare } }, IL.params);
  const CTRLP = Object.assign({}, BASEP, IL.controlParams);
  let RES = null, RESC = null;
  const live = () => RES || (RES = N.run(BASEP));
  const liveC = () => RESC || (RESC = N.run(CTRLP));
  const STATUS = { active: ['Joined (allowance + schedule)', 'ok'], cropShift: ['Crop-shift and recharge track', 'mid'], lowCoverage: ['Not protected: non-members would break the cap', 'no'], notJoined: ['Offered, did not join', 'no'] };
  const BIND = { baseline: 'Members have no more movable load in that window: everything they were going to pump there is already moved. The rest of the load belongs to non-members, whose supply is never touched.',
    noStorage: 'Members without a tank or pond cannot take extra noon power without losing water to evaporation, so they are not offered.', feeder: 'The feeder or transformer is already full in the hours the load would move to.',
    waterCap: 'Moving or adding this load would push a member or a village over its weekly water allowance.', tankFull: 'Tanks and ponds are already full.', offline: 'Controllers are offline.', served: 'Crops are already watered for the day.', nonparticipants: 'The remaining load belongs to non-members.' };

  // ---------- navigation ----------
  const TABS = [['start', 'Start here'], ['block', 'Real block: Dudu'], ['grid', 'Power company console'], ['field', 'Jal Sathi + farmer'], ['mv', 'Measure + pay'], ['hood', 'Under the hood']];
  const drawn = {};
  function show(id) {
    $$('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === id));
    $$('section.view').forEach(s => s.classList.toggle('on', s.id === id));
    if (!drawn[id]) { drawn[id] = true; VIEWS[id](); }
    history.replaceState(null, '', '#' + id); window.scrollTo(0, 0);
  }
  function nav() {
    $('nav.tabs').innerHTML = TABS.map(([id, t], i) => `<button data-t="${id}">${i ? `<span class="n">${i}</span>` : ''}${t}</button>`).join('');
    $$('nav.tabs button').forEach(b => b.onclick = () => show(b.dataset.t));
    document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); show(a.dataset.go); } });
  }

  // ---------- 0. start ----------
  function vStart() {
    const el = $('#start');
    el.innerHTML = `
    <h2>Pay farmers to keep groundwater in the ground, while daytime farm power helps the grid</h2>
    <p class="lead">Rajasthan is moving farm pumps to daytime solar power by 2027. That helps the grid but, with nearly free power and no water rule, farmers pump more.
    Neer-Urja adds the missing water layer: a village groundwater allowance, a pump schedule, and two payments for verified results.
    This R2 prototype runs on <b>real public data for Dudu block (Jaipur)</b> and shows the full operating loop a pilot would use.</p>
    <div class="grid g4">
      <div class="kpi r"><div class="lbl">Rajasthan groundwater ${B.real}</div><div class="val">147%</div><div class="sub">of the safe yield is pumped; 213 of 302 blocks over-exploited (CGWB GWRA 2025)</div></div>
      <div class="kpi r"><div class="lbl">Dudu block ${B.real}</div><div class="val">${(BL.stage * 100).toFixed(1)}%</div><div class="sub">stage of extraction, over-exploited; pumps ${num(BL.totalExtractionHam)} ham vs ${num(BL.extractableHam)} ham safe (CGWB 2023)</div></div>
      <div class="kpi e"><div class="lbl">Grid ${B.real}</div><div class="val">19,165 MW</div><div class="sub">Rajasthan winter-morning peak (Feb 2025), driven by farm pumps; daytime farm supply planned by 2027</div></div>
      <div class="kpi e"><div class="lbl">Rebound ${B.real}</div><div class="val">+16–39%</div><div class="sub">more water pumped by solar-pump adopters once power is free and reliable (Kleinman Center 2025)</div></div>
    </div>
    <h3 class="mt2">How Neer-Urja works</h3>
    <div class="steps">
      <div class="step"><div class="ic">💧</div><h4>1. Allowance</h4><p>Each village gets a groundwater allowance from its own recharge (CGWB method), shared by crop, tightened to sustainable use over 5 years. Villages join through the gram sabha; any farmer can opt out.</p></div>
      <div class="step"><div class="ic">⚡</div><h4>2. Schedule</h4><p>The power company keeps its daytime blocks. A planner moves member pumps out of the 07:00–10:00 winter peak into spare-solar hours, inside the allowance, with every crop above a service floor.</p></div>
      <div class="step"><div class="ic">📞</div><h4>3. One call</h4><p>An evening voice call in Hindi tells the farmer tomorrow's hours. Press 1 to accept. They can always override: supply is never cut, they just lose that week's water payment.</p></div>
      <div class="step"><div class="ic">₹</div><h4>4. Measure, then pay</h4><p>A pump logger and a flow test measure kWh and water. A weather-adjusted baseline and a control feeder prove the saving. The DISCOM pays for verified kWh moved; the state pays for verified m³ saved.</p></div>
    </div>
    <h3 class="mt2">What the prototype shows <span class="small">(median of ${R.robustness.pass} of 30 synthetic Dudu feeders that pass every rule; each feeder is calibrated to Dudu's real stage of extraction)</span></h3>
    <div class="grid g5">
      <div class="kpi w"><div class="lbl">Water kept / feeder / yr</div><div class="val">${lakh(S.netVsTier0[1])} m³</div><div class="sub">vs daytime blocks alone; P10–P90 ${lakh(S.netVsTier0[0])}–${lakh(S.netVsTier0[2])}</div></div>
      <div class="kpi m"><div class="lbl">Member cash net / yr</div><div class="val">${inr(S.farmerNetPer[1])}</div><div class="sub">after own costs; P10–P90 ${inr(S.farmerNetPer[0])}–${inr(S.farmerNetPer[2])}</div></div>
      <div class="kpi e"><div class="lbl">Verified peak relief</div><div class="val">${Math.round(S.firmMW[1] * 1000)} kW</div><div class="sub">per feeder, January 07:00–10:00; P90 ${Math.round(S.firmMW[2] * 1000)} kW</div></div>
      <div class="kpi m"><div class="lbl">DISCOM net / yr</div><div class="val">+${lakh(S.discomNet[1])}</div><div class="sub">per feeder vs daytime blocks alone (₹)</div></div>
      <div class="kpi"><div class="lbl">Paid vs true saving</div><div class="val">${pct(R.mv.settlement.captureRate[1])}</div><div class="sub">median across 50 simulated seasons: the payment rule pays a little less than the true saving</div></div>
    </div>
    <h3 class="mt2">What is new since Round 1</h3>
    <div class="grid g2">
      <div class="card"><table>
        <tr><td>${B.real}</td><td><b>Real block.</b> CGWB 2023 block data for Dudu and 3 years of NASA POWER weather turned into FAO-56 crop water need. Each synthetic feeder is calibrated to Dudu's published 148.6% stage of extraction.</td></tr>
        <tr><td>${B.built}</td><td><b>Measurement and payment engine.</b> Weather-adjusted pump baselines, control-feeder correction, weekly advances with a season-end true-up, gaming checks and a DBT-ready payment file.</td></tr>
        <tr><td>${B.built}</td><td><b>Four role screens.</b> Power company console with live flexibility requests and refusals; Jal Sathi enrolment and flow-test app; farmer voice call with real Hindi audio and keypress; state verification view.</td></tr>
        <tr><td>${B.built}</td><td><b>Open interfaces.</b> A REST API (OpenAPI spec) for flexibility requests, meter-data ingest and settlements; a CSV logger format.</td></tr>
        <tr><td>${B.built}</td><td><b>Pilot design from statistics.</b> A power calculation shows how many feeders a paid pilot needs to prove the saving.</td></tr>
      </table></div>
      <div class="card tint-n"><h4>What real data changed</h4>
        <p class="small" style="margin:0 0 6px">Real weather confirms R1's winter crop water need but shows <b>May need is ${(R.compare.inputs[2].realEtcMean / ((R.compare.inputs[2].r1Etc[0] + R.compare.inputs[2].r1Etc[1]) / 2)).toFixed(1)}× R1's assumption</b> (${R.compare.inputs[2].realEtcMean} vs ${R.compare.inputs[2].r1Etc.join('–')} mm/day). Summer cropping is therefore the make-or-break input: at R1's assumed 50% of farms, no price design works; at a data-informed 15%, ${R.robustness.pass} of 30 feeders pass.</p>
        <table><tr><th></th><th class="num">Round 1</th><th class="num">Round 2 (Dudu)</th></tr>
          <tr><td>Water kept / feeder / yr</td><td class="num">1.4 lakh m³</td><td class="num">${lakh(S.netVsTier0[1])} m³</td></tr>
          <tr><td>Member cash net / yr</td><td class="num">₹3,600</td><td class="num">${inr(S.farmerNetPer[1])}</td></tr>
          <tr><td>Verified peak relief</td><td class="num">45 kW</td><td class="num">${Math.round(S.firmMW[1] * 1000)} kW</td></tr>
          <tr><td>Feeders that pass</td><td class="num">26 of 30</td><td class="num">${R.robustness.pass} of 30</td></tr>
          <tr><td>State cost per m³ kept</td><td class="num">₹3–4</td><td class="num">₹${S.publicPerM3[1].toFixed(1)}</td></tr></table>
      </div>
    </div>
    <div class="card mt"><h4>Take the tour</h4><div class="row">
      ${TABS.slice(1).map(([id, t], i) => `<button class="btn ghost" data-go="${id}">${i + 1}. ${t}</button>`).join('')}</div>
      <p class="note">Labels: ${B.real} published data · ${B.derived} calculated from real data · ${B.assumed} our stated assumption · ${B.sim} model output on synthetic farms · ${B.built} working software in this repo.</p></div>`;
  }

  // ---------- 1. real block ----------
  function vBlock() {
    const el = $('#block'), r = live(), wk = WX.representativeWeeks;
    el.innerHTML = `
    <h2>Dudu block, Jaipur district: the real starting point</h2>
    <p class="lead">Everything that can come from public data does. Pump-by-pump meter data does not exist publicly in India, so the farms are synthetic, but they are calibrated so the feeder pumps exactly as hard, relative to recharge, as Dudu does.</p>
    <div class="grid g4">
      <div class="kpi w"><div class="lbl">Annual recharge ${B.real}</div><div class="val">${num(BL.rechargeHam)} ham</div><div class="sub">${BL.rechargeMm} mm over ${num(BL.rechargeWorthyHa)} ha recharge-worthy area</div></div>
      <div class="kpi w"><div class="lbl">Safe to extract ${B.real}</div><div class="val">${num(BL.extractableHam)} ham</div><div class="sub">after ${num(BL.naturalDischargeHam)} ham natural discharge</div></div>
      <div class="kpi r"><div class="lbl">Extracted ${B.real}</div><div class="val">${num(BL.totalExtractionHam)} ham</div><div class="sub">irrigation ${pct(BL.irrigationShare)}, domestic ${pct(BL.domesticShare)}</div></div>
      <div class="kpi r"><div class="lbl">Stage of extraction ${B.real}</div><div class="val">${(BL.stage * 100).toFixed(1)}%</div><div class="sub">over-exploited; overdraft ${num(BL.overdraftHam)} ham a year</div></div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h3>Dudu's water account (ham a year) ${B.real}</h3><div id="c-acct"></div><p class="note">Source: CGWB, Dynamic Ground Water Resources of Rajasthan (as on 31 March 2023), block annexure. 1 ham = 10,000 m³. Parsed by data/pipeline/parse_gwra.py.</p></div>
      <div class="card"><h3>Crop water need from real weather ${B.derived}</h3><div id="c-et0"></div>
        <table class="mt"><tr><th>Representative week</th><th class="num">R1 assumption</th><th class="num">Real (FAO-56)</th><th class="num">By year</th></tr>
        ${R.compare.inputs.map(x => `<tr><td>${x.month} · ${x.season}</td><td class="num">${x.r1Etc.join('–')}</td><td class="num"><b>${x.realEtcMean}</b></td><td class="num small">${Object.values(wk[{ Rabi: 'rabi', 'Late rabi': 'late', Summer: 'summer' }[x.season]].byYear).join(' · ')}</td></tr>`).join('')}</table>
        <p class="note">mm/day. NASA POWER daily weather (Oct 2022–Jun 2025) at Dudu → Penman-Monteith ET0 → FAO-56 crop coefficients (wheat sown 15 Nov; summer vegetables and fodder Kc 1.0). Line: monthly mean ET0.</p></div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h3>When is solar power spare? ${B.real}</h3><div id="c-sun"></div><p class="note">Mean hourly sunlight at Dudu (W/m², NASA POWER hourly, Jan and May 2025). The planner's spare-solar window (10:00–15:00) sits on the real sunlight peak; the January 07:00–10:00 peak is before the sun is useful.</p></div>
      <div class="card"><h3>Calibration: making synthetic farms behave like Dudu ${B.derived}</h3>
        <table>
          <tr><td>Target: stage of extraction</td><td class="num"><b>${(BL.stage * 100).toFixed(1)}%</b> (CGWB)</td></tr>
          <tr><td>Modelled stage on the illustrative feeder</td><td class="num">${(N.run(BASEP).aquifer.reduce((a, u) => a + u.today.total, 0) / N.run(BASEP).aquifer.reduce((a, u) => a + u.EGR, 0) * 100).toFixed(1)}%</td></tr>
          <tr><td>Recharge scaling applied</td><td class="num">×${IL.params.rechargeScale.toFixed(3)}</td></tr>
          <tr><td>Implied mean village recharge</td><td class="num">${(36.7 * IL.params.rechargeScale).toFixed(1)} mm vs Dudu's ${BL.rechargeMm} mm</td></tr>
          <tr><td>Share of farms irrigating a summer crop ${B.assumed}</td><td class="num">${pct(R.profile.summerShare)} (R1: 50%)</td></tr>
        </table>
        <div class="callout w">The only free number is the recharge scale, and it is fixed by a published fact. The implied recharge lands within ${Math.round(Math.abs(36.7 * IL.params.rechargeScale / BL.rechargeMm - 1) * 100)}% of Dudu's own figure, which is an independent check that the synthetic farms pump realistically.</div>
        <p class="note">Summer share: India sows about 60 lakh ha of zaid (summer) crops against roughly 650 lakh ha of rabi, under 10%; 15% allows for fodder around Jaipur's dairy belt. Tested from 10% to 50% under Under the hood.</p></div>
    </div>
    <div class="card mt"><h3>From recharge to a farm's allowance ${B.derived}</h3>
      <div class="row"><label class="ctl">Village<select id="vsel">${r.population.villages.map(v => `<option value="${v.id}">${v.name}${v.hard ? ' (hard rock)' : ''}</option>`).join('')}</select></label><span id="vstat"></span></div>
      <div class="grid g64 mt"><div id="c-wf"></div><div id="vtext" class="small"></div></div></div>
    <div class="card mt"><h3>All 12 villages on the illustrative feeder ${B.sim}</h3><div id="vtable"></div></div>`;
    C.bar($('#c-acct'), { labels: ['Recharge', 'Natural discharge', 'Safe to extract', 'Irrigation', 'Domestic', 'Industry', 'Total pumped'], series: [{ name: 'ham', values: [BL.rechargeHam, BL.naturalDischargeHam, BL.extractableHam, BL.irrigationHam, BL.domesticHam, BL.industrialHam, BL.totalExtractionHam], colors: ['#0e7490', '#7cc3d1', '#0e7490', '#c2410c', '#e58b5c', '#e58b5c', '#b91c1c'] }], valueLabels: true, height: 250, yfmt: v => num(v), hline: BL.extractableHam });
    const mo = WX.monthly.filter(m => m.month >= '2022-10');
    C.line($('#c-et0'), { labels: mo.map(m => m.month.slice(2).replace('-', '/')), series: [{ name: 'ET0 mm/day (real)', color: '#0e7490', values: mo.map(m => m.et0) }], height: 200, maxTicks: 9, ylabel: 'mm/day' });
    C.line($('#c-sun'), { labels: Array.from({ length: 24 }, (_, h) => h + ':00'), series: [{ name: 'January', color: '#0e7490', values: WX.sunHourly.January }, { name: 'May', color: '#c2410c', values: WX.sunHourly.May }], bands: [{ from: 10, to: 15, color: '#fef3c7', label: 'spare solar' }, { from: 7, to: 10, color: '#fde2e2', label: 'Jan peak' }], height: 230, maxTicks: 12, ylabel: 'W/m²' });
    const drawV = () => {
      const v = +$('#vsel').value, h = r.hydrology[v], c = h.cases.mid, G = r.alloc.G, kap = r.alloc.kappa[v], st = r.villageStatus[v];
      const share = h.nF / (h.nF + h.nOther), prog = c.pool * G, feederShare = prog * share;
      const claim = r.population.villages[v].pumps.reduce((a, i) => a + N.SEASONS.reduce((b, s, k) => b + s.weeks * r.alloc.capW[k][i], 0), 0) / Math.max(1e-9, kap);
      C.bar($('#c-wf'), { labels: ['Recharge', 'Safe yield', 'After drinking water', '× glide yr 1', "Feeder's share", 'Standard crop need'], series: [{ name: 'm³/yr', values: [c.R, c.EGR, c.pool, prog, feederShare, claim], colors: ['#0e7490', '#0e7490', '#0e7490', '#1d4ed8', '#1d4ed8', kap >= 1.1 ? '#15803d' : '#b45309'] }], valueLabels: true, height: 240, yfmt: v => (v / 1000).toFixed(0) + 'k' });
      $('#vstat').innerHTML = `<span class="pill ${STATUS[st][1]}">${STATUS[st][0]}</span> κ = ${kap.toFixed(2)}`;
      $('#vtext').innerHTML = `<p><b>Recharge</b> ${num(c.R)} m³ (${h.rMid.toFixed(0)} mm on ${num(h.A)} ha) minus natural discharge ${pct(N.ND)} gives the <b>safe yield</b> ${num(c.EGR)} m³.</p>
        <p>Drinking water for ${num(h.people)} people and livestock (70 L/day) is reserved first: ${num(h.dom)} m³.</p>
        <p>Year 1 of the glide path allows <b>${pct(G)}</b> of sustainable use, falling to 100% by year 5. This feeder has ${h.nF} of the unit's ${h.nF + h.nOther} wells, so it gets ${pct(share)} of the pool.</p>
        <p><b>κ</b> = allowance ÷ standard crop need = <b>${kap.toFixed(2)}</b>. A village needs κ ≥ 1.10 (a 10% margin for meter error and non-members) to join the time-shift tier. Below that, a cap would starve crops, so the village goes to the crop-shift and recharge track instead.</p>`;
    };
    $('#vsel').onchange = drawV; $('#vsel').value = String(r.villageStatus.indexOf('active')); drawV();
    $('#vtable').innerHTML = `<table><tr><th>Village</th><th>Aquifer</th><th class="num">κ</th><th>Status</th><th class="num">Members / pumps</th><th class="num">Stage today</th><th class="num">Daytime blocks</th><th class="num">With Neer-Urja</th></tr>
      ${IL.villages.map(v => `<tr><td>${v.name}</td><td>${v.aquifer}</td><td class="num">${v.kappa.toFixed(2)}</td><td><span class="pill ${STATUS[v.status][1]}">${STATUS[v.status][0]}</span></td><td class="num">${v.part} / ${v.n}</td><td class="num">${v.soeToday}%</td><td class="num">${v.soeTier0}%</td><td class="num"><b>${v.soeNeer}%</b></td></tr>`).join('')}</table>
      <p class="note">Stage = pumping by everyone in the village's aquifer unit ÷ its safe yield. Joined villages fall towards the glide-path target; others keep the daytime-block trend and need crop shift, drip or recharge first. Honest result: on a typical Dudu feeder only about ${S.active[1]} of 12 villages can carry a cap today.</p>`;
  }

  // ---------- 2. power company console ----------
  function vGrid() {
    const el = $('#grid'), r = live(), P = IL.profiles.rabi, g = IL.grid;
    el.innerHTML = `
    <h2>Power company (DISCOM) console</h2>
    <p class="lead">The DISCOM keeps its daytime blocks for every pump. Neer-Urja adds a flexibility service from member pumps that <b>can refuse</b> a request for a water, crop or wire reason, and is paid only for what is delivered and verified.</p>
    <div class="grid g4">
      <div class="kpi"><div class="lbl">Jan peak-window load, today ${B.sim}</div><div class="val">${Math.round(g.peakToday * 1000)} kW</div><div class="sub">night and dawn rotation (07:00–10:00 average)</div></div>
      <div class="kpi r"><div class="lbl">With daytime blocks alone</div><div class="val">${Math.round(g.peakTier0 * 1000)} kW</div><div class="sub">the DISCOM's own plan shifts load into the morning peak</div></div>
      <div class="kpi"><div class="lbl">With Neer-Urja members</div><div class="val">${Math.round(g.peakNeer * 1000)} kW</div><div class="sub">members scheduled out of the peak</div></div>
      <div class="kpi e"><div class="lbl">Verified relief (firm)</div><div class="val">${Math.round(g.firmMW * 1000)} kW</div><div class="sub">delivered in a called event, after offline controllers and non-response</div></div>
    </div>
    <div class="card mt"><h3>A January day on the illustrative feeder ${B.sim}</h3><div id="c-load"></div><p class="note">Average hourly load across the week. Feeder limit ${Math.round(g.feederLimitMW * 1000)} kW. Daytime blocks (grey dashed) are the DISCOM's best plan without Neer-Urja and the baseline every payment is measured against.</p></div>
    <div class="grid g2 mt">
      <div class="card"><h3>Send a flexibility request ${B.built}</h3>
        <div class="row">
          <label class="ctl">Request<select id="fdir"><option value="relief">Leave the window (peak relief)</option><option value="absorb">Add load in the window (soak up solar)</option></select></label>
          <label class="ctl">Season<select id="fsea"><option value="rabi">January (rabi)</option><option value="late">March (late rabi)</option><option value="summer">May (summer)</option></select></label>
          <label class="ctl">Window start<select id="fst">${[6, 7, 8, 9, 10, 11, 12, 13, 14].map(h => `<option ${h === 7 ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
          <label class="ctl">Hours<select id="fhr">${[1, 2, 3, 4].map(h => `<option ${h === 3 ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
        </div>
        <label class="ctl mt">Requested: <b><span id="fmwv"></span> kW</b><input type="range" id="fmw" min="10" max="300" step="10" value="100"></label>
        <div class="result" id="fres"></div><div class="why" id="fwhy"></div>
        <p class="note">Runs the same event engine a pilot would run day-ahead: baseline from published blocks → member offer under water, tank, crop and feeder limits → acceptance → delivery with ${pct(N.DEFAULTS.onlineProb)} controllers online and ${pct(N.DEFAULTS.respProb)} response.</p></div>
      <div class="card"><h3>The same call through the API ${B.built}</h3><p class="small">POST /api/flex/requests (OpenADR-style event; see api/openapi.yaml)</p><pre class="code" id="fjson"></pre></div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h3>How prices are set: 81 designs tested ${B.sim}</h3><div id="c-plan"></div>
        <p class="note">Each cell is a full three-season simulation of the feeder at one pair of prices. Green = passes every rule (village budgets, crop-service floor, DISCOM keeps ≥20% of its gain, state cost ≤ ₹12,000 per member, someone enrols). ★ = chosen: the most water kept; the planner may give up at most ${pct(R.robustness.waterTol)} of it to pay members more. ${IL.feasibleDesigns} of 81 pass on this feeder.</p></div>
      <div class="card"><h3>Season by season ${B.sim}</h3><div id="seas"></div></div>
    </div>`;
    const hrs = Array.from({ length: 24 }, (_, h) => h + ':00');
    C.line($('#c-load'), { labels: hrs, series: [{ name: 'Today (night rotation)', color: '#94a3b8', values: P.today }, { name: 'Daytime blocks (DISCOM alone)', color: '#64748b', dash: true, values: P.stagger }, { name: 'Neer-Urja (blocks + members)', color: '#1d4ed8', values: P.neer, width: 3 }],
      bands: [{ from: 7, to: 10, color: '#fde2e2', label: 'winter peak' }, { from: 10, to: 15, color: '#fef3c7', label: 'spare solar' }], hline: g.feederLimitMW * 1000, height: 280, ylabel: 'kW' });
    const go = () => {
      const o = { direction: $('#fdir').value, season: $('#fsea').value, start: +$('#fst').value, hours: +$('#fhr').value, requestMW: +$('#fmw').value / 1000 };
      $('#fmwv').textContent = $('#fmw').value;
      const ev = N.eventEnvelope(r, o);
      $('#fres').innerHTML = [['Requested', ev.requestMW], ['Members could provide', ev.offeredMW], ['Expected to be delivered', ev.deliveredMW], ['Refused', ev.refusedMW]].map(([k, v]) => `<div><b>${Math.round(v * 1000)} kW</b><span>${k}</span></div>`).join('');
      $('#fwhy').className = 'why' + (ev.refusedMW < 1e-6 ? ' ok' : '');
      $('#fwhy').innerHTML = ev.refusedMW < 1e-6 ? `✓ Fully accepted. Payment: ₹${N.DEFAULTS.flexPrice.toFixed(1)}/kWh × ${Math.round(ev.deliveredKwh)} kWh delivered = <b>${inr(ev.payment)}</b> if the flex credit is active on this feeder.` : `<b>Why ${Math.round(ev.refusedMW * 1000)} kW is refused:</b> ${BIND[ev.binding] || ev.binding}`;
      $('#fjson').textContent = JSON.stringify({ request: { programme: 'neer-urja', feeder: 'DUDU-11KV-F07', signal: o.direction === 'relief' ? 'LOAD_DISPATCH_DOWN' : 'LOAD_DISPATCH_UP', season: o.season, interval: { day: 'tomorrow', start: `${String(o.start).padStart(2, '0')}:00`, hours: o.hours }, requestKW: Math.round(o.requestMW * 1000) },
        response: { membersCouldProvideKW: Math.round(ev.offeredMW * 1000), acceptedKW: Math.round(ev.acceptedMW * 1000), expectedDeliveredKW: Math.round(ev.deliveredMW * 1000), refusedKW: Math.round(ev.refusedMW * 1000), bindingConstraint: ev.binding, membersByStatus: ev.groups, baseline: 'published Tier-0 block schedule', settlement: 'verified kWh only' } }, null, 2);
    };
    ['fdir', 'fsea', 'fst', 'fhr', 'fmw'].forEach(id => $('#' + id).oninput = go); go();
    const ax = IL.axis, best = [ax.indexOf(IL.params.flexPrice), ax.indexOf(IL.params.bonus)];
    C.heatmap($('#c-plan'), { rows: ax.map(a => '₹' + a + '/kWh'), cols: ax.map(b => '₹' + b), cells: IL.planGrid.map((row, a) => row.map((c, b) => ({ color: c.f ? (a === best[0] && b === best[1] ? '#15803d' : '#86d19f') : '#f1d5d5', label: a === best[0] && b === best[1] ? '★' : '', title: `flex ₹${ax[a]}/kWh, water ₹${ax[b]}/m³: ${c.f ? 'passes' : 'fails ' + Object.entries(c.checks).filter(([k, v]) => !v).map(([k]) => k).join(', ')}` }))), height: 300, xlabel: 'Water payment (₹ per m³ saved)', ylabel: 'Flex credit (₹ per verified kWh)' });
    $('#seas').innerHTML = `<table><tr><th>Season</th><th class="num">Pumped today</th><th class="num">Daytime blocks</th><th class="num">Neer-Urja</th><th class="num">Crop water met</th></tr>
      ${IL.seasons.map(s => `<tr><td>${s.month} · ${s.crop}</td><td class="num">${num(s.today.m3)}</td><td class="num">${num(s.stagger.m3)}</td><td class="num"><b>${num(s.neer.m3)}</b></td><td class="num">${pct(s.neer.coverage, 1)}</td></tr>`).join('')}</table>
      <p class="note">m³ per week on the whole feeder (240 pumps, ${IL.feeder.members} members). Daytime blocks add pumping (the rebound); members bring it back under their allowance.</p>
      <table class="mt"><tr><th>Per feeder per year</th><th class="num">Illustrative</th><th class="num">Median feeder</th></tr>
      <tr><td>Water kept vs daytime blocks</td><td class="num">${num(IL.water.netVsTier0)} m³</td><td class="num">${num(S.netVsTier0[1])} m³</td></tr>
      <tr><td>Water kept vs today</td><td class="num">${num(IL.water.netVsToday)} m³</td><td class="num">${num(S.netVsToday[1])} m³</td></tr>
      <tr><td>DISCOM net vs daytime blocks</td><td class="num">${inr(IL.money.discomNet)}</td><td class="num">${inr(S.discomNet[1])}</td></tr>
      <tr><td>CO₂ avoided vs today</td><td class="num">${num(IL.energy.co2VsToday)} t</td><td class="num">${num(S.co2[1])} t</td></tr></table>`;
  }

  // ---------- 3. field: Jal Sathi + farmer ----------
  const HANDSET = (c, sz, rot) => `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" style="vertical-align:middle${rot ? ';transform:rotate(135deg)' : ''}"><path fill="${c}" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>`;
  const IVR = {
    call_schedule: 'राम राम सा, किसान भाई। नीर ऊर्जा की ओर से कल का समय। कल सुबह 7 से 10 बजे तक पंप बंद रखें। दोपहर 12 से 3 बजे तक पंप चलाएँ और टंकी भरें। इस हफ़्ते आपके पानी के हिस्से में से 600 घन मीटर बाकी है। मानने के लिए 1 दबाएँ। कल नहीं मान सकते तो 2 दबाएँ। जल साथी से बात करने के लिए 9 दबाएँ।',
    call_en: 'Greetings. Tomorrow: keep the pump off 7–10 am. Run it 12–3 pm and fill the tank. 600 m³ of your water share is left this week. Press 1 to accept, 2 if you cannot, 9 to talk to your Jal Sathi.',
    key1: 'धन्यवाद। आपकी हाँ दर्ज हो गई। कल शाम फिर फ़ोन आएगा।', key1_en: 'Thank you. Your yes is recorded.',
    key2: 'ठीक है। आप अपने समय पर पंप चला सकते हैं। बिजली नहीं कटेगी। बस इस हफ़्ते का पानी बचत भुगतान नहीं मिलेगा।', key2_en: 'OK. You can run the pump at your own time. Power will not be cut. Only this week\'s water payment is forfeited.',
    key9: 'आपकी जल साथी कल दिन में आपको फ़ोन करेंगी। धन्यवाद।', key9_en: 'Your Jal Sathi will call you tomorrow.'
  };
  function vField() {
    const el = $('#field'), r = live(), act = r.population.villages.filter(v => r.villageStatus[v.id] === 'active');
    const ex = R.mvExample, lines = ex.lines.filter(l => !l.gap);
    el.innerHTML = `
    <h2>In the village: the Jal Sathi's app and the farmer's phone</h2>
    <p class="lead">Two thirds of these farmers use feature phones, and speech recognition mishears 16–35% of words on field audio. So the farmer gets <b>one voice call and one keypress</b>; a trained village operator (Jal Sathi, one per ~100 pumps) does enrolment, consent and the flow test on an offline-first app.</p>
    <div class="phones">
      <div class="phone-col"><h4 class="phone-cap">Jal Sathi's smartphone <span class="small">Android · works offline</span></h4>
      <div class="sp"><div class="sp-screen">
        <div class="sp-status"><span>18:42</span><span class="sp-cam"></span><span class="sp-sig">▂▄▆ 2G &nbsp;▮▮▮▯</span></div>
        <div class="sp-appbar"><span>💧 Neer-Urja · Jal Sathi</span><small id="net">● offline</small></div>
        <div class="sp-body">
        <div id="js-enrol" class="form">
          <div class="sp-title">New farmer</div>
          <div class="f"><label>Farmer name</label><input type="text" id="e-name" value="Ramesh Kumar Meena"></div>
          <div class="f"><label>AgriStack Farmer ID</label><input type="text" id="e-id" value="RJ-0821-445917"></div>
          <div class="f"><label>Village (joined through gram sabha)</label><select id="e-vil">${act.map(v => `<option>${v.name}</option>`).join('')}</select></div>
          <div class="row"><div class="f" style="flex:1"><label>Pump kW</label><select id="e-kw"><option>3.7</option><option selected>5.6</option><option>7.5</option></select></div><div class="f" style="flex:1"><label>Rabi crop</label><select id="e-crop"><option>Wheat</option><option>Mustard</option><option>Gram</option></select></div></div>
          <div class="row"><div class="f" style="flex:1"><label>Irrigation</label><select id="e-meth"><option selected>Flood</option><option>Sprinkler</option><option>Drip</option></select></div><div class="f" style="flex:1"><label>Storage</label><select id="e-sto"><option>None</option><option selected>Farm pond</option><option>Tank</option></select></div></div>
          <div class="f"><label>Bank account (DBT)</label><select><option>Aadhaar-seeded (PFMS ✓)</option></select></div>
          <div class="sp-consent">सहमति: मैं सहमति देता/देती हूँ कि मेरे पंप की बिजली और पानी का डेटा केवल नीर-ऊर्जा के पानी के हिसाब, समय-सारणी और भुगतान के लिए उपयोग होगा। मैं कभी भी सहमति वापस ले सकता/सकती हूँ।<br><span class="small">Consent (DPDP Act 2023): data used only for the water account, schedule and payments; withdrawable any time.</span></div>
          <label class="small" style="display:block;margin:8px 0"><input type="checkbox" id="e-ok"> Farmer gave consent (thumbprint / OTP)</label>
          <button class="btn sp-btn" id="e-save">Save to queue</button><div id="e-msg" class="small" style="margin-top:6px"></div></div>
        <div id="js-flow" class="form" style="display:none">
          <div class="sp-title">Flow test</div>
          <p class="small" style="margin-top:0">Fill a known drum from the delivery pipe and read the logger. Converts electricity into water for this pump.</p>
          <div class="row"><div class="f" style="flex:1"><label>Drum (litres)</label><input type="number" id="f-l" value="200"></div><div class="f" style="flex:1"><label>Fill time (s)</label><input type="number" id="f-s" value="24.5"></div></div>
          <div class="row"><div class="f" style="flex:1"><label>Test run (min)</label><input type="number" id="f-m" value="10"></div><div class="f" style="flex:1"><label>kWh in test</label><input type="number" id="f-k" value="0.82" step="0.01"></div></div>
          <div class="f"><label>Depth to water (m, from well log)</label><input type="number" id="f-d" value="32"></div>
          <div id="f-out" class="queue"></div><button class="btn sp-btn mt" id="f-save">Save flow test</button></div>
        <div id="js-queue" style="display:none"><div class="sp-title">Sync queue</div><div id="q-list" class="small"></div><button class="btn sp-btn mt" id="q-sync">Sync now</button><div class="small" id="q-msg" style="margin-top:6px"></div>
          <p class="note">Records stay on the phone and are sent when there is signal. Each carries a hash of the consent text and time, so the server can prove what was agreed.</p></div>
        </div>
        <div class="sp-tabs"><button data-js="enrol" class="on"><span class="i">📝</span>Enrol</button><button data-js="flow"><span class="i">💧</span>Flow test</button><button data-js="queue"><span class="i">⇅</span>Queue</button></div>
        <div class="sp-home"></div>
      </div></div></div>
      <div class="phone-col"><h4 class="phone-cap">Farmer's feature phone <span class="small">keypad · Hindi voice call · SMS</span></h4>
      <div class="fp ring" id="fp">
        <div class="fp-ear"></div><div class="fp-brand">KISAN 2G</div>
        <div class="fp-screen"><div class="fp-lcd">
          <div class="fp-status"><span>▂▄▆█ Jio</span><span>19:00</span><span>▮▮▮▯</span></div>
          <div class="fp-main" id="lcd"></div>
          <div class="fp-soft"><span id="sk-l"></span><span id="sk-r"></span></div>
        </div></div>
        <div class="fp-nav">
          <button class="fp-sk l" id="skl" aria-label="Left soft key"></button>
          <div class="fp-dpad"><button id="fp-ok" aria-label="OK">OK</button></div>
          <button class="fp-sk r" id="skr" aria-label="Right soft key"></button>
          <button class="fp-call" id="ans" aria-label="Call key">${HANDSET('#fff', 14)}</button>
          <button class="fp-end" id="stop" aria-label="End key">${HANDSET('#fff', 14, true)}</button>
        </div>
        <div class="fp-keys">${[['1', '.,?'], ['2', 'abc'], ['3', 'def'], ['4', 'ghi'], ['5', 'jkl'], ['6', 'mno'], ['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz'], ['*', '+'], ['0', '␣'], ['#', '⇧']].map(([k, t]) => `<button data-k="${k}" class="${['1', '2', '9'].includes(k) ? 'hot' : ''}" disabled>${k}<small>${t}</small></button>`).join('')}</div>
        <div class="fp-mic"></div>
      </div>
      <div class="fp-cap" id="fp-cap"></div>
      <div class="fp-ctl small">Green key = answer · press <b>1</b>, <b>2</b> or <b>9</b> during the call · red key = end. After the call, <b>Read</b> opens the weekly receipt SMS for week <select id="wk">${lines.map((l, i) => `<option value="${i}">${l.week}</option>`).join('')}</select></div>
      </div>
    </div>
    <div class="callout mt">The example farmer is pump #${ex.farm.pump} in ${ex.farm.village}: ${ex.farm.kw} kW, ${ex.farm.areaHa} ha, ${ex.farm.method} irrigation with a ${ex.farm.storage === 'tank' ? 'tank or pond' : 'direct supply'}, pump factor ${ex.farm.pumpFactor} m³/kWh from the flow test. The receipts come from the settlement engine on the next screen.</div>
    <audio id="aud"></audio>`;
    // Jal Sathi tabs
    $$('[data-js]', el).forEach(b => b.onclick = () => { ['enrol', 'flow', 'queue'].forEach(t => $('#js-' + t).style.display = t === b.dataset.js ? '' : 'none'); $$('[data-js]', el).forEach(x => x.classList.toggle('on', x === b)); $('.sp-body', el).scrollTop = 0; if (b.dataset.js === 'queue') drawQ(); });
    const Q = JSON.parse(localStorage.getItem('nu-queue') || '[]'), saveQ = () => localStorage.setItem('nu-queue', JSON.stringify(Q));
    const sha = async t => { if (!crypto.subtle) return 'n/a'; const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return Array.from(new Uint8Array(b)).slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join(''); };
    $('#e-save').onclick = async () => {
      if (!$('#e-ok').checked) { $('#e-msg').innerHTML = '<span class="bad-msg">Consent is required before enrolment.</span>'; return; }
      if (!/^RJ-\d{4}-\d{6}$/.test($('#e-id').value)) { $('#e-msg').innerHTML = '<span class="bad-msg">Farmer ID format: RJ-0000-000000</span>'; return; }
      const rec = { type: 'enrolment', name: $('#e-name').value, id: $('#e-id').value, village: $('#e-vil').value, kw: +$('#e-kw').value, crop: $('#e-crop').value, method: $('#e-meth').value, storage: $('#e-sto').value, at: new Date().toISOString(), synced: false };
      rec.consentHash = await sha('consent-v1|' + rec.id + '|' + rec.at); Q.push(rec); saveQ();
      $('#e-msg').innerHTML = `<span class="ok-msg">Saved offline · consent hash ${rec.consentHash}</span>`;
    };
    const flow = () => {
      const L = +$('#f-l').value, s = +$('#f-s').value, m = +$('#f-m').value, k = +$('#f-k').value, d = +$('#f-d').value, kw = +$('#e-kw').value;
      const q = L / 1000 / s * 3600, kwPerH = k / (m / 60), pf = q / kwPerH, head = d + 6, eff = 0.002725 * head * pf;
      const okEff = eff >= 0.25 && eff <= 0.65, okKw = Math.abs(kwPerH - kw) / kw < 0.35;
      $('#f-out').innerHTML = `Flow <b>${q.toFixed(1)} m³/h</b> · power <b>${kwPerH.toFixed(2)} kW</b><br>Pump factor <b>${pf.toFixed(2)} m³ per kWh</b><br>Implied pump efficiency ${pct(eff)} at ~${head} m head ${okEff ? '<span class="ok-msg">✓ plausible</span>' : '<span class="bad-msg">✗ re-test: outside 25–65%</span>'}<br>Power vs nameplate ${okKw ? '<span class="ok-msg">✓</span>' : '<span class="bad-msg">✗ check logger</span>'}`;
      return { pf, eff, ok: okEff && okKw };
    };
    ['f-l', 'f-s', 'f-m', 'f-k', 'f-d'].forEach(id => $('#' + id).oninput = flow); flow();
    $('#f-save').onclick = () => { const f = flow(); Q.push({ type: 'flowTest', pumpFactor: +f.pf.toFixed(2), efficiency: +f.eff.toFixed(2), valid: f.ok, at: new Date().toISOString(), synced: false }); saveQ(); $('#f-save').textContent = 'Saved ✓'; setTimeout(() => $('#f-save').textContent = 'Save flow test', 1200); };
    const drawQ = () => { $('#q-list').innerHTML = Q.length ? Q.slice(-8).reverse().map(x => `<div class="queue">${x.synced ? '✓ synced' : '⏳ waiting'} · <b>${x.type}</b> ${x.type === 'enrolment' ? `${x.name}, ${x.village}, consent ${x.consentHash}` : `pump factor ${x.pumpFactor} m³/kWh ${x.valid ? '' : '(needs re-test)'}`}</div>`).join('') : 'Queue is empty. Enrol a farmer or save a flow test.'; };
    $('#q-sync').onclick = () => { $('#net').textContent = '● online · syncing'; setTimeout(() => { Q.forEach(x => x.synced = true); saveQ(); drawQ(); $('#net').textContent = '● online'; $('#q-msg').textContent = `${Q.length} record(s) synced (demo: stored locally)`; }, 700); };
    // Farmer phone
    // Feature phone: incoming call -> in call (keys 1/2/9) -> call ended (1 new message) -> SMS receipt.
    const aud = $('#aud'), keys = $$('.fp-keys button', el), fp = $('#fp');
    let state = 'ring', t0 = 0, timer = null, dur = '00:00';
    const mmss = ms => { const t = Math.floor(ms / 1000); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
    const screen = (html, en, L, Rk) => { $('#lcd').innerHTML = html; $('#lcd').scrollTop = 0; $('#fp-cap').innerHTML = `<b>On screen, in English:</b> ${en}`; $('#sk-l').textContent = L; $('#sk-r').textContent = Rk; };
    const clip = (name, after) => { aud.onended = after || null; aud.src = 'audio/' + name + '.mp3'; aud.play().catch(() => {}); };
    const callHead = () => `<div class="fp-hd"><span>${HANDSET('#26803d', 12)} Neer-Urja</span><span id="fp-tm">${mmss(Date.now() - t0)}</span></div>`;
    const receipt = () => { const l = lines[+$('#wk').value], m3 = l.metered * ex.farm.pumpFactor;
      return { hi: `नीर-ऊर्जा रसीद, हफ़्ता ${l.week}\nबिजली: ${l.metered} यूनिट (≈ ${num(m3)} घन मीटर पानी)\nसामान्य खपत (मौसम के अनुसार): ${l.baseline} यूनिट\nबचत: ${num(l.savedM3)} घन मीटर\n${l.override ? 'इस हफ़्ते आपने समय बदला: पानी भुगतान नहीं' : `अग्रिम भुगतान: ₹${l.water} (राज्य जल कार्यक्रम)`}${l.flex ? `\nबिजली कंपनी क्रेडिट: ₹${l.flex}` : ''}\nपूरा हिसाब सीज़न के अंत में।`,
        en: `Week ${l.week}: ${l.metered} kWh (≈${num(m3)} m³ of water). Usual for this weather: ${l.baseline} kWh. Saved ${num(l.savedM3)} m³. ${l.override ? 'Schedule overridden: no water payment this week.' : `Advance ₹${l.water} from the state water programme.`} Final settlement at season end.` }; };
    const ring = () => { state = 'ring'; aud.pause(); clearInterval(timer); fp.classList.add('ring'); keys.forEach(k => k.disabled = true);
      screen(`<div class="fp-c"><div class="fp-big">${HANDSET('#26803d', 30)}</div><b>Neer-Urja</b><br>1800-XXX-XXXX<br><span class="fp-dim">इनकमिंग कॉल…</span></div>`, 'Incoming call from Neer-Urja. It comes every evening at 7 pm.', 'Answer', 'Reject'); };
    const answer = () => { state = 'call'; fp.classList.remove('ring'); keys.forEach(k => k.disabled = false); t0 = Date.now();
      screen(callHead() + IVR.call_schedule, IVR.call_en, 'Speaker', 'End'); clip('call_schedule');
      clearInterval(timer); timer = setInterval(() => { const e = $('#fp-tm'); if (e) e.textContent = mmss(Date.now() - t0); }, 500); };
    const ended = () => { if (state === 'call' || state === 'reply') dur = mmss(Date.now() - t0); aud.pause(); clearInterval(timer); fp.classList.remove('ring'); keys.forEach(k => k.disabled = true); state = 'ended';
      screen(`<div class="fp-c"><b>कॉल समाप्त</b><br><span class="fp-dim">Call ended · ${dur}</span><div class="fp-msg">✉ 1 नया संदेश<br><span class="fp-dim">NEERURJA</span></div></div>`, `Call ended (${dur}). 1 new message from NEERURJA: the weekly receipt.`, 'Read', 'Back'); };
    const sms = () => { state = 'sms'; aud.pause(); const r = receipt(); screen(`<div class="fp-hd">✉ NEERURJA</div><div style="white-space:pre-line">${r.hi}</div>`, r.en, 'Listen', 'Back'); };
    const left = () => ({ ring: answer, ended: sms, sms: () => clip('receipt') }[state] || (() => {}))();
    const right = () => ({ ring: ended, call: ended, reply: ended, ended: ring, sms: ended }[state] || (() => {}))();
    $('#skl').onclick = left; $('#fp-ok').onclick = left; $('#skr').onclick = right;
    $('#ans').onclick = () => { if (state === 'ring' || state === 'ended') answer(); };
    $('#stop').onclick = () => { if (state === 'ended') ring(); else ended(); };
    keys.forEach(k => k.onclick = () => { const x = k.dataset.k; if (state !== 'call' || !IVR['key' + x]) return; state = 'reply'; keys.forEach(b => b.disabled = true);
      screen(callHead() + `<div class="fp-dim">आपने ${x} दबाया</div>` + IVR['key' + x], `You pressed ${x}. ` + IVR['key' + x + '_en'], '', 'End'); clip('key' + x, () => { if (state === 'reply') ended(); }); });
    $('#wk').onchange = () => { if (state === 'sms') sms(); };
    ring();
  }

  // ---------- 4. measure + pay ----------
  function vMV() {
    const el = $('#mv'), M = R.mv;
    el.innerHTML = `
    <h2>Measure, then pay: proving a farmer saved water</h2>
    <p class="lead">Paying for water saved fails if the baseline is wrong (Gujarat 2016: low users joined for a windfall). This screen runs the full measurement and verification engine on the illustrative feeder and a matched control feeder, using <b>real Dudu weather</b> for a shadow season (rabi 2023-24, nobody paid) and a pilot season (rabi 2024-25). Meter logs are simulated; change the behaviour and watch the payments.</p>
    <div class="card"><div class="row">
      <label class="ctl">Weeks farmers follow the schedule: <b><span id="m-cv"></span></b><input type="range" id="m-c" min="0.6" max="1" step="0.05" value="0.9"></label>
      <label class="ctl">Members who inflate their shadow-season pumping: <b><span id="m-iv"></span></b><input type="range" id="m-i" min="0" max="0.5" step="0.05" value="0.15"></label>
      <label class="ctl">Random season<select id="m-s">${[7, 11, 23, 42, 77].map(x => `<option>${x}</option>`).join('')}</select></label>
      <button class="btn" id="m-dl">⬇ Download DBT payment file</button></div></div>
    <div class="grid g2 mt">
      <div class="card"><h3>Step 1 · Learn each pump's normal use ${B.built}</h3><div id="c-fit"></div><p class="note" id="t-fit"></p></div>
      <div class="card"><h3>Step 2 · Compare with what it would have used ${B.built}</h3><div id="c-pilot"></div><p class="note">Baseline = the step-1 model fed with 2024-25's real weather, then corrected by the control feeder. Red dots = weeks the farmer overrode the schedule (no water payment).</p></div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h3>Step 3 · Is the baseline accurate? ${B.built}</h3><div id="acc"></div></div>
      <div class="card"><h3>Step 4 · Settle and pay ${B.built}</h3><div id="pay"></div></div>
    </div>
    <div class="grid g2 mt">
      <div class="card"><h3>Step 5 · Can it be gamed? ${B.built}</h3><div id="c-game"></div><div id="game"></div></div>
      <div class="card"><h3>Step 6 · How big must the paid pilot be? ${B.built}</h3><div id="c-pow"></div><div id="pow"></div></div>
    </div>`;
    const draw = () => {
      $('#m-cv').textContent = pct(+$('#m-c').value); $('#m-iv').textContent = pct(+$('#m-i').value);
      const m = MV.run({ treated: live(), control: liveC(), weather: WX, options: { compliance: +$('#m-c').value, inflators: +$('#m-i').value, seed: +$('#m-s').value, bonus: IL.params.bonus, flexPrice: IL.params.flexPrice } });
      window.__mv = m;
      const ex = R.mvExample.farm.pump, bl = m.baselines[ex];
      C.scatter($('#c-fit'), { points: m.weeks.shadow.map((w, k) => ({ x: w.need, y: m.logs.Tshadow[ex][k].kwh, label: `${w.start}: ${m.logs.Tshadow[ex][k].kwh.toFixed(1)} kWh`, color: m.logs.Tshadow[ex][k].gap ? '#cbd5e1' : '#0e7490' })), fit: { a: bl.a, b: bl.b }, height: 230, xlabel: 'Weekly crop water need from real weather (mm)', ylabel: 'kWh per week' });
      $('#t-fit').innerHTML = `Pump #${ex} (${R.mvExample.farm.village}), shadow season Dec 2023–Mar 2024. Model: kWh = ${bl.a.toFixed(1)} + ${bl.b.toFixed(2)} × need. Slopes are pooled towards the village (shrinkage) so 16 weeks are enough. ${bl.flagged ? '<span class="bad-msg">Flagged: uses far more water than peers for the same crop need; baseline capped.</span>' : ''}`;
      const pw = m.weeks.pilot;
      C.line($('#c-pilot'), { labels: pw.map(w => w.start.slice(5)), series: [{ name: 'Baseline (would have used)', color: '#94a3b8', dash: true, values: pw.map(w => m.ctrlFactor * MV.predict(bl, w.need)) }, { name: 'Metered', color: '#1d4ed8', values: pw.map((w, k) => m.logs.Tpilot[ex][k].kwh), dots: true, dotColors: pw.map((w, k) => m.logs.Tpilot[ex][k].override ? '#b91c1c' : m.logs.Tpilot[ex][k].gap ? '#cbd5e1' : '#1d4ed8') }], height: 230, ylabel: 'kWh per week', maxTicks: 8 });
      const a = m.accuracy;
      $('#acc').innerHTML = `<table><tr><th>Check (control feeder, nobody treated)</th><th class="num">This run</th><th class="num">50 runs (median)</th><th class="num">Benchmark</th></tr>
        <tr><td>Season error per pump, CV(RMSE)</td><td class="num">${pct(a.seasonPump.cvrmse, 1)}</td><td class="num">${pct(M.accuracy.seasonPumpCvRmse[1], 1)}</td><td class="num">≤15% monthly (ASHRAE G14)</td></tr>
        <tr><td>Season bias per pump, NMBE</td><td class="num">${pct(a.seasonPump.nmbe, 1)}</td><td class="num">${pct(M.accuracy.seasonNmbe[1], 1)}</td><td class="num">±5% (ASHRAE G14)</td></tr>
        <tr><td>Weekly error per pump, CV(RMSE)</td><td class="num">${pct(a.weeklyPump.cvrmse, 1)}</td><td class="num">${pct(M.accuracy.weeklyPumpCvRmse[1], 1)}</td><td class="num">≤30% hourly-scale</td></tr>
        <tr><td>Counterfactual bias on members, model only</td><td class="num">${pct(m.counterfactual.uncorrectedBias, 1)}</td><td class="num">${pct(M.accuracy.counterfactualBiasUncorrected[1], 1)}</td><td class="num">P10–P90 ${pct(M.accuracy.counterfactualBiasUncorrected[0])} to ${pct(M.accuracy.counterfactualBiasUncorrected[2])}</td></tr>
        <tr><td>… after control-feeder correction</td><td class="num"><b>${pct(m.counterfactual.correctedBias, 1)}</b></td><td class="num"><b>${pct(M.accuracy.counterfactualBiasCorrected[1], 1)}</b></td><td class="num">P10–P90 ${pct(M.accuracy.counterfactualBiasCorrected[0])} to ${pct(M.accuracy.counterfactualBiasCorrected[2])}</td></tr></table>
        <p class="note">Season-level errors pass the ASHRAE Guideline 14 test used for energy-savings contracts; weekly ones are noisy, which is why money is settled on the season total. A naive baseline (last season's average) ignores that 2024-25 was ${(m.seasonNeed.pilot / m.seasonNeed.shadow * 100 - 100).toFixed(0)}% ${m.seasonNeed.pilot > m.seasonNeed.shadow ? 'drier and hotter' : 'cooler'} than 2023-24 in real weather.</p>`;
      const st = m.settlement;
      $('#pay').innerHTML = `<div class="result"><div><b>${st.members}</b><span>members</span></div><div><b>${inr(st.advances)}</b><span>weekly advances (80%)</span></div><div><b>${inr(st.paidWater)}</b><span>final, season-end</span></div><div><b>${pct(st.captureRate)}</b><span>of true saving's value</span></div></div>
        <table><tr><td>Water saved (truth in the simulation)</td><td class="num">${num(st.trueSaved)} m³</td></tr><tr><td>Verified at the lower confidence bound</td><td class="num">${num(st.verifiedSaved)} m³</td></tr>
        <tr><td>Pump-weeks overridden by the farmer (no water payment; they pumped as usual, so little saving was lost)</td><td class="num">${st.overrideWeeks}</td></tr><tr><td>Pump-weeks unpaid for missing logger data</td><td class="num">${st.gapWeeks}</td></tr>
        <tr><td>Recovered at true-up (advance > final)</td><td class="num">${inr(st.recovered)}</td></tr>
        <tr><td>Payer: state water programme (₹${IL.params.bonus}/m³)</td><td class="num">${inr(st.paidWater)}</td></tr><tr><td>Payer: DISCOM flex credit (₹${IL.params.flexPrice}/kWh)</td><td class="num">${inr(st.paidFlex)}</td></tr></table>
        <p class="note">Rule: weekly advance = 80% of the point estimate, only for weeks on schedule with complete data; season end = (baseline − metered) − one standard error, never negative. Across 50 seasons the scheme pays ${pct(M.settlement.captureRate[1])} of the true value (P10–P90 ${pct(M.settlement.captureRate[0])}–${pct(M.settlement.captureRate[2])}).</p>`;
      const g = m.gaming;
      C.bar($('#c-game'), { labels: ['Village-average baseline', "Neer-Urja (own metered baseline)"], series: [{ name: '₹ paid to farmers who changed nothing', values: [g.windfallNaive, g.windfallOurs], colors: ['#b91c1c', '#15803d'] }], valueLabels: true, yfmt: v => inr(v), height: 210 });
      $('#game').innerHTML = `<p class="small"><b>Windfall test:</b> on the control feeder nobody changes anything, but the lowest ${g.volunteers} users "volunteer". A village-average baseline pays them ${inr(g.windfallNaive)} for nothing; their own metered, weather-adjusted baseline pays ${inr(g.windfallOurs)}.</p>
        <p class="small"><b>Baseline inflation:</b> ${g.inflators} members pumped +${pct(m.options.inflateBy)} extra in the shadow season. Peer screening (water per mm of need per ha, adjusted for irrigation method, vs the village median) flagged ${g.caught} of them and ${g.falseFlags} of ${g.honest} honest farmers. Over 50 seasons it catches ${pct(M.gaming.catchRate)} with ${pct(M.gaming.falseFlagRate, 1)} false flags; inflators are paid ${M.gaming.inflatorPaidVsTrue[1]}× their true saving vs ${M.gaming.honestPaidVsTrue[1]}× for honest farmers. <span class="hl">Residual risk, stated:</span> moderate inflation can still earn a little; the pilot freezes the payment formula until after the shadow season and audits flagged pumps.</p>`;
    };
    ['m-c', 'm-i', 'm-s'].forEach(id => $('#' + id).oninput = draw); draw();
    $('#m-dl').onclick = () => { const csv = MV.dbtCsv(window.__mv.settlement); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'neer-urja_dbt_settlement_rabi2024-25.csv'; a.click(); };
    const effs = Object.keys(M.power[0].power);
    C.line($('#c-pow'), { labels: effs.map(e => pct(+e)), series: M.power.map((p, i) => ({ name: `${p.feeders} + ${p.feeders} feeders (${p.villages} member villages)`, color: ['#94a3b8', '#0e7490', '#1d4ed8'][i], values: effs.map(e => p.power[e] * 100), dots: true })), hline: 80, ymin: 0, ymax: 100, height: 230, ylabel: 'power %' });
    const p4 = M.power.find(p => p.feeders === 4), p6 = M.power.find(p => p.feeders === 6), p2 = M.power.find(p => p.feeders === 2);
    $('#pow').innerHTML = `<p class="small">Chance of statistically proving a saving (x-axis: true cut in members' pumping) with treatment and control feeders, using feeders as the unit of analysis. Members cut pumping by about <b>${pct(M.memberSaveShare)}</b> in the model.</p>
      <div class="callout r small"><b>Finding that changes the R1 plan:</b> 2 + 2 feeders can only show a 20% saving ${pct(p2.power['0.2'])} of the time. They are right for the <b>shadow season</b> (measure baselines and noise, pay nobody), but the <b>paid pilot needs 6 + 6 feeders</b> (${pct(p6.power['0.15'])} power at a 15% saving, ${pct(p6.power['0.2'])} at 20%). 4 + 4 is the budget fallback (${pct(p4.power['0.2'])} at 20%).</div>`;
  }

  // ---------- 5. under the hood ----------
  function vHood() {
    const el = $('#hood');
    el.innerHTML = `
    <h2>Under the hood</h2>
    <p class="lead">How the pieces fit, where every number comes from, how a DISCOM plugs in, and what the tests and stress cases say.</p>
    <div class="card arch"><h3>Solution architecture</h3><div id="archsvg"></div></div>
    <div class="grid g2 mt">
      <div class="card"><h3>Data: real, derived, assumed, simulated</h3><table>
        <tr><td>${B.real}</td><td>CGWB block groundwater account for Dudu (recharge, extraction, stage); state stage 147.11%, 213/302 blocks</td></tr>
        <tr><td>${B.real}</td><td>NASA POWER daily and hourly weather at Dudu, Oct 2022–Jun 2025</td></tr>
        <tr><td>${B.real}</td><td>RERC DF/DSM Regulations 2026 targets; Rajasthan peak 19,165 MW; MMKMUY ₹12,000/yr per metered farmer; MSP 2026-27 (wheat ₹2,585, mustard ₹6,200, gram ₹5,875/q)</td></tr>
        <tr><td>${B.derived}</td><td>FAO-56 crop water need; recharge calibration to Dudu's stage; allowances by the CGWB water-balance method</td></tr>
        <tr><td>${B.assumed}</td><td>Summer cropping share 15%; pump sizes and heads; over-pumping 1.2–1.55× need; storage 35%; enrolment curve; shocks in meter data; unit costs (logger ₹6,000, flow test ₹400, Jal Sathi ₹7,000/month). Full register in docs/ASSUMPTIONS.md</td></tr>
        <tr><td>${B.sim}</td><td>240 pumps in 12 villages per feeder, 30 feeder draws; pump-level meter logs for shadow and pilot seasons</td></tr></table></div>
      <div class="card"><h3>API for a DISCOM or state system</h3><table>
        <tr><td><code>GET /api/block</code></td><td>Block groundwater account and calibration</td></tr>
        <tr><td><code>GET /api/villages</code></td><td>Allowance, κ, track and members per village</td></tr>
        <tr><td><code>GET /api/schedule?season=rabi</code></td><td>Day-ahead feeder load by policy</td></tr>
        <tr><td><code>POST /api/flex/requests</code></td><td>Flexibility request → offer, refusal, binding reason</td></tr>
        <tr><td><code>POST /api/meter-readings</code></td><td>Ingest logger / RMS rows (CSV or JSON) with validation</td></tr>
        <tr><td><code>GET /api/settlements[.csv]</code></td><td>Season settlement and DBT-ready file</td></tr></table>
        <p class="note">Run locally: <code>node api/server.js</code> → http://localhost:8080 (no dependencies). Spec: <a href="api/openapi.yaml">api/openapi.yaml</a>. Ingest format: <a href="data/sample/pump_logs_sample.csv">data/sample/pump_logs_sample.csv</a>.</p></div>
    </div>
    <div class="card mt"><h3>Stress tests on the illustrative Dudu feeder (each re-planned)</h3><div id="scen"></div></div>
    <div class="grid g2 mt">
      <div class="card"><h3>Robustness: 30 calibrated feeders</h3><div id="rob"></div></div>
      <div class="card"><h3>Tests and limits</h3>
        <p class="small"><b>${'18 + 16'} automated tests</b> run with <code>npm test</code>: R1 engine guarantees (water and energy conservation, feeder limit, allowances, service floor, payer split, refusal, determinism) plus R2 checks (CGWB parse, FAO-56 ranges, calibration, R1 results unchanged, planner tolerance, M&V false-positive rate, settlement rules, DBT totals, ingest validation, API).</p>
        <p class="small"><b>What this prototype does not prove:</b> that real farmers behave like the model, that pump-level baselines hit these accuracies on real logs, or that a DISCOM will share data. That is what the 24-week shadow season on 2 + 2 feeders measures, before anyone is paid.</p>
        <p class="small"><b>Safety:</b> the pump starter keeps local control; if the cloud fails, pumps fall back to the published blocks. No AI model issues a pump command; the planner is deterministic and auditable.</p></div>
    </div>`;
    $('#archsvg').innerHTML = window.NU_ARCH_SVG || '<p class="small">See docs/architecture.svg</p>';
    $('#scen').innerHTML = `<table><tr><th>Scenario</th><th>Result</th><th class="num">Villages</th><th class="num">Members</th><th class="num">Water kept vs blocks</th><th class="num">Member cash net</th><th class="num">DISCOM net</th></tr>
      ${R.scenarios.map(s => `<tr><td>${s.name}</td><td>${s.feasible ? `<span class="pill ok">passes · ₹${s.prices[0]} + ₹${s.prices[1]}</span>` : `<span class="pill no">no design passes${s.why ? ': ' + Object.entries(s.why).filter(([k, v]) => !v).map(([k]) => k).join(', ') : ''}</span>`}</td><td class="num">${s.active}</td><td class="num">${s.partN}</td><td class="num">${num(s.netVsTier0)} m³</td><td class="num">${inr(s.farmerNetPer)}</td><td class="num">${inr(s.discomNet)}</td></tr>`).join('')}</table>
      <p class="note">"budget" = state cost per member above the ₹12,000 a year already paid under MMKMUY, because too few farmers can join to spread the fixed costs. Heat, a drought year and the year-3 tightening shrink the number of villages that can carry a cap: there the programme falls back to crop shift (wheat → mustard or gram, which earn similar revenue at MSP with ~30% less water), drip and recharge. It never imposes a cap that would starve a crop.</p>`;
    $('#rob').innerHTML = `<table><tr><th>Per feeder per year</th><th class="num">P10</th><th class="num">Median</th><th class="num">P90</th></tr>
      ${[['Villages joined', 'active', v => v], ['Members', 'partN', v => num(v)], ['Water kept vs daytime blocks (m³)', 'netVsTier0', v => num(v)], ['Water kept vs today (m³)', 'netVsToday', v => num(v)], ['m³ kept per member hectare', 'm3PerHa', v => num(v)], ['Member cash net', 'farmerNetPer', inr], ['DISCOM net', 'discomNet', inr], ['Verified peak relief (kW)', 'firmMW', v => Math.round(v * 1000)], ['State cost per m³ kept', 'publicPerM3', v => '₹' + v.toFixed(2)], ['CO₂ avoided vs today (t)', 'co2', v => num(v)]].map(([n, k, f]) => `<tr><td>${n}</td><td class="num">${f(S[k][0])}</td><td class="num"><b>${f(S[k][1])}</b></td><td class="num">${f(S[k][2])}</td></tr>`).join('')}</table>
      <p class="note">${R.robustness.pass} of 30 feeders have a price design that passes every rule. Water kept vs <i>today</i> can be negative at P10: daytime power itself adds pumping, and Neer-Urja claws most but not all of it back where few villages qualify.</p>`;
  }

  const VIEWS = { start: vStart, block: vBlock, grid: vGrid, field: vField, mv: vMV, hood: vHood };
  document.addEventListener('DOMContentLoaded', () => { nav(); $('#gen').textContent = `Results generated ${R.generated} · engine ${R.engine}`; const h = location.hash.slice(1); show(VIEWS[h] ? h : 'start'); });
})();
