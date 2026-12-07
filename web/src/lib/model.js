/* Data layer: the same engine and generated results the API and tests use. Real block data and weather; simulated feeders, pumps and payments. */
import '../../../core/engine.js';
import '../../../core/mv.js';
import '../../../core/ingest.js';
import '../../../app/data.js';

export const N = globalThis.NeerUrja, MV = globalThis.NeerMV, ING = globalThis.NeerIngest;
export const R = globalThis.NU_RESULTS, WX = globalThis.NU_WEATHER;
export const IL = R.illustrative, S = R.robustness.stats, BL = R.block;
export const BASEP = Object.assign({ etcOverride: R.profile.etcOverride, cropFracOverride: { summer: R.profile.summerShare } }, IL.params);
export const CTRLP = Object.assign({}, BASEP, IL.controlParams);

let RES = null, RESC = null;
export const run = () => RES || (RES = N.run(BASEP));
export const runControl = () => RESC || (RESC = N.run(CTRLP));

export const FEEDER_ID = 'DUDU-11KV-F07';
export const pumpRef = i => 'NU-DUDU-' + String(i).padStart(4, '0');

// formatting
export const inr = v => '₹' + Math.round(v).toLocaleString('en-IN');
export const num = (v, d = 0) => Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });
export const pct = (v, d = 0) => (v * 100).toFixed(d) + '%';
export const lakh = v => (v / 1e5).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' lakh';
export const kW = mw => Math.round(mw * 1000) + ' kW';

export const STATUS = {
  active: { label: 'Joined', tone: 'ok', long: 'Allowance + schedule' },
  cropShift: { label: 'Crop-shift track', tone: 'warn', long: 'Allowance cannot cover crops: crop shift, drip and recharge instead of a cap' },
  lowCoverage: { label: 'Not protected', tone: 'bad', long: 'Too few member pumps: non-members would break the cap' },
  notJoined: { label: 'Did not join', tone: 'muted', long: 'Offered at the gram sabha, did not join' },
};

export const BIND = {
  baseline: 'Members have no more movable load in that window; the rest belongs to non-members, whose supply is never touched.',
  noStorage: 'Members without a tank or pond cannot take extra noon power without losing water to evaporation.',
  feeder: 'The feeder or transformer is already full in the hours the load would move to.',
  waterCap: 'Moving this load would push a member or village over its weekly water allowance.',
  tankFull: 'Tanks and ponds are already full.', offline: 'Controllers are offline.', served: 'Crops are already watered for the day.',
  nonparticipants: 'The remaining load belongs to non-members.',
};

/* Feeders: the illustrative feeder is DU-07; the other 29 come from the 30-feeder robustness run (same engine, re-calibrated draws). */
const ctrlIds = new Set([3, 12, 19, 24]);
export const feeders = R.robustness.rows.map((r, i) => {
  const no = i + 1, id = 'DU-' + String(no).padStart(2, '0');
  const isMain = no === 7;
  const role = isMain ? 'pilot' : ctrlIds.has(no) ? 'control' : no <= 10 ? 'shadow' : 'candidate';
  return {
    id, no, role, name: ['Bhojpura', 'Mokhampura', 'Saakhun', 'Gudha', 'Dudu town', 'Mozamabad', 'Bhojpura', 'Naraina', 'Phagi', 'Renwal'][i % 10] + (isMain ? '' : ' ' + (Math.floor(i / 10) + 1)),
    pumps: 240, villages: 12, active: isMain ? IL.feeder.active : r.active, members: isMain ? IL.feeder.members : r.partN,
    waterKept: isMain ? IL.water.netVsTier0 : r.netVsTier0, discomNet: isMain ? IL.money.discomNet : r.discomNet,
    firmKW: Math.round((isMain ? IL.grid.firmMW : r.firmMW) * 1000), farmerNet: isMain ? IL.money.farmerNetPer : r.farmerNetPer,
    perM3: isMain ? IL.money.publicPerM3 : r.publicPerM3, feasible: r.feasible, prices: r.prices, co2: r.co2,
  };
});
feeders[6].name = 'Bhojpura';

