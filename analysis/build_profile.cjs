// node analysis/build_profile.cjs : builds data/real/dudu_profile.json (engine inputs from real block + weather data).
const fs = require('fs'), path = require('path');
const N = require('../core/engine.js'), R = require('../core/realdata.js');
const csv = fs.readFileSync(path.join(__dirname, '../data/real/rajasthan_blocks_gwra2023.csv'), 'utf8').trim().split(/\r?\n/);
const hdr = csv[0].split(','), rows = csv.slice(1).map(l => { const c = l.split(','); return Object.fromEntries(hdr.map((h, i) => [h, i === 0 || h === 'category' ? c[i] : +c[i]])); });
const block = rows.find(r => r.name === 'JAIPUR DUDU');
const weather = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/real/dudu_weather.json'), 'utf8'));
const prof = R.buildProfile(N, block, weather);
prof.source = { block: 'CGWB, Dynamic Ground Water Resources of Rajasthan (as on 31 March 2023), block annexure; https://cgwb.gov.in/cgwbpnm/publication-detail/1293', weather: weather.source, method: weather.method };
prof.stateContext = { stage2025: 1.4711, overExploited: 213, units: 302, source: 'PIB, GWRA 2025' };
prof.sunHourly = weather.sunHourly;
fs.writeFileSync(path.join(__dirname, '../data/real/dudu_profile.json'), JSON.stringify(prof, null, 1));
console.log(JSON.stringify({ block: prof.block, etc: prof.etcOverride, rechargeScale: prof.rechargeScale, stage: prof.modelledStageToday }, null, 1));
