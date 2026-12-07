/* Field apps: the Jal Sathi smartphone and the farmer's keypad phone (ported from the R2 prototype). */
import { R, run as live, num, pct } from '../lib/model.js';
const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const HANDSET = (c, sz, rot) => `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" style="vertical-align:middle${rot ? ';transform:rotate(135deg)' : ''}"><path fill="${c}" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>`;
  const SV = (d, w = 14, h = 14, vb = '0 0 24 24', extra = '') => `<svg class="gl" viewBox="${vb}" width="${w}" height="${h}" aria-hidden="true" ${extra}>${d}</svg>`;
  const SIG = (n = 3) => SV([0, 1, 2, 3].map(i => `<rect x="${i * 5}" y="${12 - i * 3 - 3}" width="3.4" height="${i * 3 + 3}" rx=".6" fill="currentColor" opacity="${i < n ? 1 : .35}"/>`).join(''), 16, 11, '0 0 19 12');
  const BAT = SV('<rect x=".5" y=".5" width="19" height="10" rx="2" fill="none" stroke="currentColor"/><rect x="2.5" y="2.5" width="11" height="6" rx="1" fill="currentColor"/><rect x="20" y="3.5" width="2" height="4" rx=".8" fill="currentColor"/>', 20, 11, '0 0 23 11');
  const DROP = SV('<path d="M12 3C9 8 6 11.5 6 15a6 6 0 0 0 12 0c0-3.5-3-7-6-12z" fill="currentColor"/>', 15, 15);
  const FORM = SV('<rect x="5" y="4" width="14" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 3h6v3H9zM8.5 11h7M8.5 15h5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>', 18, 18);
  const SYNC = SV('<path d="M7 4v12m0 0-3-3m3 3 3-3M17 20V8m0 0-3 3m3-3 3 3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>', 18, 18);
  const DOT = '<i class="netdot"></i>';
  const IVR = {
    call_schedule: 'राम राम सा, किसान भाई। नीर ऊर्जा की ओर से कल का समय। कल सुबह 7 से 10 बजे तक पंप बंद रखें। दोपहर 12 से 3 बजे तक पंप चलाएँ और टंकी भरें। इस हफ़्ते आपके पानी के हिस्से में से 600 घन मीटर बाकी है। मानने के लिए 1 दबाएँ। कल नहीं मान सकते तो 2 दबाएँ। जल साथी से बात करने के लिए 9 दबाएँ।',
    call_en: 'Greetings. Tomorrow: keep the pump off 7–10 am. Run it 12–3 pm and fill the tank. 600 m³ of your water share is left this week. Press 1 to accept, 2 if you cannot, 9 to talk to your Jal Sathi.',
    key1: 'धन्यवाद। आपकी हाँ दर्ज हो गई। कल शाम फिर फ़ोन आएगा।', key1_en: 'Thank you. Your yes is recorded.',
    key2: 'ठीक है। आप अपने समय पर पंप चला सकते हैं। बिजली नहीं कटेगी। बस इस हफ़्ते का पानी बचत भुगतान नहीं मिलेगा।', key2_en: 'OK. You can run the pump at your own time. Power will not be cut. Only this week\'s water payment is forfeited.',
    key9: 'आपकी जल साथी कल दिन में आपको फ़ोन करेंगी। धन्यवाद।', key9_en: 'Your Jal Sathi will call you tomorrow.'
  };
  export function mountField(el) {
    const r = live(), act = r.population.villages.filter(v => r.villageStatus[v.id] === 'active');
    const ex = R.mvExample, lines = ex.lines.filter(l => !l.gap);
    el.innerHTML = `
    <h2>In the village: the Jal Sathi's app and the farmer's phone</h2>
    <p class="lead">Two thirds of these farmers use feature phones, and speech recognition mishears 16–35% of words on field audio. So the farmer gets <b>one voice call and one keypress</b>; a trained village operator (Jal Sathi, one per ~100 pumps) does enrolment, consent and the flow test on an offline-first app.</p>
    <div class="phones">
      <div class="phone-col"><h4 class="phone-cap">Jal Sathi app <span class="small">preview · planned Android app, works offline</span></h4>
      <div class="sp"><div class="sp-screen">
        <div class="sp-status"><span>18:42</span><span class="sp-cam"></span><span class="sp-sig">${SIG(3)} 2G ${BAT}</span></div>
        <div class="sp-appbar"><span class="sp-title">${DROP} Neer-Urja · Jal Sathi</span><small id="net">${DOT} offline</small></div>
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
        <div class="sp-tabs"><button data-js="enrol" class="on"><span class="i">${FORM}</span>Enrol</button><button data-js="flow"><span class="i">${DROP}</span>Flow test</button><button data-js="queue"><span class="i">${SYNC}</span>Queue</button></div>
        <div class="sp-home"></div>
      </div></div></div>
      <div class="phone-col"><h4 class="phone-cap">Farmer's feature phone <span class="small">keypad · Hindi voice call · SMS</span></h4>
      <div class="fp ring" id="fp">
        <div class="fp-ear"></div><div class="fp-brand">KISAN 2G</div>
        <div class="fp-screen"><div class="fp-lcd">
          <div class="fp-status"><span>${SIG(4)} Jio</span><span>19:00</span><span>${BAT}</span></div>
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
    const drawQ = () => { $('#q-list').innerHTML = Q.length ? Q.slice(-8).reverse().map(x => `<div class="queue">${x.synced ? '✓ synced' : 'waiting'} · <b>${x.type}</b> ${x.type === 'enrolment' ? `${x.name}, ${x.village}, consent ${x.consentHash}` : `pump factor ${x.pumpFactor} m³/kWh ${x.valid ? '' : '(needs re-test)'}`}</div>`).join('') : 'Queue is empty. Enrol a farmer or save a flow test.'; };
    $('#q-sync').onclick = () => { $('#net').innerHTML = DOT + ' online · syncing'; setTimeout(() => { Q.forEach(x => x.synced = true); saveQ(); drawQ(); $('#net').innerHTML = DOT + ' online'; $('#q-msg').textContent = `${Q.length} record(s) synced (demo: stored locally)`; }, 700); };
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

