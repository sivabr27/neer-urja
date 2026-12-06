# Neer-Urja: assumption and source register (engine v2)

Every number in the solution document, the project overview, the deck and the simulator comes from `neer-urja-twin/engine.js`. The run is scripted in `analysis/generate_results.cjs` and its output is `analysis/results.json`. This register lists each input and what kind of input it is.

**Tags**
- **S (sourced):** taken from a cited public source.
- **D (derived):** calculated from sourced numbers.
- **A (assumption):** our choice. The range we tested is given.
- **M (model output):** produced by the simulator.

The villages, farmers, pumps and feeder are synthetic. The model is a planning simulator. It has not been calibrated against field data.

## 1. Groundwater and allocation

| Input | Value | Tag | Range tested | Source or reasoning |
|---|---|---|---|---|
| Rajasthan stage of extraction | 147.11% | S | n/a | [PIB, GWRA 2025](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2220203&lang=1&reg=6) |
| Over-exploited units | 213 of 302 (70.5%) | S | n/a | same |
| Rajasthan recharge and extraction | 12.87 BCM recharge, 17.10 BCM extraction | S | n/a | same, via [Vision IAS summary](https://visionias.in/current-affairs/monthly-magazine/2026-01-28/environment/dynamic-groundwater-resources-assessment) |
| Natural discharge share of recharge | 9.7% | D | n/a | 1 − (17.10 / 1.4711) / 12.87, so extractable resource is about 11.62 BCM |
| Extraction split | 85% irrigation, 14% domestic, 0.8% industry | S | n/a | [PRS brief, Rajasthan Groundwater Bill 2024](https://prsindia.org/files/bills_acts/bills_states/rajasthan/2024/Brief_RJ_Groundwater_Bill_2024.pdf) |
| Recharge per village unit | Alluvial 42 mm/yr, hard rock 26 mm/yr (±10% by village) | A | −25% / +30% | Chosen so modelled stages of extraction (122-152% alluvial, 143-211% hard rock) bracket the state's 147% |
| Aquifer unit area per village | 900-1,150 ha alluvial, 800-1,050 ha hard rock | A | scales with feeder size | Typical Rajasthan village area |
| Domestic and livestock reserve | 70 L per person per day, 1,800-3,200 people | A | n/a | JJM rural norm is 55 L/person/day; livestock added |
| Other connections in the unit | 40% of the unit's pumps are not on this feeder | A | 0-80% | They pump 15,000 m³/yr (alluvial) or 9,000 m³/yr (hard rock) |
| Allocation method | Sustainable pool = extractable recharge − domestic. Shared by **crop duty**: each farm's declared crops at reference evapotranspiration (ET, crop water use) and 75% field efficiency | A | n/a | Mirrors how Indian canal irrigation allocates water by crop duty. Heat changes crop demand, not the allowance; tested in `test.cjs` |
| Glide path | Year 1 allowance = 140% of sustainable, falling to 100% by year 5 | A | years 1-5 | Today's use is about 147%, so year 1 removes over-pumping first |
| κ (kappa) threshold for the time-shift track | Allowance must cover ≥110% of standard crop need | A | n/a | Below this, the margin for meter error and non-members is gone. Villages below it go on the crop-shift track |
| Village quorum | Projected use of members plus non-members ≤ 97% of budget | A | n/a | Pre-enrolment check. It stops a cap being promised where non-members would break it |
| Return flow from irrigation | 10% of pumped water | A | 0-50% | Low end of GEC-2015 guidance for non-paddy fields with a deep water table ([CGWB GEC-2015](https://www.cgwb.gov.in/cgwbpnm/publication-detail/340)) |
| Specific yield (water-table conversion) | Alluvial 0.08-0.16, hard rock 0.01-0.03 | A | full range used | Typical textbook ranges. Used only to give a one-year range, never a multi-year forecast |

## 2. Farms, crops and water use

| Input | Value | Tag | Range tested | Source or reasoning |
|---|---|---|---|---|
| Pumps per feeder | 240 in 12 villages | A | 60-1,200 | Typical rural 11 kV feeder |
| Pump size | 3.7 / 5.6 / 7.5 kW (35/50/15%) | A | n/a | Common grid-pump ratings |
| Pump physics | kWh/m³ = 0.002725 × head ÷ efficiency | S | n/a | Standard hydraulics. Efficiency 36-50% |
| Farm area | Median 1.5 ha (log-normal), ×0.7 in hard rock | A | n/a | Small and marginal focus; the Rajasthan average holding is about 2.7 ha |
| Irrigation method | Flood 62%, sprinkler 75%, drip 85% field efficiency | A | n/a | Rajasthan rabi is sprinkler-heavy. Sprinklers add 20 m and drip 10 m of pumping head |
| Seasons | January rabi (10 weeks, ET 2.4-3.2 mm/day), March late rabi (8 weeks, 3.8-4.6), May summer (10 weeks, 4.8-5.6) | A | heat +0 to +8 °C | 28 irrigation weeks a year. Kharif (monsoon) excluded |
| Share of farms irrigating | 100% / 90% / 50% | A | n/a | Summer is only for vegetables and fodder |
| Over-pumping today | 1.20-1.55 × crop need, limited by 6 h supply | A | n/a | Unmetered, flat-tariff behaviour. Not measured in Rajasthan; a pilot must measure it |
| Noon losses (11:00-16:00) | Flood 96/93/87%, sprinkler 93/88/80%, drip 99/98/97% of water delivered (Jan/Mar/May) | A | n/a | Summer flood value follows an arid-climate timing study ([King Abdulaziz University, Saudi Arabia](https://aaa.kau.edu.sa/Files/155/Researches/60190_32090.pdf)) |
| Daytime pumping rebound | +8% when supply moves to daytime blocks | A | 0-16% | Solar-pump adopters raised withdrawals 16-39% ([Kleinman Center](https://kleinmanenergy.upenn.edu/commentary/blog/powering-farms-or-draining-aquifers-solar-irrigation-and-the-hidden-costs-of-clean-energy/)). A 6-hour grid block caps the effect, so we use half the low end |
| Storage | 35% of farms. 30% of these have a small tank (30-60 m³), 70% a lined pond (400-800 m³) | A | 15-70% | Khet Talai subsidy minimum is 400 m³ ([myScheme](https://www.myscheme.gov.in/schemes/kt)) |
| Pond losses | 1% of stock a day | A | n/a | Evaporation plus seepage |
| Dawn lift from pond | 0.0545 kWh/m³ (10 m head, 50% efficient booster) | D | n/a | The second lift the earlier version ignored |
| Laser-levelling on-ramp | Flood efficiency 62% → 72% for members; ₹500/ha/yr | S/A | n/a | 15-30% water saving ([CGIAR CCAFS](https://ccafs.cgiar.org/node/50500?page=37)); low end used. Cost is an assumption |
| Crop shift | Wheat to mustard or gram cuts crop water about 30% | A | 0-100% of farms in tight villages | ₹8,000/ha payment and ₹8,000/ha revenue loss assumed |
| Crop-service floor | Critical-stage farms ≥95% of weekly need, others ≥90%; no day <80%; never more than 2 points worse than today | A | n/a | Hard rule in the planner. Critical stage is a phenology proxy (35/50/30% of farms) |
| Yield proxy | FAO yield response factor Ky (1.05 wheat, 1.1 vegetables) × change in coverage × ₹55,000-60,000/ha | A | n/a | Shown separately, never in the headline |

## 3. Metering and behaviour

| Input | Value | Tag | Range tested | Source or reasoning |
|---|---|---|---|---|
| Energy-to-water estimate | m³ = kWh × pump factor, per-pump error SD 7% after a flow test | A | 0-30% | IWMI field factors 4.7-9.4 m³/kWh ([Alam et al. 2026](https://doi.org/10.1016/j.nexus.2026.100746)). R² 0.92 is an aggregate fit, not a per-pump error |
| Conservative scheduling margin | Allowance enforced on estimate × 1.05 | A | 0-50% | Village errors average out. Individual exceedances are reported |
| Compliance | 90% of members follow the schedule. Those who override pump their habitual excess and lose that week's bonus | A | 50-100% | Soft cap. Supply is never cut |
| Enrolment, individual mode | Max 60%, centre ₹150/week net benefit | A | n/a | Punjab's PBPK pilot had low uptake ([PBPK summary](https://www.gktoday.in/how-the-paani-bachao-paise-kamao-of-punjab-checks/)). Gujarat's pay-to-save pilot showed no effect on water use ([Fishman et al. 2016](https://qsel.columbia.edu/assets/uploads/blog/2016/publications/india-groundwater.pdf)) |
| Enrolment, village mode (default) | Gram sabha adopts if most farmers gain; default enrolment; 10% opt out | A | n/a | Design response to PBPK. Farms whose allowance cannot cover their crop are never enrolled |
| Controller availability | 92% online; 95% respond to an event | A | 0-100% | Only delivered kWh are paid |

## 4. Grid and regulation

| Input | Value | Tag | Range tested | Source or reasoning |
|---|---|---|---|---|
| DFPO (demand-flexibility obligation) | 0.25% / 1% / 1.5% / 2% of the previous year's peak, FY27-FY30 | S | n/a | [Energetica, RERC DF/DSM 2026](https://www.energetica-india.net/news/rerc-issues-dfdsm-regulations-2026-with-fy-29-30-targets-bans-diesel-gensets) |
| Incentive and penalty | ₹0.20 crore/MW above target; ₹0.20 crore/MW penalty below; no penalty in FY2026-27 | S | n/a | same |
| Rajasthan peak | 19,165 MW (Feb 2025), +4.5%/yr | S/A | 0-20% growth | Record peak reported Feb 2025. Growth rate is our assumption |
| Other DFPO programmes | 100 MW (half of the FY28 target) | A | 0-600 MW | Sets the DISCOM's shortfall. With no shortfall, value is a contingent incentive and is not counted |
| Winter-morning peak | 07:00-10:00 in rabi weeks; evening 18:00-22:00 in summer | S/A | n/a | Rajasthan's annual peak is winter-morning and agriculture-driven (CEA resource adequacy report, as cited in the second review). Exact hours are our assumption |
| Marginal purchase price (₹/kWh) | Noon surplus 0.6, night 4.2, day 4.8, shoulder 5.0, winter peak 8.0, summer evening peak 9.5 | A | noon 0.6-2.5 | Planning assumption, not a merit order. A ₹2.5 noon price (PPA variable cost) is tested |
| T&D losses | 12% | A | 20% | Applied to purchase cost |
| Farmer tariff revenue | ₹0.6/kWh | A | n/a | Rajasthan farm connections are metered and subsidised under MMKMUY |
| CO₂ factors (kg/kWh) | Night 0.90, peak 0.88-0.90, shoulder 0.85, day 0.62, noon surplus 0.71 × (1 − 50% credit) | A | credit 0-100% | Grid average about 0.71. The share of noon power that would otherwise be curtailed is unknown, so 0-100% is reported |
| Comparator (Tier 0) | Village-group 6 h blocks within 06:00-18:00, start times chosen to minimise DISCOM cost under the feeder limit | M | n/a | The strongest alternative needing no new hardware. Rajasthan plans daytime farm supply ([Deccan Herald](https://www.deccanherald.com/india/rajasthan/rajasthan-to-adopt-maharashtra-model-to-supply-electricity-to-farmers-during-daytime-2868233)) |
| Feeder limit | 60% of connected pump kW | A | 30-100% | Transformer and feeder rating |

## 5. Costs and payers

| Input | Value | Tag | Range tested | Source or reasoning |
|---|---|---|---|---|
| Member metering and control | ₹6,000 per pump (energy logger and GSM starter), 7 years at 10% | A | ₹15,000 | Tier 1 hardware. A drive (VFD) only on KUSUM-C pumps, not costed |
| Flow-test calibration | ₹400 per pump per year (one test every two years) | A | ₹1,500 | Portable flowmeter visit |
| Jal Sathi (village operator) | One per 100 member pumps, ₹84,000/yr (₹7,000 a month) | A | one per 50 | Second review suggested 100-150 pumps per ₹5,000-8,000/month honorarium |
| Voice calls and SMS | ₹0.6/min, one call a day, one SMS a week | S/A | n/a | Indian outbound voice about ₹0.6/min ([Plivo India pricing](https://www.plivo.com/voice/pricing/in/)) |
| Platform | ₹150 per pump per year | A | n/a | Cloud and SIM data |
| Independent verification | ₹75,000 per feeder per year | A | n/a | |
| Aggregator margin | 10% | A | n/a | |
| Farmer participation cost | ₹500/yr, plus ₹1,500/yr pond upkeep | A | n/a | |
| Payer split | DISCOM pays only performance credits for verified peak relief and noon absorption against Tier 0. The state water programme pays the water bonus, programme costs, levelling, crop shift, and a top-up if dispatch raises the DISCOM's purchase cost | A (design) | state share 0-100% | DISCOM pays for flexibility; the state pays for water |
| Public ceiling | ₹12,000 per member per year | S/A | ₹0 forces "no design" | Equals the MMKMUY power subsidy, up to ₹12,000 a year per metered farmer ([Powerline](https://powerline.net.in/2021/06/11/rajasthan-government-to-pay-rs-1000-per-month-to-metered-agriculture-consumers/)). Whether the state would re-purpose it is unconfirmed |
| Battery benchmark | ₹1.48-2.3 lakh/MW/month (2-hour, 2025 tenders) | S | n/a | [Mercom](https://www.mercomindia.com/lowest-energy-storage-auction-tariffs-in-2025), [JMK/IEEFA](https://jmkresearch.com/renewable-sector-published-reports/viability-of-standalone-battery-energy-storage-tariffs-discovered-in-2025/) |

## 6. Figures checked on 4 Oct 2026 (final pass)

- **Punjab PBPK.** Confirmed: about 200 farmers enrolled on 3 pilot feeders in Jalandhar and Hoshiarpur, with 6-25% water saved and no loss of productivity ([TERI](https://teriin.org/press-release/around-200-farmers-enrolled-paani-bachao-paise-kamao-scheme-10-felicitated-bambiwal); [World Bank / UNESCWA](https://archive.unescwa.org/sites/www.unescwa.org/files/events/files/5.3_innovative_electricity-groundwater_management_in_india-m.gulati-world_bank.pdf)). The "32% then 5%" uptake figures could not be confirmed, so the deck no longer quotes them.
- **Rajasthan peak.** Confirmed: 19,165 MW in February 2025; the annual peak falls on winter mornings (December-February), driven by agriculture ([CEA resource adequacy plan for Rajasthan](https://cea.nic.in/wp-content/uploads/resource_adequacy_st/2024/08/Resource_Adequacy_Report_for_Rajasthan_upto_2031_32-1.pdf); [CEIC](https://www.ceicdata.com/en/india/electricity-demand-and-supply/power-peak-demand-northern-rajasthan)). The exact 07:00-10:00 window is still our assumption.
- **MMKMUY.** Confirmed active in 2026: about 11 lakh beneficiaries, ₹1,000 a month credited against bills ([sarkariyojana.com](https://sarkariyojana.com/mukhyamantri-kisan-mitra-urja-yojana-rajasthan/)). Treated as a benchmark: Neer-Urja's state cost is new spending unless part of it is redirected.
- **RERC measurement rules.** Not confirmed. The regulations include baseline and verification provisions, but we could not read the detail ([Energetica](https://www.energetica-india.net/news/rerc-issues-dfdsm-regulations-2026-with-fy-29-30-targets-bans-diesel-gensets)). Listed as a risk on slide 12 with a fallback.
- **Candidate districts.** All 16 blocks of Jaipur district are over-exploited; Jhunjhunu and Sikar are also over-exploited ([news report of CGWB data](https://www.deccanherald.com/india/in-rajasthan-groundwater-over-exploited-in-219-blocks-1191545.html)). Which districts already have daytime supply (24 districts as of the latest report) still needs checking.