/* Villages of the pilot feeder, with engine-side membership. */
export function villages() {
  const r = run();
  return IL.villages.map((v, i) => {
    const pv = r.population.villages[i];
    return { ...v, id: i, pumps: pv.pumps, hard: pv.hard, depth: pv.depth, statusInfo: STATUS[v.status] };
  });
}

/* Synthetic farmer register (names are illustrative, not real people). */
const FIRST = ['Ramesh', 'Sita', 'Mohan', 'Kamla', 'Bhanwar', 'Geeta', 'Suresh', 'Santosh', 'Prakash', 'Laxmi', 'Hanuman', 'Manju', 'Ramkishan', 'Sunita', 'Gopal', 'Kailash', 'Pushpa', 'Shankar', 'Dhapu', 'Madan'];
const LAST = ['Jat', 'Meena', 'Gurjar', 'Sharma', 'Yadav', 'Saini', 'Choudhary', 'Bairwa', 'Kumawat', 'Mali'];
export function farmers() {
  const r = run(), vs = villages();
  return r.population.pumps.map((p, i) => {
    const v = vs[p.v], member = !!r.seasons.rabi.neer.part[i];
    return {
      i, ref: pumpRef(i), name: FIRST[(i * 7) % FIRST.length] + ' ' + LAST[(i * 3 + p.v) % LAST.length], village: v.name, vid: p.v,
      kw: p.kw, areaHa: p.area, method: p.method, storage: p.storage ? (p.tankCap > 0 ? 'tank' : 'pond') : 'none',
      member, villageStatus: v.status,
    };
  });
}
/* Tomorrow's timetable: share of each village's member pumps running in each hour (rabi, day 1), plus non-member DISCOM blocks. */
export function timetable(season = 'rabi', day = 1) {
  const r = run(), s = r.seasons[season], vs = villages(), runs = s._neer.run, stag = s._stagSim.run;
  const fs = farmers();
  const rows = vs.filter(v => v.status === 'active').map(v => {
    const mem = v.pumps.filter(i => fs[i].member);
    const hours = Array.from({ length: 24 }, (_, h) => mem.length ? mem.reduce((a, i) => a + (runs[i][day * 24 + h] || 0), 0) / mem.length : 0);
    return { name: v.name, id: v.id, members: mem.length, hours, used: v.budgetUse ? v.budgetUse[0] : null };
  });
  const non = fs.filter(f => !f.member).map(f => f.i);
  const nonHours = Array.from({ length: 24 }, (_, h) => non.reduce((a, i) => a + (stag[i][day * 24 + h] || 0), 0) / Math.max(1, non.length));
  return { rows, nonHours, nonCount: non.length };
}

/* Measurement & verification run (cached for the default options). */
const mvCache = {};
export function mvRun(o = {}) {
  const opt = { compliance: 0.9, inflators: 0.15, seed: 7, bonus: IL.params.bonus, flexPrice: IL.params.flexPrice, ...R.mv.rules, ...o };
  const k = JSON.stringify(opt);
  return mvCache[k] || (mvCache[k] = MV.run({ treated: run(), control: runControl(), weather: WX, options: opt }));
}

/* Flexibility events (seed). A static host has no server, so the console keeps its state in the browser. */
export const FLEX_SEED = () => [
  { id: 'FR-118', from: 'JVVNL DF/DSM cell', direction: 'relief', season: 'rabi', start: 7, hours: 3, kw: 200, status: 'received', at: 'Today 16:05', day: 'Tomorrow' },
  { id: 'FR-117', from: 'JVVNL DF/DSM cell', direction: 'relief', season: 'rabi', start: 8, hours: 2, kw: 40, status: 'delivered', at: '20 Jan 15:40', day: 'Today' },
  { id: 'FR-116', from: 'JVVNL DF/DSM cell', direction: 'absorb', season: 'rabi', start: 11, hours: 2, kw: 60, status: 'settled', at: '18 Jan 15:12', day: '19 Jan' },
  { id: 'FR-115', from: 'JVVNL DF/DSM cell', direction: 'relief', season: 'rabi', start: 7, hours: 3, kw: 120, status: 'settled', at: '15 Jan 17:02', day: '16 Jan' },
];
