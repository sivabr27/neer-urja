# Neer-Urja: solution document (Round 2)

**Daytime farm power that also saves groundwater**
Schneider Electric Yuva Yodha 2026 · Challenge 01: Sustainable Agriculture (energy, water and productivity)
Team Bhoojal, BITSoM: Prathamesh Satam, Sivasankaran BR
Prototype stage: working software · Live demo: https://sivabr27.github.io/neer-urja/ · Code: https://github.com/sivabr27/neer-urja

How to read this document: every number carries its origin. **[Real]** = published data. **[Derived]** = computed from published data with a standard method. **[Assumption]** = our stated estimate, stress-tested. **[Simulated]** = output of the prototype on synthetic farms built around the real data. Section 15 lists the sources.

**Where to find what.** How it runs on the ground: 3.6. Why it has not been done before and the problems we expect: 8.1–8.2. Who benefits: 13.1. Costs: 10. Objections and answers: 12.

---

## 1. Summary in one page

**Problem.** India is moving farm pumps from night to daytime solar power. Rajasthan plans daytime supply for farm feeders by 2027 [Real]. Daytime power is better for farmers and for the grid, but it comes with no water rule. Farmers who get cheap, reliable daytime power pump more: solar-pump adopters raised groundwater withdrawals by 16–39% [Real, Kleinman Center 2025]. And the water is already gone: Rajasthan pumps 147% of its safe groundwater yield, with 213 of 302 assessment units over-exploited [Real, CGWB GWRA 2025]. Dudu block (Jaipur), our test case, pumps 8,325 hectare-metres a year against a safe limit of 5,602, a stage of extraction of 148.63% [Real, CGWB GWRA 2023].

**Idea.** Neer-Urja is a *water layer* that sits on top of the power company's (DISCOM's) daytime supply blocks. It does four things:

1. **Allowance.** Each village gets a groundwater allowance from its own recharge, using the CGWB's own water-balance method, shared out by crop and tightened from 140% to 100% of the sustainable level over five years.
2. **Schedule.** The DISCOM keeps its daytime blocks. A planner moves *member* pumps out of the winter-morning peak (07:00–10:00) into spare-solar hours, inside the allowance, with every crop kept above a minimum service level.
3. **One call.** Every evening the farmer gets a voice call in Hindi with tomorrow's hours. Press 1 to accept. Overriding is always allowed and supply is never cut.
4. **Measure, then pay.** A pump logger and a one-time flow test measure electricity and water. A weather-adjusted baseline, corrected with a control feeder, proves the saving. The **state** pays the farmer per verified cubic metre of water saved; the **DISCOM** pays per verified kWh of load moved.

**What Round 2 adds.** Round 1 was a concept with a simulator. Round 2 is working software on real data:

- The engine now runs on the real CGWB water account for Dudu and on real NASA POWER weather, turned into crop water need with the FAO-56 method, and is calibrated so that it reproduces Dudu's 148.63% today.
- A full measurement and verification (M&V) engine: per-pump baselines, a control feeder, accuracy checks against the ASHRAE Guideline 14 standard used in energy-savings contracts, tests against gaming, a settlement rule and a bank-transfer (DBT) payment file.
- An operator console a DISCOM or state programme could run (timetable, flexibility requests, registers, data ingest, verification, payment runs), with previews of the Jal Sathi (village operator) app and the farmer's feature phone with Hindi audio.
- An open API with a validated data-ingest format, so a DISCOM or a PM-KUSUM remote-monitoring system can plug in.
- 34 automated tests and 30 calibrated feeder draws plus 12 stress scenarios.

**Results [Simulated, on real Dudu data; median of 28 of 30 feeders that pass every rule].** Per 11 kV feeder per year: **1.49 lakh m³** of groundwater kept compared with daytime blocks alone; members gain **₹6,271** each in cash; the DISCOM gains **₹1.94 lakh**; **63 kW** of verified winter-peak relief; the state pays **₹4.48 per m³** kept, within the ₹12,000 per farmer it already pays under MMKMUY. Across 50 simulated seasons the payment rule pays **86%** of the true saving's value, and the metered baseline cuts the "windfall" paid to farmers who changed nothing from **₹5.46 lakh to ₹0.31 lakh** per feeder.

**What real data changed.** May crop water need at Dudu is **9.0 mm/day**, 1.7 times what Round 1 assumed. At Round 1's assumption that half the farms grow a summer crop, no price design works. At 15% (closer to the national summer-crop share), 28 of 30 feeders pass. The statistics also changed the pilot: 2 + 2 feeders would detect a real 20% saving only 30% of the time. So the plan is a **shadow season on 2 + 2 feeders (₹20.8 lakh, nobody paid)**, then a **paid pilot on 6 + 6 feeders (₹60.7 lakh, 96% chance of detecting a 20% saving)**.

---

## 2. The problem, with numbers

### 2.1 Groundwater

| Fact | Value | Tag |
|---|---|---|
| Rajasthan stage of extraction (extraction ÷ safe yield) | 147.11% | Real, CGWB GWRA 2025 (PIB) |
| Over-exploited assessment units in Rajasthan | 213 of 302 | Real, GWRA 2025 |
| Dudu block, total extraction | 8,325.3 ham/yr (irrigation 5,285.1; domestic 2,953.5; industry 86.7) | Real, GWRA 2023 |
| Dudu block, safe annual extractable resource | 5,601.5 ham/yr (recharge 6,223.9 minus natural discharge 622.4) | Real, GWRA 2023 |
| Dudu overdraft | 2,724 ham/yr = 2.7 crore m³ a year more than is replenished | Derived |
| Dudu recharge in depth terms | 34.8 mm a year over 1.79 lakh ha | Derived |

1 hectare-metre (ham) = 10,000 m³.

### 2.2 Power

