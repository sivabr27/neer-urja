# Data used: source and type

Every value in the app is tagged **Real**, **Derived**, **Assumption** or **Simulated**. This file lists where each comes from.

## Real (published data, used as is)

| Data | Source | File | How it is used |
|---|---|---|---|
| Groundwater account of 288 Rajasthan assessment units (area, recharge by source, natural discharge, extractable resource, extraction by use, stage, category) | CGWB, *Dynamic Ground Water Resources of Rajasthan (as on 31 March 2023)*, block annexure. https://cgwb.gov.in/cgwbpnm/publication-detail/1293 | `data/real/rajasthan_blocks_gwra2023.csv` (built by `data/pipeline/parse_gwra.py`) | Dudu row sets the calibration target (148.63%) and the block facts on screen; the over-exploited rows size the scale-up |
| Daily weather at Dudu (26.65 N, 75.24 E), 1 Oct 2022 – 30 Jun 2025: Tmax, Tmin, humidity, wind, solar radiation, rain | NASA POWER daily API (community AG) | `data/real/dudu_weather.json` (built by `data/pipeline/fetch_weather.py`) | ET0 and crop water need; weekly weather for the M&V baselines (rabi 2023-24 shadow season, 2024-25 pilot season) |
| Hourly solar radiation at Dudu, January and May 2025 | NASA POWER hourly API | same | Confirms the spare-solar window (peak 11:00–13:00) |
| Rajasthan GWRA 2025: 147.11% stage, 213 of 302 units over-exploited | PIB release on GWRA 2025 | `data/real/dudu_profile.json` (stateContext) | Context on the start screen |
| RERC DF/DSM Regulations 2026: 0.25% / 1% / 1.5% / 2% of peak FY27–FY30; ₹0.20 crore/MW | Energetica India report on the regulations | engine defaults | DISCOM value of verified relief |
| Rajasthan peak 19,165 MW (Feb 2025), winter-morning peak | CEA resource adequacy plan for Rajasthan; CEIC | engine defaults | Regulatory target sizing |
| MMKMUY ₹1,000/month per metered farmer (₹12,000/yr) | State scheme notices | engine defaults | Ceiling on state cost per member |
| MSP 2026-27: wheat ₹2,585, mustard ₹6,200, gram ₹5,875 per quintal | Government of India MSP announcement | solution document | Crop-shift revenue argument |
| Rajasthan rabi 2024 targets: mustard 40.5, wheat 32, gram 22.5 lakh ha; national zaid ≈ 60 lakh ha | State agriculture department; Government of India | solution document | Summer-crop share assumption |

Round 1 sources with links (Kleinman Center rebound, Gujarat and Punjab pilots, IWMI pump factors, Khet Talai, battery tariffs) are in `docs/ASSUMPTIONS_R1.md`.

## Derived (computed from real data with a standard method)

| Value | Method | Code |
|---|---|---|
| Reference evapotranspiration ET0 | FAO-56 Penman-Monteith, daily | `data/pipeline/fetch_weather.py` |
| Crop water need ETc | ET0 × wheat Kc curve (0.4 / 1.15 / 0.4, sown 15 Nov; summer Kc 1.0), minus effective rain | same |
| Representative crop need: January 3.2, March 3.92, May 9.03 mm/day | Mean of the representative weeks; band kept at R1's relative width (±14%, ±10%, ±8%) | `core/realdata.js` |
| Recharge scale | Bisection so the modelled stage of extraction today = 148.63% | `core/realdata.js`, `analysis/build_profile.cjs` |
| Dudu recharge, extraction and overdraft in mm and m³ | Unit conversion (1 ham = 10,000 m³) | `core/realdata.js` |
| Village allowances | CGWB water-balance method on the calibrated hydrology | `core/engine.js` |

## Assumption (our estimates, stress-tested)

See `docs/ASSUMPTIONS.md`.

## Simulated (synthetic, seeded, reproducible)

| Data | How it is generated |
|---|---|
| 240 pumps in 12 villages per feeder (size, head, efficiency, area, storage, irrigation method, behaviour) | `core/engine.js` `population()`, seeded; 30 draws for robustness |
| Hourly feeder load and pumping under today / daytime blocks / Neer-Urja | `core/engine.js` |
| Daily pump logs (kWh, run minutes, gaps, outages, shocks) for shadow and pilot seasons, treated and control feeders | `core/mv.js` `simulateSeason()`, driven by the real weekly weather |
| Payments, DBT file | `core/mv.js` |
| Sample ingest file | `data/sample/pump_logs_sample.csv` |

No real person's data is used anywhere. Farmer names and IDs in the Jal Sathi screen are placeholders.
