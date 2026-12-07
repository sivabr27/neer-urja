# Neer-Urja · daytime farm power that also saves groundwater

**Round 2 working prototype · Schneider Electric Yuva Yodha 2026 · Challenge 01 (Sustainable Agriculture: energy, water, productivity) · Team Bhoojal, BITSoM**

**Live demo:** https://sivabr27.github.io/neer-urja/ (the operator console; runs fully in the browser, no login)

The prototype is built as the software a programme office would run for one pilot feeder, in the pattern of
DERMS operator tools (programmes, events and settlement at the centre). It follows one operating day:

- **Today**: the day as a timeline (06:00 readings in → 07–10 peak → solar pumping → 15–18 DISCOM requests → 18:30 publish → 19:00 calls) on the live India clock, the tasks for your role, and three results shown both against DISCOM blocks and against today.
- **Plan**: *Tomorrow's plan* (the pumping timetable) and *Flex events*, where each DISCOM request moves from received → offered → scheduled → delivered → settled, and every refused kW carries a reason.
- **Measure & pay**: *Meter data* (a live stream of readings plus CSV upload, each row validated), *Verification* (including the hostile case where the baseline breaks) and *Payments* (who pays what, weekly DBT runs).
- **Register**: villages and allowances, farmers, feeders. **Field apps**: a preview of the Jal Sathi app and the farmer's keypad-phone call.

It opens on a *Start here* screen showing the four people who use it. Signing in as one opens a guide bar on every screen (why this screen, what to do, what happens next) that ends by handing over to the next person. A one-minute tour of the screens is also on Start here. A role switch shows the DISCOM, state and Jal Sathi
views. The engine and its data are explained separately under *How it works*. Every number carries a tag: Real, Derived,
Simulated or Assumption.

Rajasthan is moving farm pumps to daytime solar power. That helps the grid, but when power is nearly free and has no
water rule, farmers pump more, and 2 of every 3 blocks are already over-exploited. Neer-Urja adds the missing water
layer on top of the DISCOM's daytime supply blocks:

1. **Allowance.** Each village gets a groundwater allowance from its own recharge (CGWB method), shared by crop, tightened from 140% to 100% of the sustainable level over 5 years.
2. **Schedule.** The DISCOM keeps its daytime blocks. A planner moves member pumps out of the winter-morning peak into spare-solar hours, inside the allowance, with every crop above a service floor.
3. **One call.** A 7 pm voice call in Hindi gives tomorrow's hours. Press 1 to accept. Overriding is always allowed; supply is never cut.
4. **Measure, then pay.** A pump logger and a flow test measure kWh and water. A weather-adjusted baseline plus a control feeder estimates the saving. The state pays per verified m³; the DISCOM pays at least 30% of its own verified gain into the programme.

## What is real and what is simulated

| | Source | Tag in the app |
|---|---|---|
| Dudu block water account (recharge 6,224 ham, extraction 8,325 ham, stage 148.63%) | CGWB, *Dynamic Ground Water Resources of Rajasthan as on 31 March 2023*, block annexure (288 assessment units parsed; Dudu checked by hand) | Real |
| Daily and hourly weather at Dudu, Oct 2022 to Jun 2025 | NASA POWER (daily and hourly) | Real |
| Crop water need (ET0 → ETc, wheat Kc curve) | FAO-56 Penman-Monteith, computed in `data/pipeline/fetch_weather.py` | Derived |
| Recharge scale that reproduces Dudu's 148.63% today | Bisection in `core/realdata.js` | Derived |
| Policy facts (RERC DF/DSM 2026, MMKMUY ₹12,000, MSP 2026-27, state peak 19,165 MW) | Official orders and releases, listed in `docs/DATA.md` | Real |
| Pumps, farms, meter logs, payments | Synthetic, seeded, reproducible | Simulated |
| Summer cropping share, unit costs, behaviour | Stated assumptions, stress-tested | Assumption |

No real person's data is used. See [docs/DATA.md](docs/DATA.md) and [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md).

## Results (30 synthetic Dudu feeders, each calibrated to the real block; 28 pass every rule) [Simulated]