- Rajasthan's peak demand was **19,165 MW (February 2025)**, and the annual peak falls on winter mornings, driven by farm pumps [Real, CEA resource adequacy plan; CEIC].
- The **RERC Demand Flexibility / Demand-Side Management Regulations 2026** require DISCOMs to hold flexible demand equal to 0.25% (FY27), 1% (FY28), 1.5% (FY29) and 2% (FY30) of the previous year's peak, with a **₹0.20 crore per MW** penalty for shortfall from FY28 [Real].
- Farmers on metered connections receive up to **₹12,000 a year** under the Mukhyamantri Kisan Mitra Urja Yojana (MMKMUY) [Real].

### 2.3 Why daytime power alone makes water worse

Daytime supply moves pumping from 22:00–04:00 into the day. In our model the DISCOM's best daytime block plan (without Neer-Urja) adds **1.07 lakh m³ a year** of pumping on a typical Dudu feeder, because daytime water is easier to apply and farmers top up [Simulated; rebound assumption +8%, half the low end of the 16–39% observed]. It also *raises* the 07:00–10:00 winter load from 167 kW to 364 kW on that feeder, because the cheapest daytime blocks start early [Simulated].

### 2.4 Why existing fixes have not worked

| Approach | What happened | What Neer-Urja does differently |
|---|---|---|
| Pay farmers to save power (Gujarat pilot, 2016) | No effect on water use; low users joined for a windfall because the baseline was an average | Each pump's own metered, weather-adjusted baseline; windfall test built in |
| Paani Bachao Paise Kamao (Punjab) | ~200 farmers on 3 feeders; 6–25% water saved, no yield loss; small scale | Same idea, plus a village allowance, a second payer (DISCOM) and verification that a state auditor can sign |
| Flat volumetric caps | Not enforceable on 20 lakh+ pumps; politically hard | Voluntary, village-level, paid; never cuts supply |
| Solar pumps / feeder solarisation (PM-KUSUM) | Cleaner power, but more pumping (rebound) | Uses the same daytime supply as the lever for water |

---

## 3. The solution in detail

### 3.1 Who does what

| Actor | Role | What they get |
|---|---|---|
| **Farmer (member)** | Follows tomorrow's hours when they can; keeps pumping inside the allowance | Weekly advance + season-end payment by DBT; better daytime supply; can always override |
| **Gram sabha (village)** | Agrees to join as a village; sees the village water budget | Its aquifer stops falling; first claim on drinking water is protected |
| **Jal Sathi** (village operator, one per ~100 pumps) | Enrolment, consent, flow test, appeals, explains the receipt | ₹7,000 a month [Assumption] |
| **DISCOM (e.g. JVVNL)** | Keeps its daytime blocks; sends flexibility requests; pays per verified kWh | Counts toward its RERC DF/DSM obligation; lower purchase cost; never worse off than blocks alone |
| **State water programme** (groundwater department / Atal Bhujal type budget) | Pays per verified m³; signs off the DBT file | Measured water saving at a known price per m³ |
| **Neer-Urja operator** | Runs the software, data, IVR and Jal Sathi network; certifies M&V | Service fee per member pump |

### 3.2 Step 1: allowance (how much water a village can use)

For each village the allowance follows the CGWB water-balance method used in the GWRA reports:

**safe yield = recharge − natural discharge**, then minus drinking-water and other users' needs, then shared across the season's crops by their weather-based water need.

- The allowance starts at 140% of the sustainable level and glides to 100% over five years, so nobody's crop collapses in year one.
- A village joins the schedule-and-cap track only if its allowance covers at least 110% of its standard crop need (κ ≥ 1.10). Villages that are too far over (in Dudu, most are) go to a **crop-shift and recharge track** instead: wheat to mustard or gram (similar revenue at MSP with less water), drip, and recharge structures. Neer-Urja never imposes a cap that would starve a crop.

### 3.3 Step 2: schedule (when to pump)

The planner is an hourly model of one 11 kV feeder: 240 pumps in 12 villages, three seasons (January rabi, March late rabi, May summer).

- **Tier 0** is the DISCOM's own best daytime plan: three groups of villages, each on a 6-hour block between 06:00 and 18:00, placed to minimise its purchase cost within the feeder limit. Non-members stay on these blocks; their rights do not change.
- **Tier 1** is members. The planner moves their pumping out of the 07:00–10:00 winter peak into the 11:00–15:00 spare-solar window, fills tanks and farm ponds at noon for use at dawn, and keeps every member's crop above a service floor and inside the village allowance.
- **Prices.** For each feeder the planner tests 81 price designs (9 flexibility prices × 9 water prices), each a full three-season simulation. A design passes only if no village breaks its allowance, no crop falls below the service floor, the DISCOM keeps at least 20% of its gain, the state pays no more than ₹12,000 per member a year, and someone enrols. Among passing designs it picks the one that keeps the most water; Round 2 lets it give up at most 10% of that water to pay members more, because enrolment (and therefore the saving) depends on income.

### 3.4 Step 3: one call (how the farmer is told)

- Two thirds of these farmers use feature phones, and speech recognition mishears 16–35% of words on field audio [Real, R1 sources]. So the design uses **one outbound voice call and one keypress**, never speech input.
- 19:00 daily: "Tomorrow keep the pump off 7 to 10, run 12 to 3 and fill the tank. You have 600 m³ left this week. Press 1 to accept, 2 if you cannot, 9 to talk to your Jal Sathi."
- Pressing 2 is fine: "Power will not be cut. Only this week's water payment is forfeited."
- Weekly SMS and voice receipt: units used, water equivalent, the usual use for this weather, water saved, advance paid.
- The prototype plays real Hindi audio (Microsoft neural voice for the demo; Bhashini, the Government of India language platform, or a recorded local voice in Dhundhari in a pilot).

### 3.5 Step 4: measure, then pay

**Metering.** A GSM pump logger with a starter (₹6,000 per pump [Assumption]) records kWh and run time daily, or the same data comes from PM-KUSUM remote monitoring where it exists. A one-time **flow test** by the Jal Sathi (bucket-and-stopwatch or clamp-on meter, ₹400) gives the pump factor in m³ per kWh. The app checks the implied pump efficiency (25–65%) and rejects implausible tests.

**Baseline.** In a **shadow season** (one rabi season before anyone is paid) each pump's weekly kWh is fitted against the weekly crop water need from real weather:

> weekly kWh = a + b × weekly crop water need (mm)

