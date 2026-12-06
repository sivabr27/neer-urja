# Neer-Urja · daytime farm power that also saves groundwater

**Round 2 working prototype · Schneider Electric Yuva Yodha 2026 · Challenge 01 (Sustainable Agriculture: energy, water, productivity) · Team Bhoojal, BITSoM**

**Live demo:** https://sivabr27.github.io/neer-urja/ (the operator console; runs fully in the browser, no login)

The prototype is built as the software a DISCOM or state groundwater programme would run: an operator console with
tomorrow's pumping timetable, flexibility requests from the DISCOM, a feeder and village register, a farmer register,
meter-data ingest with validation, measurement and verification, and weekly DBT payment runs. A role switch shows the
DISCOM, state and Jal Sathi views, and *Field apps* previews the Jal Sathi smartphone and the farmer's keypad phone.
The engine and its data are explained separately under *How it works*.

Rajasthan is moving farm pumps to daytime solar power. That helps the grid, but when power is nearly free and has no
water rule, farmers pump more, and 2 of every 3 blocks are already over-exploited. Neer-Urja adds the missing water
layer on top of the DISCOM's daytime supply blocks:

1. **Allowance.** Each village gets a groundwater allowance from its own recharge (CGWB method), shared by crop, tightened from 140% to 100% of the sustainable level over 5 years.
2. **Schedule.** The DISCOM keeps its daytime blocks. A planner moves member pumps out of the winter-morning peak into spare-solar hours, inside the allowance, with every crop above a service floor.
3. **One call.** A 7 pm voice call in Hindi gives tomorrow's hours. Press 1 to accept. Overriding is always allowed; supply is never cut.
4. **Measure, then pay.** A pump logger and a flow test measure kWh and water. A weather-adjusted baseline plus a control feeder proves the saving. The state pays per verified m³; the DISCOM pays per verified kWh moved.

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

## Results (30 synthetic Dudu feeders, each calibrated to the real block; 28 pass every rule)

| Per 11 kV feeder per year | Median | P10 to P90 |
|---|---|---|
| Groundwater kept vs daytime blocks alone | 1.49 lakh m³ | 0.87 to 2.16 lakh m³ |
| Member cash gain | ₹6,271 | ₹3,165 to ₹10,343 |
| DISCOM net gain | ₹1.94 lakh | ₹0.47 to ₹5.15 lakh |
| Verified winter-peak relief | 63 kW | 0 to 105 kW |
| State cost per m³ kept | ₹4.48 | ₹3.64 to ₹5.46 |
| Share of the true saving that gets paid (M&V, 50 seasons) | 86% | 64% to 123% |

What changed from Round 1 because of real data: May crop water need at Dudu is 1.7× what R1 assumed, so the design now
works only where summer cropping is limited (15% base case; it fails at R1's 50%). The statistics also changed the
pilot: 2 + 2 feeders detect a 20% saving only 30% of the time, so the plan is a **shadow season on 2 + 2 feeders
(₹20.8 lakh, nobody paid)** followed by a **paid pilot on 6 + 6 feeders (₹60.7 lakh, 96% power)**.

## Run it

```bash
npm install        # React + Vite for the console
npm run dev        # http://localhost:5173 : the console with live reload
npm run build      # static build into index.html + assets/ (what GitHub Pages serves)
npm start          # http://localhost:8080 : the built console plus the reference API (Node 18+)
npm test           # 18 R1 engine tests + 16 R2 tests
npm run results    # rebuild results/r2_results.json and app/data.js from the real data (about 1 minute)
```

The build is fully static, so it can be hosted on any static host (GitHub Pages, Netlify, S3, an intranet server). The data pipeline (`data/pipeline/*.py`, Python 3.11 with
`pymupdf` and `requests`) re-downloads and re-parses the CGWB report and NASA POWER weather.

## Repository map

| Path | What it is |
|---|---|
| `web/` | Console source (React + Vite): `src/pages/` (Overview, Schedule, Flex, Feeders, Villages, Farmers, Ingest, Verification, Settlements, Field apps, How it works), `src/components/` (timetable, charts, tables, drawers) |
| `index.html`, `assets/` | The built console (generated by `npm run build`; do not edit) |
| `app/data.js` | Generated results bundle the console reads |
| `core/ingest.js` | Meter-reading schema and validation, shared by the console and the API |
| `core/engine.js` | R1 feeder engine, extended: hourly model of 240 pumps in 12 villages, allowances, planner, flexibility envelope |
| `core/realdata.js` | Real-data adapter: FAO-56 crop need into the engine, calibration to the CGWB stage of extraction |
| `core/mv.js` | Measurement and verification: per-pump baselines, control feeder, ASHRAE G14 checks, gaming tests, settlement, power analysis, DBT file |
| `api/server.js`, `api/openapi.yaml` | Reference API for a DISCOM or state system: schedule, flex requests, meter-reading ingest, settlements |
| `analysis/` | Builds every number shown (robustness, scenarios, M&V Monte Carlo, costs, scale) |
| `data/real/`, `data/pipeline/` | Real data and the scripts that fetch and parse it |
| `data/sample/pump_logs_sample.csv` | The ingest format for loggers / PM-KUSUM remote monitoring |
| `results/` | Generated results, DBT sample file |
| `audio/` | Hindi IVR clips (edge-tts demo voice; Bhashini in a pilot) |
| `docs/` | Solution document (`SOLUTION.md`), architecture diagram, data provenance (`DATA.md`), assumptions (`ASSUMPTIONS.md`, `ASSUMPTIONS_R1.md`) |
| `tests/` | `test_engine.cjs` (R1 guarantees) and `test_r2.cjs` (R2 checks) |

## Safety and limits

The pump starter keeps local control; if the cloud fails, pumps fall back to the published blocks. No AI model issues a
pump command; the planner is deterministic and every decision is logged with its binding constraint. This prototype does
not prove that real farmers behave like the model, or that real pump logs hit these baseline accuracies. That is exactly
what the shadow season measures before anyone is paid.

MIT licence. Built for a student competition; not affiliated with any DISCOM or government department.
