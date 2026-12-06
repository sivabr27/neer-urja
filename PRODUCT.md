# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite (user's choice, Dec 2026), static build that hosts anywhere (GitHub Pages today); source on GitHub. The existing dependency-free engine (`core/engine.js`, `core/realdata.js`, `core/mv.js`), the generated results (`app/data.js`), the Node API (`api/server.js`) and the 34 tests stay and are reused, not rewritten.

## Users

- **Primary: the Neer-Urja programme operator.** The ops team that runs the scheme for a DISCOM and a state groundwater department across a block's 11 kV feeders. Daily job: ingest meter and weather data, check data quality, publish tomorrow's pump schedule, answer DISCOM flexibility requests, watch village water allowances, run weekly settlements and the season true-up, and send the DBT payment file.
- **Secondary views (role switcher):** DISCOM DF/DSM cell (feeder load, flex requests, verified kWh, invoices); State groundwater / agriculture department (village allowances, water saved, payments, cost per m³); Jal Sathi field worker (enrolment, flow tests, offline sync, shown as a field-app preview); Farmer (keypad-phone IVR call and SMS receipt, shown as a preview).
- **Pitch audience:** a company (e.g. Schneider Electric) or a DISCOM evaluating the product; competition judges.

## Product Purpose

A water layer for daytime farm power in India. It gives each village a groundwater allowance from its own recharge, schedules member pumps out of the winter-morning peak into spare-solar hours inside that allowance, tells each farmer tomorrow's hours with one Hindi call, and measures and pays: the state pays per verified m³ saved, the DISCOM per verified kWh moved. Success: groundwater kept per feeder per year vs the DISCOM's daytime blocks alone, verified against a control feeder.

## Positioning

The only scheme that ties daytime solar-feeder scheduling to a groundwater allowance and pays two buyers (state water, DISCOM flexibility) from one measurement: per-pump weather-normalised baselines, control-feeder difference-in-differences, anti-gaming screens, settlement at the lower confidence bound. Supply is never cut; participation is voluntary.

## Operating Context

Rajasthan pilot: Dudu block (Jaipur), stage of extraction 148.63% (CGWB GWRA 2023). Feeders of ~240 pumps across ~12 villages. Daily cycle: ~6 pm plan, 7 pm IVR call, keypress 1/2/9 saved. Weekly: logger readings vs baseline, 80% advance by DBT, SMS receipt. Season end: control-feeder correction, true-up, verifier signs DBT file, DISCOM pays verified kWh. Yearly: allowance tightens 140% → 100% over five years. Integrations planned: PFMS/DBT, AgriStack, Bhashini, IVR/SMS gateway, PM-KUSUM remote monitoring, DISCOM meter data, RERC DF/DSM 2026.

## Capabilities and Constraints

- Real data: CGWB GWRA 2023 block annexure (288 units), NASA POWER weather (FAO-56 ET0), Rajasthan context figures. Simulated: 30 synthetic feeders, pumps, logs, payments, farmers. No real person's data.
- Engine: hourly feeder simulation, 81-design price planner, flexibility envelope with refusal reasons, M&V (ASHRAE G14 checks), settlement, gaming tests, power analysis, DBT CSV.
- API: health, block, villages, schedule, flex requests, meter-readings ingest (CSV/JSON with validation), settlements, settlements.csv; OpenAPI spec.
- The planner is deterministic; no AI issues pump commands; pumps fall back to published blocks if the cloud fails.
- Hosted as a static site; no backend at runtime on GitHub Pages, so in-browser state stands in for a server (labelled as demo).

## Brand Commitments

Name "Neer-Urja" (water-energy). Team Bhoojal, BITSoM. Hindi-first farmer interface. Every number tagged Real / Derived / Assumption / Simulated.

## Evidence on Hand

`results/r2_results.json` and `app/data.js` (all headline results), `data/real/*` (CGWB, weather, Dudu profile), `data/sample/pump_logs_sample.csv`, `audio/*.mp3` (Hindi IVR clips), `docs/SOLUTION.md`, `docs/architecture.svg`. No customers, pilots, testimonials or prices beyond the modelled costs; none may be invented.

## Product Principles

1. Never cut supply; every override is allowed and only forfeits that week's water payment.
2. Pay only for what is measured, at the conservative bound.
3. Show the reason for every refusal and every number's provenance.
4. Village first: allowances, ledgers and decisions at village scale.
5. Works for a farmer with a keypad phone and a Jal Sathi with no signal.

## Accessibility & Inclusion

Farmer channel is voice + keypad in Hindi; field app works offline. Operator console targets WCAG AA contrast and keyboard use.