Slopes are pooled towards the village average (shrinkage) so that 16 weeks of data are enough. This is IPMVP Option C style M&V, checked against ASHRAE Guideline 14 (monthly CV(RMSE) ≤ 15%, NMBE within ±5%).

**Counterfactual.** In the paid season the model, fed with that season's real weather, predicts what each pump *would have used*. A **control feeder** (matched, no programme) corrects for anything that moved everyone, such as a price change or a wet spell (difference-in-differences).

**Payment rule.**

- Weekly **advance = 80%** of the point estimate of water saved, only for weeks the farmer followed the schedule and the logger has complete data.
- **Season-end true-up** to (point estimate − one standard error), never negative. If advances exceeded that, the difference is recovered.
- Override weeks: no water payment. Missing-data weeks: no payment.

**Gaming checks.**

- *Windfall.* On the control feeder, where nobody changes anything, the lowest users "volunteer". A village-average baseline would pay them for nothing; each pump's own metered baseline does not.
- *Baseline inflation.* A farmer pumps extra in the shadow season to raise their baseline. Each pump's water use per mm of crop need per hectare, adjusted for irrigation method, is compared with the village median; above 1.2× it is flagged and its baseline capped at 1.1×.

### 3.6 How it runs in real life: one pilot feeder, step by step

The prototype is the real "brain" of the system. In the field, the simulated farms, meter readings and phone calls are replaced by real ones. The planner, measurement, payment rules and API stay the same.