| Per 11 kV feeder per year, median (P10 to P90) | vs DISCOM daytime blocks | vs today's night supply |
|---|---|---|
| Groundwater kept | 1.49 lakh m³ (0.87 to 2.15) | 0.48 lakh m³ (−0.18 to 1.04) |
| Member cash gain | ₹7,495 (₹4,123 to ₹9,985) | same |
| DISCOM net gain, after its 30% share | ₹1.85 lakh (₹0.47 to ₹4.03 lakh) | same |
| State cost per m³ kept | ₹4.44 (₹3.69 to ₹5.39) | ₹14.86 |
| Winter-morning (07–10) load | 63 kW lower (0 to 105) | higher than today (showcase feeder: 167 → 303 kW) |
| Share of the true saving that gets paid (M&V, 50 seasons) | 80% (57% to 107%) | |

Read the two columns together. Against today, daytime power itself adds pumping (the "rebound", which the evidence does
not pin down), so Neer-Urja keeps about a third of the headline and the morning peak rises. It is best understood as
water-safe flexibility and insurance against the rebound. See `docs/SOLUTION.md` section 6.1.

The pilot plan: a **shadow season on 2 + 2 feeders (₹21.0 lakh, nobody paid)**, then a **paid pilot on 6 + 6 feeders
(₹61.1 lakh)**, with go/no-go gates on real baseline accuracy, rebound and over-irrigation.

## Run it

```bash
npm install        # React + Vite for the console
npm run dev        # http://localhost:5173 : the console with live reload
npm run build      # static build into index.html + assets/ (what GitHub Pages serves)
npm start          # http://localhost:8080 : the built console plus the reference API (Node 18+)
npm test           # 18 R1 engine tests + 16 R2 tests (also run on every push by GitHub Actions)
npm run results    # rebuild results/r2_results.json and app/data.js from the real data (about 1 minute)
```

The build is static (fonts load from Google Fonts, with system fallbacks), so it can be hosted on any static host (GitHub Pages, Netlify, S3, an intranet server). The data pipeline (`data/pipeline/*.py`, Python 3.11 with
`pymupdf` and `requests`) re-downloads and re-parses the CGWB report and NASA POWER weather.

## Repository map

| Path | What it is |
|---|---|
| `web/` | Console source (React + Vite): `src/pages/` (Today, Schedule, Flex, Ingest, Verification, Settlements, Villages, Farmers, Feeders, Field apps, How it works), `src/pages/Welcome.jsx` (Start here), `src/components/` (timetable, charts, tables, drawers, guide bar, tour), `src/lib/clock.js` (the operating day), `src/lib/journeys.js` (the four people and their screens) |
| `index.html`, `assets/` | The built console (generated by `npm run build`; do not edit) |
| `app/data.js` | Generated results bundle the console reads |
| `core/ingest.js` | Meter-reading schema and validation, shared by the console and the API |
| `core/engine.js` | R1 feeder engine, extended: hourly model of 240 pumps in 12 villages, allowances, planner, flexibility envelope |
| `core/realdata.js` | Real-data adapter: FAO-56 crop need into the engine, calibration to the CGWB stage of extraction |
| `core/mv.js` | Measurement and verification: per-pump baselines, control feeder, ASHRAE G14 checks, gaming tests, settlement, power analysis, DBT file |
| `api/server.js`, `api/openapi.yaml` | Reference API for a DISCOM or state system (runs locally with `npm start`; not hosted): schedule, flex requests, meter-reading ingest, settlements |
| `analysis/` | Builds every number shown (robustness, scenarios, M&V Monte Carlo, costs, scale) |
| `data/real/`, `data/pipeline/` | Real data and the scripts that fetch and parse it |
| `data/sample/pump_logs_sample.csv` | The ingest format for loggers / PM-KUSUM remote monitoring |
| `results/` | Generated results, DBT sample file |
| `audio/` | Hindi IVR clips (edge-tts demo voice; Bhashini in a pilot) |
| `docs/` | Solution document (`SOLUTION.md`), architecture diagram, data provenance (`DATA.md`), assumptions (`ASSUMPTIONS.md`, `ASSUMPTIONS_R1.md`) |
| `tests/`, `.github/workflows/test.yml` | `test_engine.cjs` (R1 guarantees) and `test_r2.cjs` (R2 checks), run by GitHub Actions on every push |

## Safety and limits

The pump starter keeps local control; if the cloud fails, pumps fall back to the published blocks. No AI model issues a
pump command; the planner is deterministic and every decision is logged with its binding constraint. This prototype does
not prove that real farmers behave like the model, or that real pump logs hit these baseline accuracies. That is exactly
what the shadow season measures before anyone is paid.

MIT licence. Built for a student competition; not affiliated with any DISCOM or government department.