| When | What happens | Who | System used |
|---|---|---|---|
| **Set-up (months 0–2)** | DISCOM shares the feeder's daytime block plan and feeder meter data; state confirms the block's CGWB account; software computes each village's allowance | DISCOM, state groundwater department, Neer-Urja operator | API, CGWB data |
| | Gram sabha meeting: the village decides to join and sees its water budget | Village, Jal Sathi | Printed village ledger |
| | Jal Sathi enrols each member: consent, AgriStack ID, Aadhaar-seeded bank account; fits a GSM logger on the pump starter; runs a 10-minute flow test | Jal Sathi | Jal Sathi app (offline) |
| **Trial season (one rabi, nobody paid)** | Loggers send each pump's daily units and run time; the software learns each pump's normal use against that week's weather; accuracy is checked against the go/no-go rules | Operator, independent verifier | `/api/meter-readings`, M&V engine |
| **Every evening (paid season)** | ~6 pm: the planner combines tomorrow's supply blocks, the weather forecast and each village's remaining allowance into tomorrow's hours for each member. 7 pm: an IVR provider calls each member in Hindi; the keypress (1 / 2 / 9) is saved | Software, telecom IVR provider | Planner, IVR (Bhashini voice) |
| **Next day** | The farmer switches the pump on in the given hours (by hand or with the starter's timer). Supply to everyone stays on the DISCOM's blocks; nothing is ever switched off remotely. If the grid needs relief, the DISCOM sends a request and gets an offer with reasons for any refusal | Farmer, DISCOM control room | DISCOM console / API |
| **Every week** | Logger data is compared with the pump's weather-adjusted baseline; 80% of the estimated saving is paid as an advance by DBT; the farmer gets an SMS and voice receipt; key 9 or the Jal Sathi handles complaints | Software, state treasury, Jal Sathi | Settlement engine, PFMS/DBT, SMS |
| **Season end** | Control-feeder correction, true-up to the lower confidence bound, verifier signs the DBT file; DISCOM pays for verified kWh | Verifier, state, DISCOM | M&V report, DBT file |
| **Every year** | Allowance tightens on the glide path (140% → 100% over five years); CGWB's next assessment and village piezometers show whether water levels respond | State, CGWB, village | Allowance module |

**A day for Ramesh, a member farmer in Bhojpura (January).** At 7 pm his keypad phone rings: "Tomorrow keep the pump off 7 to 10, run it 12 to 3 and fill the pond. 600 m³ of your share is left this week." He presses 1. Next day he runs the pump at noon on spare solar power, fills his farm pond and irrigates from the pond at dawn. On Sunday an SMS says he used 13 units against a usual 26 for that weather, saved about 90 m³, and ₹144 has gone to his bank account. If his labourer can only come in the morning, he presses 2: power still comes, he just doesn't get that week's water payment.

**What changes from the demo to a real deployment**

| In the demo | In real life |
|---|---|
| Simulated daily meter readings | GSM pump loggers (₹6,000 each) or the PM-KUSUM remote-monitoring feed where it already exists, sent to `/api/meter-readings` |
| Phone mock-up in the browser | A telecom IVR/SMS provider (outbound calls, keypress capture) with a Bhashini or recorded local voice |
| DBT file downloaded from the browser | Uploaded to the state's PFMS for direct bank transfer after the verifier signs it |
| Runs in a browser | Runs on a server in India (state data centre or MeghRaj-empanelled cloud) operated by the Neer-Urja team; the DISCOM and the state get log-ins to their dashboards |
| One synthetic feeder | Real feeders chosen with the DISCOM, each matched to a control feeder |

---

## 4. What the prototype is and does (Round 2 build)

Live at https://sivabr27.github.io/neer-urja/. It is built as the operator console a DISCOM or state groundwater programme would run every day (React + Vite, static build that hosts anywhere); the same engine runs in the API server. A role switch shows the programme operator, the DISCOM's DF/DSM cell, the state groundwater department and the Jal Sathi; each sees only its pages.

| Page | Who it is for | What you can do |
|---|---|---|
| **Overview** | Operator | The day's numbers (water kept, verified peak relief, members, payments, state cost per m³); tomorrow's timetable with changed rows to acknowledge; feeder load on the same hour columns; a "needs attention" queue; village allowance meters; 30-feeder results |
| **Tomorrow's schedule** | Operator, DISCOM | Railway-style timetable of each village's member pumps by hour, with peak and spare-solar bands; expand a village to its pumps; switch season and day; publish the plan (queues the 7 pm calls, notifies the DISCOM) |
| **Flex requests** | DISCOM DF/DSM cell | Inbox of flexibility requests; each shows the offer and the reason for any refusal (water, tank, crop or wire limit) and the same call as API JSON; raise a new request evaluated live |
| **Feeders** | Operator, state | 30 calibrated Dudu feeders with role (pilot, control, shadow, candidate), pass/fail and results |
| **Villages & allowances** | Operator, state | Each village's allowance built from its CGWB recharge (waterfall), join or crop-shift track, stage of extraction today, with blocks alone and with Neer-Urja |
| **Farmers** | Operator, Jal Sathi | 240-pump register with search and filters; per pump: schedule, weekly baseline vs metered use, payments |
| **Data ingest** | Operator | Upload pump-logger or PM-KUSUM CSV files; row-by-row validation with reasons; connected sources and upload history |
| **Verification** | State, verifier | Per-pump baseline fit, baseline vs metered weeks, accuracy vs ASHRAE G14, gaming tests, power analysis; sliders for compliance and inflators, re-run live |
| **Settlements & DBT** | State | Weekly payment runs (80% advance, true-up at the lower confidence bound) to sign and send; season by farmer; download the DBT payment file |
| **Field apps** | Field | The Jal Sathi's offline Android app (Hindi consent under the DPDP Act, AgriStack ID check, flow test, sync queue) and the farmer's keypad phone that plays the 7 pm Hindi call, takes keys 1/2/9 and shows the weekly SMS receipt |
| **How it works** | Technical reviewers | The loop, architecture, real data and provenance, API, stress tests and limits, kept apart from the console |

**Key features**

- Every number is tagged Real, Derived, Assumption or Simulated on screen.
- Refusal with a reason: a flexibility request that would break a water, tank, crop or wire limit is refused, and the console says which.
- Hindi first: call script, consent and receipts in Hindi, with the English shown alongside.
- Works offline in the field: the Jal Sathi queue stores records locally and syncs when a network is available.
- Open interfaces: REST API (OpenAPI spec), CSV ingest format for loggers and PM-KUSUM remote monitoring, DBT-ready payment file with pseudonymous IDs.
- Reproducible: one command rebuilds every number from the real data; 34 automated tests.

---

## 5. Real data: what we used and what it changed

### 5.1 Pipeline

1. `parse_gwra.py` downloads the CGWB *Dynamic Ground Water Resources of Rajasthan (as on 31 March 2023)* report and parses the block annexure: 288 assessment units, 18 fields each. Dudu was checked by hand against the PDF.
2. `fetch_weather.py` pulls NASA POWER daily weather (October 2022 to June 2025) and hourly sunlight (January and May 2025) for Dudu (26.65° N, 75.24° E, 395 m), computes FAO-56 Penman-Monteith reference evapotranspiration (ET0), and applies a wheat crop-coefficient curve (Kc 0.4 / 1.15 / 0.4, sown 15 November) to get crop water need (ETc).
3. `build_profile.cjs` sets the engine's crop water need from the weather and finds the recharge scale at which the modelled stage of extraction equals Dudu's 148.63% (bisection).

### 5.2 Round 1 assumption vs Round 2 real data

| Input | Round 1 | Round 2 (real) | Effect |
|---|---|---|---|
| January crop water need | 2.4–3.2 mm/day | 3.2 mm/day (2.75–3.65) | Slightly higher |
| March crop water need | 3.8–4.6 mm/day | 3.9 mm/day (3.53–4.31) | Same |
| May crop water need | 4.8–5.6 mm/day | **9.0 mm/day (8.31–9.75)** | 1.7× higher: summer crops are very expensive in water |
| Share of farms with a summer crop | 50% | 15% | At 50%, no design passes with real May heat |
| Stage of extraction target | 147.11% (state) | 148.63% (Dudu) | Calibrated |
| Recharge | 36.7 mm (weighted) | 34.1 mm modelled vs 34.8 mm CGWB | Within 2% |
| Spare solar hours | Assumed 10:00–15:00 | Real sunlight peaks 11:00–13:00 in both January and May | Confirms the window |

**Why 15% summer cropping.** India sows about 60 lakh ha of zaid (summer) crops against roughly 650 lakh ha of rabi, under 10%. We use 15% to allow for fodder in Jaipur's dairy belt and test 10%, 25% and 50%.

### 5.3 Headline: Round 1 vs Round 2 (median feeder)

| | Round 1 | Round 2 |
|---|---|---|
| Feeders that pass every rule | 26 of 30 | 28 of 30 |
| Water kept vs daytime blocks | ~1.40 lakh m³ | 1.49 lakh m³ |
| Member cash gain | ~₹3,600 | ₹6,271 |
| DISCOM net gain | ~₹2.40 lakh | ₹1.94 lakh |
| Verified peak relief | ~45 kW | 63 kW |

---

## 6. Results

### 6.1 Robustness: 30 synthetic Dudu feeders, each calibrated and re-planned [Simulated]

| Per feeder per year | P10 | Median | P90 |
|---|---|---|---|
| Villages joined (of 12) | 2 | 4 | 5 |
| Members (of 240 pumps) | 28 | 63 | 90 |
| Water kept vs daytime blocks (m³) | 86,560 | 1,48,607 | 2,15,861 |
| Water kept vs today (m³) | −18,030 | 48,147 | 1,05,057 |
| m³ kept per member hectare | 1,154 | 1,524 | 1,805 |
| Member cash gain | ₹3,165 | ₹6,271 | ₹10,343 |
| DISCOM net gain | ₹47,075 | ₹1,94,118 | ₹5,14,850 |
| Verified peak relief (kW) | 0 | 63 | 105 |
| State cost per m³ kept | ₹3.64 | ₹4.48 | ₹5.46 |
| CO₂ avoided vs today (t) | 133 | 151 | 165 |

Water kept vs *today* can be negative at P10: daytime power itself adds pumping, and Neer-Urja claws back most but not all of it where few villages qualify. On every passing feeder Neer-Urja keeps more water than daytime blocks alone.

### 6.2 The illustrative feeder (the draw closest to the median)

- 240 pumps, 12 villages, 358 ha irrigated; 4 villages join (60 members, 80 ha); 8 go to the crop-shift track.
- Chosen prices: flexibility ₹0/kWh, water ₹2/m³. (On 20 of the 28 passing feeders the flexibility price is above zero.)
- Water kept: 1,51,849 m³ a year vs daytime blocks; 45,154 m³ vs today.
- 07:00–10:00 January load: 167 kW today, 364 kW with daytime blocks, 305 kW with Neer-Urja; 52 kW firm relief in a called event.

| Member village | Stage of extraction today | With daytime blocks | With Neer-Urja |
|---|---|---|---|
| Bhojpura (alluvial) | 142% | 145% | **129%** |
| Ratanpura (alluvial) | 125% | 128% | **114%** |
| Sanwarda (alluvial) | 123% | 126% | **122%** |
| Sirsi Khurd (hard rock) | 151% | 154% | **137%** |

### 6.3 Measurement and verification [Simulated meter logs on real weather; 50 seasons]

| Check (control feeder, nobody treated) | Median | Benchmark |
|---|---|---|
| Season error per pump, CV(RMSE) | 8.5% | ≤ 15% monthly (ASHRAE G14) |
| Season bias per pump, NMBE | −2.9% | ±5% |
| Weekly error per pump, CV(RMSE) | 19.6% | noisy, hence season-end settlement |
| Counterfactual bias on members, model only | 3.8% | |
| ...after control-feeder correction | 1.0% | |

| Settlement | Value |
|---|---|
| Share of true saving's value paid (50 seasons) | 86% (P10–P90 64%–123%) |
| Illustrative season: members / water paid | 60 members / ₹2,26,774 for 1,13,387 m³ verified (true 1,14,350 m³) |
| Pump-weeks overridden / with missing data | 91 / 25 (no water payment) |
| Windfall to non-savers: village-average baseline vs Neer-Urja | ₹5,45,921 vs ₹30,558 |
| Baseline inflators caught / honest farmers falsely flagged | 48% / 1.4% |
| Inflators paid vs true saving | 1.06× (honest farmers 0.83×) |

**Residual risk, stated.** Peer screening catches about half of inflators; moderate inflation can still earn a little. The pilot freezes the payment formula before the shadow season, uses a 1.1× cap and audits flagged pumps.

### 6.4 How big must the pilot be? (power analysis)

Probability of detecting a true saving, feeder as the unit of analysis, two-sided 5% test:

| Feeders (treated + control) | 10% saving | 15% | 20% | 25% |
|---|---|---|---|---|
| 2 + 2 | 11% | 19% | 30% | 40% |
| 4 + 4 | 31% | 59% | 81% | 94% |
| 6 + 6 | 47% | 82% | **96%** | 100% |

With no true effect the test says "it worked" about 5% of the time (checked in tests).

### 6.5 Stress tests on the illustrative feeder (each re-planned)

| Scenario | Result | Members | Water kept vs blocks | Member gain | DISCOM net |
|---|---|---|---|---|---|
| Base case | passes (₹0 + ₹2) | 60 | 1,51,849 m³ | ₹4,448 | ₹2,68,584 |
| Summer cropping 10% | passes | 64 | 1,54,841 m³ | ₹5,692 | ₹2,86,857 |
| Summer cropping 25% | passes | 19 | 36,073 m³ | ₹8,803 | ₹1,33,645 |
| Summer cropping 50% (R1 assumption) | no design | 14 | 35,875 m³ | ₹5,284 | ₹2,40,430 |
| Heatwave +4 °C | no design | 12 | 33,489 m³ | ₹4,379 | ₹2,42,124 |
| Recharge 25% lower (drought) | no design | 0 | 0 | 0 | 0 |
| Only 15% have a tank or pond | passes | 50 | 1,34,012 m³ | ₹5,016 | ₹2,90,235 |
| 20% of member-weeks overridden | passes | 60 | 1,43,679 m³ | ₹5,427 | ₹2,56,655 |
| Individual sign-up, not village | no design | 8 | 29,109 m³ | ₹5,457 | ₹7,875 |
| No state water contract (DISCOM only) | passes | 56 | 1,45,303 m³ | ₹1,953 | ₹77,847 |
| FY2026-27 (no flexibility penalty yet) | passes | 60 | 1,51,849 m³ | ₹4,448 | ₹1,65,407 |
| Glide path year 3 (120% of sustainable) | no design | 12 | 37,030 m³ | ₹4,545 | ₹2,44,468 |

Where no design passes, the binding rule is the state budget per member: too few villages can carry a cap to spread fixed costs. The programme then runs the crop-shift, drip and recharge track and does not impose a cap.

---

## 7. Architecture and technology

![Architecture](architecture.svg)

**Layers.** (1) Data in: CGWB block account, weather, pump logger or PM-KUSUM remote monitoring, DISCOM feeder data, farmer registry (AgriStack), Jal Sathi field records. (2) Neer-Urja core: allowance → planner → flexibility envelope → measure and verify → settlement, plus API, audit log, consent registry. (3) Channels: DISCOM console and API, Jal Sathi app, farmer IVR and SMS, state dashboard and DBT file. (4) Payers: DISCOM per kWh, state per m³, farmer receives by DBT.

**Technologies used (prototype)**

| Part | Technology | Why |
|---|---|---|
| Engine, M&V, settlement | Plain JavaScript (runs in browser and Node.js), no libraries | One code base for app and server; auditable; zero licence cost |
| Operator console | React 18 + Vite 5, hand-built SVG charts | Static build hosts anywhere (GitHub Pages today, a state data centre later); familiar to most Indian dev teams |
| Web app | HTML, CSS, dependency-free SVG charts | Loads on low-end Android and slow networks; no build step |
| API | Node.js built-in `http`, OpenAPI 3 spec | Any DISCOM or state system can integrate |
| Data pipeline | Python 3.11, PyMuPDF (PDF parsing), requests | Re-fetch and re-parse public data |
| Voice | edge-tts (hi-IN-SwaraNeural) for demo; Bhashini in pilot | Hindi audio for feature phones |
| Hosting | GitHub Pages (static) | Free, public, always on |
| Tests | Node `assert`, 34 tests | Guarantees, not snapshots |

**Third-party APIs and data services**: NASA POWER API (weather), CGWB report (PDF download), Microsoft Edge text-to-speech (demo audio only, generated offline). No API is called at run time; the live demo has no external dependency. Production integrations: Bhashini (TTS), an IVR/SMS provider (e.g. Exotel or a state SMS gateway), PFMS/DBT, AgriStack, PM-KUSUM RMS, DISCOM SCADA/MDM.

**Safety and governance**

- The pump starter keeps local control; if the cloud fails, pumps fall back to the published blocks.
- No AI model issues a pump command. The planner is deterministic; every decision is logged with its binding constraint.
- Personal data: only pseudonymous pump references leave the state system; consent under the DPDP Act 2023 is recorded with a hash; purpose limited to the water account, schedule and payments; withdrawable any time.

---

## 8. Making it work in India

| Constraint | Design response |
|---|---|
| Feature phones, low literacy, many dialects | One outbound call, one keypress; Hindi/Dhundhari voice; Jal Sathi for everything else |
| Patchy 2G in fields | Offline-first app with sync queue; logger stores data and sends when it can |
| No pump-level water meters | kWh × flow-tested pump factor; efficiency check; ±7% per pump error assumed and tested |
| Farmers distrust caps | Voluntary, village-level, paid, always overridable; supply never cut |
| Weak enforcement capacity | Verification by data, not inspection; control feeder; gaming screens |
| Fiscal limits | State spend per member below the ₹12,000 MMKMUY ceiling; DISCOM pays only for verified kWh |
| DISCOM incentives | RERC DF/DSM obligations and penalties from FY28; never worse off than its own blocks |
| Village politics, elite capture | Gram sabha decides to join; drinking water first; village budget visible to all |
| Existing schemes | Builds on PM-KUSUM (feeder solarisation, remote monitoring), Atal Bhujal (water budgets), Khet Talai (farm ponds), AgriStack, DBT |

### 8.1 Why has this not been done before?

The idea of paying farmers to pump less is not new. What is new is that, for the first time, all the pieces needed to run it at scale exist together.

| What was missing | What changed |
|---|---|
| **No way to measure each pump.** Most farm connections were unmetered or flat-rate; nobody knew how much any one pump drew. | Cheap GSM loggers and smart starters; feeder and transformer metering under RDSS (launched 2021); PM-KUSUM pumps come with remote monitoring. |
| **No lever.** Farm power came at night on a rotation, so there was no schedule to shape. | Daytime solar feeders (PM-KUSUM component C, launched 2019; Rajasthan's 2027 daytime-supply target) make *when* farmers pump a choice. |
| **No buyer for flexibility.** DISCOMs had no obligation to use demand flexibility. | RERC DF/DSM Regulations 2026: targets from FY27 and a ₹0.20 crore/MW penalty from FY28. |
| **Split ownership.** Water sits with the groundwater and agriculture departments, power with the DISCOM. Neither could pay for the other's benefit. | Neer-Urja's two-payer design: each pays only for its own verified outcome. |
| **No way to pay or talk to farmers at scale.** | DBT/PFMS (PM-KISAN since 2019), AgriStack farmer IDs (rolling out from 2024), Bhashini Indian-language voice (since 2022). |
| **Pilots failed on measurement, not on the idea.** Gujarat's pay-to-save pilot (2016) paid low users a windfall because the baseline was a village average; Punjab's PBPK (2018) saved 6–25% but stayed small. | Per-pump, weather-adjusted baselines with a control feeder and gaming tests, which this prototype demonstrates. |
| **Politics.** Caps on water or power for farmers are hard to impose. | Voluntary, village-level, paid, and supply is never cut. |

### 8.2 Problems we expect in implementation, and how we handle them

| Likely problem | Why it happens | How Neer-Urja handles it |
|---|---|---|
| DISCOM slow to share data | Data is sensitive; no internal owner | Start with feeder meter data and the block schedule only; data-sharing MoU under the DF/DSM programme; the DISCOM keeps control and pays only for verified kWh |
| Logger tampering or bypass (direct hooking) | Incentive to show low use | Tamper switch on the starter; members' logger total reconciled every week with the feeder and transformer meters; unexplained gaps put the village's payment on hold |
| Weak mobile signal | Fields are far from towers | Loggers store and forward; weeks with missing data are unpaid, not penalised; Jal Sathi app works offline |
| Farmers cannot always follow the hours | Labour, canal turns, crop emergencies | Override is always allowed and costs only that week's water payment; results hold at 80% compliance |
| Payments fail or arrive late | Bank seeding errors, PFMS delays | Weekly advances; Jal Sathi fixes seeding at enrolment; complaints by pressing 9; payment status in the receipt |
| Neighbours pump the water members save | Groundwater is shared | The allowance is set for the whole village, including non-members; a village joins only if enough of its pumps are members; village piezometers track the water level |
| Large farmers capture the allowance | Unequal land and power | Allowance per hectare by crop; drinking water first; the village ledger is read out at the gram sabha |
| Baseline gaming in the trial season | Farmers learn that a higher baseline pays more | Payment formula frozen before the trial season; peer screen flags and caps inflated baselines; audits of flagged pumps |
| No legal power to cap groundwater | Under Indian law, groundwater rights go with land ownership (Indian Easements Act, 1882) | Neer-Urja is a voluntary paid contract, not a regulation |
| Jal Sathis drop out | Low pay, travel | ₹7,000 a month; recruited from local self-help groups, close to home; one per ~100 pumps; trained backups on each feeder |
| State budget stops | Political cycles | Multi-year outcome contract; a DISCOM-only Plan B still passes on the illustrative feeder |
| Crop loss fears | Farmers fear the schedule will hurt yields | Service floor in the planner; summer and heat scenarios trigger the crop-shift track instead of a cap |
| Disputes over measurement | Farmers distrust "the computer" | Plain receipts every week; appeals through the Jal Sathi; an independent verifier signs the payment file |

---

## 9. Business model

**Who pays.** Two payers, each for what it values, both on verified outcomes:

- **State water programme** pays the farmer per verified m³ saved (₹2/m³ on the illustrative feeder; ₹3.6–5.5 per m³ kept including programme costs). Funding: groundwater programme (Atal Bhujal type) budget, or a slice of the existing MMKMUY ₹12,000.
- **DISCOM** pays per verified kWh moved out of the peak or into spare solar, from avoided purchase cost and avoided DF/DSM penalty. It is never asked to pay more than it gains against its own daytime blocks.

**How Neer-Urja earns.** A service fee for software, logger operations, IVR, Jal Sathi network and M&V certification: **₹150 per member pump a year** for the platform plus a **10% management margin** on programme operations. On a typical feeder the full programme cost is **₹3.0 lakh a year** (₹74k annualised loggers, ₹1.99 lakh operations, ₹27k margin), paid by the state within the per-member ceiling.

**Unit economics per feeder per year (illustrative feeder)**

| Line | ₹ |
|---|---|
| Water payments to members | 3,19,377 |
| Programme cost (loggers annualised over 7 years at 10%, IVR, Jal Sathi, flow tests, platform, verification, margin) | 3,00,672 |
| State cost total (incl. top-ups) | 6,40,938 (₹10,682 per member; ceiling ₹12,000) |
| DISCOM net gain vs its own blocks | 2,68,584 |
| State cost per m³ kept | ₹4.22 |

**Benchmark for the DISCOM.** 63 kW of firm winter-peak relief would cost ₹1.1–1.7 lakh a year from a 2-hour battery at 2025 tender prices (₹1.48–2.3 lakh per MW per month) [Derived]. Neer-Urja delivers it while the DISCOM still gains ₹1.94 lakh (median).

**Plan B.** If no state water contract is signed, a DISCOM-only version still passes (₹1,953 per member, ₹77,847 DISCOM net per feeder), but keeps less water.

---

## 10. Costs

### 10.1 Cost to build the prototype

**₹0 in cash.** Public data (CGWB, NASA POWER), free tools (Node.js, Python, GitHub Pages, edge-tts). The only input is team time.

### 10.2 Cost to pilot

| | Shadow season (2 + 2 feeders, 6 months, nobody paid) | Paid pilot (6 + 6 feeders, 6 months) |
|---|---|---|
| Loggers + starters (members and control pumps) | 246 × ₹6,000 = ₹14.76 lakh | 738 × ₹6,000 = ₹44.28 lakh |
| Flow tests | ₹0.98 lakh | ₹2.95 lakh |
| Jal Sathis | ₹0.84 lakh | ₹1.68 lakh |
| IVR / SMS | ₹0.34 lakh | ₹0.61 lakh |
| Field operations | ₹2.40 lakh | ₹7.20 lakh |
| Independent evaluation | ₹1.50 lakh | ₹4.00 lakh |
| **Total** | **₹20.8 lakh** | **₹60.7 lakh** (+ water payments) |

Loggers bought for the shadow season are reused in the paid pilot. Budget fallback: 4 + 4 feeders (81% power at a 20% saving).

### 10.3 Cost to scale

| 1,000 feeders (about 63,000 members) | Value |
|---|---|
| Water kept vs daytime blocks | 14.9 crore m³ a year (14,860 ham) |
| Verified winter-peak relief | 63 MW |
| Up-front loggers | ₹37.8 crore |
| State cost a year (payments + programme) | ₹71.6 crore |
| Neer-Urja service revenue (platform fee + margin) | about ₹3.6 crore a year |

For scale: Rajasthan's 205 over-exploited units in the GWRA 2023 annexure pump 11.66 lakh ham a year for irrigation. 1,000 feeders save about 1.3% of that, so Neer-Urja is one lever in a portfolio with crop shift, drip and recharge, not a silver bullet.

---

## 11. Success metric and evaluation plan

**Key success metric:** groundwater kept in the ground per feeder per year, compared with the DISCOM's daytime blocks alone, verified by the control-feeder M&V (m³/feeder/year).

- Target from the model: **1.49 lakh m³** per feeder (P10–P90 0.87–2.16 lakh), which lowers the stage of extraction of member villages by 4–17 points against daytime blocks alone (e.g. Bhojpura 145% → 129%).
- Secondary metrics: verified peak relief (kW), member income (₹), share of true saving paid (80–100%), share of weeks on schedule (≥ 80%), crop water met (no fall vs blocks).

**Stop / go rules for the pilot**

| After the shadow season | Go if | Otherwise |
|---|---|---|
| Baseline accuracy on real logs | Season CV(RMSE) ≤ 15%, NMBE within ±5% | Fix the model or add covariates before paying anyone |
| Logger data completeness | ≥ 90% of pump-weeks | Fix hardware / connectivity |
| Village sign-up | ≥ 3 villages per feeder with κ ≥ 1.10 | Move the feeder to the crop-shift track |
| After the paid pilot | Detectable saving ≥ 15% vs control; no fall in crop water met | Redesign prices or stop |

---

## 12. Adversarial review: the strongest objections and our answers

| Objection | Answer | What changed because of it |
|---|---|---|
| "This is a simulation. Nothing is proven." | Correct, and stated. The prototype proves the *method* (allowance, schedule, M&V, settlement) runs on real data and is internally consistent. Behaviour and real baseline accuracy are what the shadow season tests, before any money moves. | Added the shadow season and go/no-go rules |
| "Paying for saved water failed in Gujarat." | It failed on the baseline (average-based, windfall). Our baseline is per pump, weather-adjusted, control-corrected; the windfall test shows ₹5.46 lakh vs ₹0.31 lakh. | Built the windfall and inflation tests |
| "Farmers will inflate their baseline." | Peer screening catches ~48% with 1.4% false flags; inflators are paid 1.06× their true saving. Residual risk is disclosed; the formula is frozen before the shadow season. | Added method-adjusted intensity screen and cap |
| "kWh is not water." | Each pump gets a flow test; efficiency is sanity-checked; errors of ±7% per pump are simulated in every result. | Flow-test calculator and plausibility check in the app |
| "2 feeders is a pilot that cannot fail or succeed." | Agreed: 30% power. We recommend 6 + 6 for the paid pilot. | Power analysis drove the pilot design |
| "Most Dudu villages are too far over-exploited." | True: 8 of 12 villages on the illustrative feeder go to the crop-shift track. Neer-Urja is honest about where scheduling works. | Two-track design shown on screen |
| "Summer crops break it." | Yes, at 50% summer cropping with real May heat. That is a finding, not a bug: it argues for crop-shift policy alongside. | Real ET data replaced R1's May assumption |
| "Why would a DISCOM pay?" | RERC DF/DSM penalty from FY28; Neer-Urja only charges for verified kWh and leaves it better off than its own blocks. In FY27 (no penalty) it still gains ₹1.65 lakh. | FY27 scenario added |
| "Is there something simpler?" | Daytime blocks alone are simpler and are the baseline. They raise both pumping (+1.07 lakh m³) and the morning peak. A flat cap is simpler but unenforceable. | Tier 0 is built into every comparison |
| "Data privacy." | Pseudonymous IDs, consent hash, purpose limitation, mapping stays in the state DBT system. | DPDP consent flow in the app |

---

## 13. Broader impact

- **Water.** At 1,000 feeders, 14.9 crore m³ a year stays in over-exploited aquifers, protecting drinking-water wells that share the same aquifer.
- **Grid and climate.** 63 MW of verified flexible demand toward RERC targets; more solar used at noon; 151 t CO₂ a year avoided per feeder vs today (median).
- **Farmers.** ₹3,000–10,000 a year in new cash for members, paid by DBT; no supply cut; daytime irrigation is safer than night pumping (snakebite, cold, accidents).
- **Jobs.** One trained Jal Sathi per ~100 pumps, ideally women from self-help groups.
- **Replicability.** Any state moving farm feeders to daytime solar can use it: Maharashtra (Mukhyamantri Saur Krishi Vahini), Gujarat (Kisan Suryoday), Punjab, Haryana, Madhya Pradesh, Karnataka. The engine needs only the GWRA block row, weather and feeder data, all of which exist.
- **SDGs.** 6 (water), 7 (clean energy), 2 (food), 13 (climate).

### 13.1 If it is done: who benefits, and how much

| Who | Benefit | Size (median feeder unless stated) |
|---|---|---|
| **Member farmer** | New cash income by DBT, no supply cut, daytime irrigation instead of night pumping, protection of the well they depend on | ₹6,271 a year (₹3,165–10,343) |
| **Village** | Aquifer decline slows; drinking-water wells protected; a visible water budget; local jobs (Jal Sathi) | Stage of extraction 4–17 points lower than with daytime blocks alone (e.g. Bhojpura 145% → 129%) |
| **DISCOM** | Verified flexibility toward RERC targets, lower purchase cost, avoided penalty; no cost unless verified | ₹1.94 lakh a year net, 63 kW verified peak relief |
| **State government** | Measured water saving at a known price; uses existing schemes (MMKMUY, Atal Bhujal, PM-KUSUM, DBT) | ₹4.48 per m³ kept, under ₹12,000 per member |
| **Environment** | Water left in over-exploited aquifers; more noon solar used; less fossil power at the morning peak | 1.49 lakh m³ and 151 t CO₂ a year per feeder |
| **At 1,000 feeders** | One district-scale programme | 14.9 crore m³ of water a year, 63 MW of flexible demand, 63,000 farmers paid |

---

## 14. Next steps

| When | Step |
|---|---|
| Month 0–1 | Share the prototype with JVVNL's DF/DSM cell and the Rajasthan Ground Water Department; agree data access for 4 feeders in Dudu |
| Month 1–2 | Pick 2 + 2 matched feeders; gram sabha meetings; recruit and train Jal Sathis; install loggers; flow tests |
| Month 2–8 | Shadow season (rabi): collect logs, fit baselines, test accuracy against the go/no-go rules; no payments |
| Month 8–9 | Freeze the payment formula; sign water contract (state) and flexibility contract (DISCOM) |
| Month 9–15 | Paid pilot on 6 + 6 feeders with independent evaluation |
| Year 2+ | Scale to a district; integrate Bhashini, PM-KUSUM RMS, AgriStack and PFMS; publish results |

---

## 15. Sources and files

**Data and policy sources**

- CGWB, *Dynamic Ground Water Resources of Rajasthan (as on 31 March 2023)*, block annexure: https://cgwb.gov.in/cgwbpnm/publication-detail/1293
- CGWB GWRA 2025 state figures (147.11%, 213 of 302) via PIB release
- NASA POWER daily and hourly data: https://power.larc.nasa.gov/
- FAO Irrigation and Drainage Paper 56 (Allen et al. 1998), Penman-Monteith ET0 and crop coefficients
- RERC DF/DSM Regulations 2026 (targets and ₹0.20 crore/MW): Energetica India report
- CEA resource adequacy plan for Rajasthan; Rajasthan peak 19,165 MW (Feb 2025)
- MMKMUY ₹1,000 a month (₹12,000 a year) per metered farmer
- MSP 2026-27: wheat ₹2,585, mustard ₹6,200, gram ₹5,875 per quintal
- Kleinman Center (2025): solar-pump adopters raised withdrawals 16–39%
- Fishman et al. (2016), Gujarat pay-to-save pilot; TERI and World Bank on Punjab PBPK
- ASHRAE Guideline 14 and IPMVP for measurement and verification
- Battery tariffs 2025: Mercom, JMK Research/IEEFA

Full assumption register: `docs/ASSUMPTIONS.md` (Round 2) and `docs/ASSUMPTIONS_R1.md` (Round 1, with links). Data provenance: `docs/DATA.md`.

**Glossary.** DISCOM: electricity distribution company. Feeder: an 11 kV line supplying a group of villages. Stage of extraction: groundwater pumped ÷ safe yield. ham: hectare-metre (10,000 m³). ET0/ETc: reference / crop evapotranspiration (crop water need). M&V: measurement and verification. DBT: direct benefit transfer to a bank account. Jal Sathi: village water operator. DF/DSM: demand flexibility / demand-side management. κ: allowance ÷ standard crop need.
