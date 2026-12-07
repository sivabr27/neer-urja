# Neer-Urja: solution document (Round 2)

**Grid flexibility from farm pumps that can say no for a water reason**
Schneider Electric Yuva Yodha 2026 · Challenge 01: Sustainable Agriculture (energy, water and productivity)
Team Bhoojal, BITSoM: Prathamesh Satam, Sivasankaran BR
Prototype stage: working software (simulated on real public data; not yet tested with users) · Live demo: https://sivabr27.github.io/neer-urja/ · Code: https://github.com/sivabr27/neer-urja

**How to read this document.** Every number carries its origin. **[Real]** = published data. **[Derived]** = computed from published data with a standard method. **[Assumption]** = our stated estimate, stress-tested. **[Simulated]** = output of the prototype on synthetic farms built around the real data. Section 16 lists the sources.

**Scope labels.** Money and water figures say which feeder and which period they cover:
- **Median feeder** = the median of the 28 of 30 calibrated Dudu feeders that pass every rule.
- **Showcase feeder** = the one feeder the console shows, the draw closest to that median.
- **Full year** = rabi + late rabi + summer, 28 weeks, from the planner.
- **One rabi season** = the 15-week paid season settled by the measurement engine.

Unless stated otherwise, figures are for the median feeder over a full year.

**Two comparisons.** Every water figure is given against two references:
- **"vs daytime blocks"** is against the DISCOM's own daytime supply plan without Neer-Urja. That is the future Rajasthan is moving to, and it is our model of it.
- **"vs today"** is against today's night rotation.

They differ because daytime power itself adds pumping (section 2.3).

**Where to find what.**
- Slide-ready summary: 1
- The honest headline and its limits: 6.1
- Year-by-year path: 7
- Payers and money: 10
- Costs: 11
- Objections and answers: 13
- What we fixed after our own red-team review: 14

---

## 1. Summary in one page

**Problem.** Rajasthan is moving farm pumps from night to daytime supply; it targets daytime power for farm feeders by 2027 [Real]. Daytime power is better for farmers, and it lets the grid use noon solar. But it comes with no water rule. Where cheap daytime power is reliable, farmers may pump more. A Kleinman Center commentary reports 16–39% higher withdrawals among Rajasthan solar-pump users, while an IWMI/CGIAR study found no significant rise elsewhere, so the size of this "rebound" is uncertain [Real, mixed evidence]. The water is already overdrawn:
- Rajasthan pumps 147% of its safe groundwater yield, and 213 of its 302 assessment units are over-exploited [Real, CGWB GWRA 2025].
- Dudu block (Jaipur), our test case, pumps 8,325 hectare-metres a year against a safe limit of 5,602. Its stage of extraction is 148.63% [Real, CGWB GWRA 2023].

**What Neer-Urja is.** It is software plus a village field network that turns farm pumps into **grid flexibility with a water account attached**. A DISCOM asks for load to move, and Neer-Urja offers only what each village's groundwater allowance, the farmers' tanks, the crops and the wires allow. It refuses the rest, with the reason. Farmers are paid only for verified results. It runs in four steps:

1. **Allowance.** Each village gets a groundwater allowance from its own recharge, using the CGWB water-balance method.
2. **Schedule.** The DISCOM keeps its daytime blocks. A planner moves *member* pumps out of the winter-morning peak into spare-solar hours, inside the allowance, with every crop above a service floor.
3. **One call.** At 7 pm each member gets a Hindi voice call with tomorrow's hours. Press 1 to accept. Overriding is always allowed, and supply is never cut.
4. **Measure, then pay.** A pump logger and a one-time flow test measure electricity and water. A weather-adjusted baseline for each pump, corrected with a control feeder, estimates the saving.
   - The **state** pays the farmer per verified m³ saved.
   - The **DISCOM** pays at least 30% of its own verified gain into the programme.

**Headline results [Simulated on real Dudu data; median feeder, full year].**

| Per 11 kV feeder per year | vs daytime blocks | vs today |
|---|---|---|
| Groundwater kept | **1.49 lakh m³** (P10–P90 0.87–2.15) | **0.48 lakh m³** (−0.18 to 1.04) |
| Member cash gain | ₹7,495 (₹4,123–9,985) | same |
| DISCOM net gain, after paying its 30% share | ₹1.85 lakh | same |
| State cost per m³ kept | ₹4.44 | ₹14.86 |
| Winter-morning (07–10) load | 63 kW lower | **higher than today**: 167 → 303 kW on the showcase feeder (blocks alone: 364 kW) |

**What we say plainly.**
- Most of the "vs blocks" saving is insurance against the daytime rebound.
  - With no rebound, Neer-Urja keeps 1.20 lakh m³ vs blocks and 1.23 lakh m³ vs today.
  - At a 39% rebound it keeps 1.96 lakh m³ vs blocks, but water use is still above today.
  - The pilot measures the real rebound on control feeders.
- Neer-Urja does not lower the morning peak below today. It takes back part of the rise that daytime blocks cause. A DISCOM that plans its own blocks after 10:00 removes the morning peak itself, but the feeder then overloads at noon and crop water met falls from 95.8% to 94.1% (section 6.5).
- Scheduling works only where a village's allowance can carry a cap: 4 of 12 villages on the showcase feeder in year 1, and 1 village by year 2. From year 3, villages move to crop shift, drip and recharge. They are paid per verified m³ through the same metering and payment system (section 7).

**What Round 2 adds over Round 1.**
- The engine runs on Dudu's real CGWB water account and NASA POWER weather (FAO-56 crop water need), calibrated to reproduce the 148.63% stage.
- A measurement and verification (M&V) engine:
  - per-pump baselines and a control feeder
  - accuracy checks against ASHRAE Guideline 14
  - gaming tests, including a hostile test where the baseline breaks
  - settlement and a DBT payment file.
- An operator console a DISCOM or state programme could run. It opens on a Start here screen showing the four people who use it, and a guide walks each person through their screens in order.
- A reference API that runs locally, and 34 automated tests run on every push.

**What real data changed.**
- May crop water need at Dudu is **9.0 mm/day**, 1.7 times the Round 1 assumption. Summer cropping therefore decides whether the design works: it works at 15% of farms and fails at 50%.
- The statistics changed the pilot: 2 + 2 feeders detect a real 20% saving only 30% of the time. The plan is therefore:
  - a **shadow season on 2 + 2 feeders** (₹21.0 lakh, nobody paid), which also measures the rebound and the farmers' real over-irrigation;
  - then a **paid pilot on 6 + 6 feeders** (₹61.1 lakh, 96% chance of detecting a 20% saving).

---

## 2. The problem, with numbers

### 2.1 Groundwater

| Fact | Value | Tag |
|---|---|---|
| Rajasthan stage of extraction (extraction ÷ safe yield) | 147.11% | Real, CGWB GWRA 2025 (PIB) |
| Over-exploited assessment units in Rajasthan | 213 of 302 | Real, GWRA 2025 |
| Dudu block, total extraction | 8,325.3 ham/yr (irrigation 5,285.1; domestic 2,953.5; industry 86.7) | Real, GWRA 2023 |
| Dudu block, safe annual extractable resource | 5,601.5 ham/yr (recharge 6,223.9 minus natural discharge 622.4) | Real, GWRA 2023 |
| Dudu overdraft | 2,724 ham/yr = 2.72 crore m³ a year more than is replenished | Derived |
| Dudu recharge in depth terms | 34.8 mm a year over 1.79 lakh ha | Derived |

1 hectare-metre (ham) = 10,000 m³.

**Dudu's domestic draft is unusually high:** 2,954 ham, or 35% of extraction, against a state median of about 12%. We checked the parsed row against the CGWB annexure by hand, and the number is as published. We have not verified why. Possible causes include drinking-water schemes drawing on Dudu's aquifer, or how the assessment attributes them. We do not rely on this split: Neer-Urja's allowance protects the published domestic draft first.

### 2.2 Power

- **Peak demand.** Rajasthan's peak demand was **19,165 MW in February 2025**. The annual peak falls on winter mornings, driven by farm pumps [Real, CEA; CEIC].
- **RERC Demand Flexibility and Demand-Side Management (DF/DSM) Regulations, 2026.** Notified 17 April 2026 [Real, gazette text]. DISCOMs must hold flexible demand equal to a share of the previous year's peak:

  | Year | Share of previous year's peak |
  |---|---|
  | FY2026-27 | 0.25% (preparatory) |
  | FY2027-28 | 1% |
  | FY2028-29 | 1.5% |
  | FY2029-30 | 2% |

  - Each DISCOM must set up a DF/DSM cell.
  - Trade press reports a **₹0.20 crore per MW** charge for shortfall. We use that figure and flag that it should be confirmed against the regulation clause.
- **MMKMUY.** Farmers on metered connections receive up to **₹12,000 a year** under the Mukhyamantri Kisan Mitra Urja Yojana. It is a power-bill subsidy farmers already get. We use it only as a *benchmark* of what the state already spends per farmer, not as a budget Neer-Urja sits inside (section 10).

### 2.3 Why daytime power alone can make water worse

Daytime supply moves pumping from 22:00–04:00 into the day.
- **Extra pumping.** In our model, the DISCOM's cheapest daytime block plan (without Neer-Urja) adds **1.07 lakh m³ a year** of pumping on the showcase feeder, at an assumed 8% rebound [Simulated; Assumption]. The evidence on rebound is mixed (16–39% in one Rajasthan report, no significant rise in an IWMI study), so we report the results at 0%, 8%, 16% and 39% (section 6.5).
- **Higher morning peak.** The same plan *raises* the 07:00–10:00 winter load from 167 kW to 364 kW on that feeder, because the cheapest blocks start early [Simulated].

### 2.4 Why existing fixes have not worked

| Approach | What happened | What Neer-Urja does differently |
|---|---|---|
| Pay farmers to save power (Gujarat pilot, 2016) | No effect on water use; low users joined for a windfall because the baseline was an average | Each pump's own metered, weather-adjusted baseline; windfall and inflation tests built in |
| Paani Bachao Paise Kamao (Punjab) | About 200 farmers on 3 feeders; 6–25% water saved, no yield loss; stayed small | Same idea, plus a village allowance, a DISCOM payer and verification a state auditor can sign |
| Flat volumetric caps | Not enforceable on 20 lakh+ pumps; politically hard | Voluntary, village-level, paid; never cuts supply |
| Solar pumps and feeder solarisation (PM-KUSUM) | Cleaner power, possibly more pumping | Uses the same daytime supply as the lever for water |

---

## 3. The solution in detail

### 3.1 Who does what

| Actor | Role | What they get |
|---|---|---|
| **Farmer (member)** | Follows tomorrow's hours when they can; pumps inside the village allowance | Weekly advance plus season-end payment by DBT; better daytime supply; can always override |
| **Gram sabha (village)** | Decides to join as a village; sees the village water budget | Its aquifer falls more slowly; drinking water is protected first |
| **Jal Sathi** (village operator, one per about 100 pumps) | Enrolment, consent, flow test, appeals, explains the receipt | ₹7,000 a month [Assumption] |
| **DISCOM (e.g. JVVNL)** | Keeps its daytime blocks; sends flexibility requests; pays at least 30% of its verified gain into the programme | Counts toward its RERC DF/DSM obligation; lower purchase cost; never worse off than its own blocks |
| **State water programme** (groundwater department, Atal Bhujal-type outcome budget) | Pays per verified m³; signs off the DBT file | Measured water at a known price per m³ |
| **Neer-Urja operator** | Runs the software, data, IVR and Jal Sathi network; certifies M&V with an independent verifier | Service fee per member pump |

### 3.2 Step 1: allowance (how much water a village can use)

Each village's allowance follows the CGWB water-balance method used in the GWRA reports:

**safe yield = recharge − natural discharge.** Subtract drinking water and other users' needs, then share the rest across the season's crops by their weather-based water need.

- **Glide path.** The allowance starts at 140% of the sustainable level and falls by 10 points a year to 100%, so that no crop collapses in year one.
- **Who can join the schedule track.** A village joins only if its allowance covers at least 110% of its standard crop need (κ ≥ 1.10).
- **Everyone else goes to the crop-shift and recharge track.** Villages too far over (in Dudu, most) move instead to:
  - wheat to mustard or gram (similar revenue at MSP with less water);
  - drip irrigation;
  - recharge structures.

  These villages are paid per verified m³ on the same metering and payment system.

Neer-Urja never imposes a cap that would starve a crop.

### 3.3 Step 2: schedule (when to pump)

The planner is an hourly model of one 11 kV feeder: 240 pumps in 12 villages, over three seasons (January rabi, March late rabi, May summer).

- **Tier 0** is the DISCOM's own cheapest daytime plan: three groups of villages, each on a 6-hour block between 06:00 and 18:00, placed to minimise its purchase cost within the feeder limit. Non-members stay on these blocks, and their rights do not change.
- **Tier 1** is the members. The planner:
  - moves their pumping out of the 07:00–10:00 winter peak into the 11:00–15:00 spare-solar window;
  - fills tanks and farm ponds at noon for use at dawn;
  - keeps every member's crop above a service floor and inside the village allowance.
- **Prices.** For each feeder the planner tests 81 price designs (9 flexibility prices × 9 water prices). Each is a full three-season simulation. A design passes only if all of the following hold:
  - no village breaks its allowance;
  - no crop falls below the service floor;
  - the DISCOM keeps at least 20% of its gain after paying its 30% floor;
  - the state pays no more than ₹12,000 per member a year;
  - someone enrols.

  Among passing designs it picks the one that keeps the most water, but may give up at most 10% of that water to pay members more, because enrolment depends on income.

### 3.4 Step 3: one call (how the farmer is told)

- **Why voice and one keypress.** Two thirds of these farmers use feature phones, and speech recognition mishears 16–35% of words on field audio [Real, R1 sources]. So the design uses **one outbound voice call and one keypress**, never speech input.
- **19:00 daily call:** "Tomorrow keep the pump off 7 to 10, run 12 to 3 and fill the tank. You have 600 m³ left this week. Press 1 to accept, 2 if you cannot, 9 to talk to your Jal Sathi."
- **Pressing 2 is fine:** "Power will not be cut. Only this week's water payment is forfeited," which is about ₹270 for an average member.
- **Weekly receipt (SMS and voice):** units used, water equivalent, the usual use for this weather, water saved and the advance paid.
- **Audio.** The prototype plays real Hindi audio from a neural voice. A pilot would use Bhashini or a recorded local voice in Dhundhari.

### 3.5 Step 4: measure, then pay

**Metering.**
- A GSM pump logger with a starter (₹6,000 per pump [Assumption]) records kWh and run time daily. Where PM-KUSUM remote monitoring exists, the same data comes from it.
- A one-time **flow test** by the Jal Sathi (bucket and stopwatch, or a clamp-on meter; ₹400) gives the pump factor in m³ per kWh.
- The app checks that the implied pump efficiency is plausible (25–65%) and rejects tests outside that range.

**Baseline.** In a **shadow season** (one rabi season before anyone is paid), each pump's weekly kWh is fitted against the weekly crop water need from real weather:

> weekly kWh = a + b × weekly crop water need (mm)

Slopes are pooled towards the village average (shrinkage), so that 16 weeks of data are enough. This is IPMVP Option C-style M&V, checked against ASHRAE Guideline 14 (monthly CV(RMSE) ≤ 15%, NMBE within ±5%).

**Counterfactual.** In the paid season, the model, fed with that season's real weather, predicts what each pump *would have used*. A **control feeder** (matched, no programme) corrects for anything that moved everyone, such as a price change or a wet spell (difference-in-differences).

**Payment rule.**
- **Weekly advance:** 80% of the point estimate of water saved. Paid only for weeks the farmer followed the schedule and the logger has complete data.
- **Season-end true-up:** to (point estimate − one standard error), never negative. If advances exceeded that, the difference is recovered.
- Override weeks and missing-data weeks: no water payment.

**Gaming checks (revised after our red-team review).**
- **Windfall.** On the control feeder, where nobody changes anything, the lowest users "volunteer". A village-average baseline would pay them for nothing; each pump's own metered baseline does not.
- **Baseline inflation.** A farmer might pump extra in the shadow season to raise their baseline.
  - Each pump's water use per mm of crop need per hectare, adjusted for irrigation method, is compared with the village median.
  - **Above 1.15× the median it is flagged**, and its baseline is **capped at 0.9× the median**, until a Jal Sathi re-test or an appeal clears it.
  - With this rule an inflator earns less than an honest farmer (section 6.3). In the first draft (flag 1.2×, cap 1.1×) inflators were paid 1.06× their true saving, while honest farmers got 0.83×.

**Where the baseline breaks (hostile test).**
- If a farmer irrigates in fixed turns (every 10–14 days, sized to the season average) and ignores weekly weather, the weather baseline fails: season CV(RMSE) is 19.8%, against a 15% limit.
- Bias stays small (NMBE −1.8%), but the confidence band is so wide that the lower-bound payment falls to 15% of the true value.
- The shadow season identifies such pumps (poor fit). They are settled on season totals against the control feeder instead of weekly weather.

### 3.6 How it runs in real life: one pilot feeder, step by step

The prototype is the system's real "brain". In the field, the simulated farms, meter readings and phone calls are replaced by real ones; the planner, measurement, payment rules and API stay the same.

| When | What happens | Who | System used |
|---|---|---|---|
| **Set-up (months 0–2)** | DISCOM shares the feeder's daytime block plan and feeder meter data; the state confirms the block's CGWB account; the software computes each village's allowance | DISCOM, state groundwater department, Neer-Urja operator | API, CGWB data |
| | Gram sabha meeting: the village decides to join and sees its water budget | Village, Jal Sathi | Printed village ledger |
| | Jal Sathi enrols each member (consent, AgriStack ID, Aadhaar-seeded bank account), fits a GSM logger on the pump starter, and runs a 10-minute flow test | Jal Sathi | Jal Sathi app |
| **Shadow season (one rabi, nobody paid)** | Loggers send each pump's daily units and run time. The software learns each pump's normal use against that week's weather; measures over-irrigation and the daytime rebound on control feeders; checks accuracy against the go/no-go rules | Operator, independent verifier | `/api/meter-readings`, M&V engine |
| **Every evening (paid season)** | 17:00–18:00: DISCOM flexibility requests for tomorrow. About 18:30: the planner combines tomorrow's supply blocks, the weather forecast, each village's remaining allowance and accepted requests into tomorrow's hours; the operator publishes. 19:00: the IVR calls each member in Hindi; the keypress (1 / 2 / 9) is saved | Software, operator, telecom IVR provider | Planner, IVR (Bhashini voice) |
| **Next day** | The farmer runs the pump in the given hours (by hand or with the starter's timer). Everyone's supply stays on the DISCOM's blocks; nothing is ever switched off remotely | Farmer, DISCOM control room | Console and API |
| **Every week** | Logger data is compared with each pump's weather-adjusted baseline; 80% of the estimated saving is paid as an advance by DBT; the farmer gets an SMS and voice receipt; key 9 or the Jal Sathi handles complaints | Software, state treasury, Jal Sathi | Settlement engine, PFMS/DBT, SMS |
| **Season end** | Control-feeder correction, true-up to the lower confidence bound, verifier signs the DBT file; the DISCOM pays its share on verified results | Verifier, state, DISCOM | M&V report, DBT file |
| **Every year** | The allowance tightens on the glide path; villages that can no longer carry a cap move to crop shift, drip and recharge on the same payment system | State, CGWB, village | Allowance module |

**A day for Ramesh, a member farmer in Bhojpura (January).**
- At 7 pm his keypad phone rings: "Tomorrow keep the pump off 7 to 10, run it 12 to 3 and fill the pond. 600 m³ of your share is left this week." He presses 1.
- Next day he runs the pump at noon on spare solar power, fills his farm pond and irrigates from the pond at dawn.
- On Sunday an SMS says he used 13 units against a usual 26 for that weather, saved about 90 m³, and that ₹216 has gone to his bank account.
- If his labourer can come only in the morning, he presses 2. Power still comes; he just doesn't get that week's water payment.

**What changes from the demo to a real deployment**

| In the demo | In real life |
|---|---|
| Simulated daily meter readings | GSM pump loggers (₹6,000 each), or the PM-KUSUM remote-monitoring feed where it already exists, sent to `/api/meter-readings` |
| Phone previews in the browser | A telecom IVR/SMS provider (outbound calls, keypress capture) with a Bhashini or recorded local voice; the Jal Sathi app as an Android app |
| DBT file downloaded from the browser | Uploaded to the state's PFMS for direct bank transfer after the verifier signs it |
| Static website with a reference API that runs locally | Server in India (state data centre or a MeghRaj-empanelled cloud) running the console and API, with log-ins for the DISCOM and the state |
| One synthetic feeder | Real feeders chosen with the DISCOM, each matched to a control feeder |

---

## 4. What the prototype is and does (Round 2 build)

**Live:** https://sivabr27.github.io/neer-urja/. It is built as the operator console a programme office would run every day. Its layout follows the pattern of demand-response platforms that utilities already use (EnergyHub, AutoGrid, Oracle DERMS):

- **programmes, events and enrolment** at the centre;
- each flexibility event moving through a lifecycle (received → offered → scheduled → delivered → settled);
- M&V and settlement after the event.

To this we add the water account.

**Stack.** React + Vite. It is a static build that runs on any web host, and the engine runs in the browser. Every page opens with one line on what it is for and where its numbers come from.

**First login: who is signing in?** The console opens on a Start here screen. It explains in one paragraph what the software is for, then shows the four people who use it, the screens each one uses in order, and how the work passes between them in one day. Signing in as a person (no password in the prototype) opens their Today page and a **guide bar** at the bottom of every screen. For each screen the guide says:
- why the screen exists;
- what to do there;
- what happens next, and who receives the output.

The last step of each person's guide is **Hand over to the next person**, which signs in as them. Following the guide end to end walks one full day: operator, then DISCOM, then the village, then the state. A one-minute tour of the screens is also on the Start here screen.

**A working day, not a demo.** The console runs on a clock:
- meter readings arrive through the day;
- DISCOM requests close at 18:00;
- the plan is published at 18:30;
- calls go out at 19:00.

The Today page shows where the day stands and what needs doing next.

**The four people, and what passes between them.**

| Person | What comes in | What they do | What goes out, and to whom |
|---|---|---|---|
| **Programme operator** (Neer-Urja office at the block) | Pump readings from loggers and PM-KUSUM monitoring; the DISCOM's request | Fixes rejected readings; sends the offer with reasons; publishes tomorrow's plan at 18:30 | Firm offer to the DISCOM; the 19:00 calls to members; weekly payment run |
| **DISCOM** (DF/DSM cell, JVVNL) | The offer, with a reason for every kW refused | Sends requests by 18:00, in the console or by API; checks delivery on the feeder meter | 30% of its verified gain to the programme |
| **Village**: Jal Sathi and member farmers | The published plan; the water left this week | The farmer answers one Hindi call (1 accept, 2 cannot; power is never cut). The Jal Sathi runs flow tests and visits anyone who pressed 2 | Answers back to the plan; flow tests and readings to verification |
| **State groundwater department** | Verified pumping per pump | Sets each village's allowance from recharge; checks where the method breaks; co-signs the weekly run | Payments to farmers by DBT through PFMS |

Each person sees only the pages they use, and Today shows their own tasks.

| Area | Page | What you do there |
|---|---|---|
| **Today** | Today | The operating day as a timeline with the current step; the queue of things to act on; three headline numbers with their "vs today" counterpart |
| **Plan** | Tomorrow's plan | The pumping timetable for each village's members by hour, with the peak and spare-solar bands; check changed rows; publish (queues the 7 pm calls, notifies the DISCOM) |
| | Flex events | DISCOM requests as events with a lifecycle; each offer shows what members can give and why the rest is refused; the same call as API JSON |
| **Measure and pay** | Meter data | Live readings from loggers and PM-KUSUM; CSV upload with row-by-row validation and reasons |
| | Verification | Per-pump baselines, the control feeder, accuracy against ASHRAE G14, gaming tests and the hostile case where the baseline fails |
| | Payments | Weekly payment runs to sign; season true-up; DBT file |
| **Register** | Villages, Farmers, Feeders | Allowances and tracks; 240 pumps; 30 calibrated feeders |
| **Field** | Field apps | Previews of the Jal Sathi app (enrolment with Hindi consent, flow test, offline queue) and the farmer's keypad phone (7 pm Hindi call, keys 1 / 2 / 9, weekly SMS) |
| **Learn** | How it works | The method, the real data, the API, stress tests and limits, kept apart from the console |

**Key features.**
- **Data labels.** Every number is labelled Real, Derived, Assumption or Simulated. No simulated number is labelled verified.
- **Refusal with a reason.** A request that would break a water, tank, crop or wire limit is refused, and the console says which limit.
- **Hindi first.** The call, consent and receipts are in Hindi, with the English shown alongside.
- **Open interfaces.** A REST API (OpenAPI spec), a CSV ingest format for loggers and PM-KUSUM remote monitoring, and a DBT-ready payment file with pseudonymous IDs. The API is a reference server that runs locally (`npm start`); the hosted site does not run it.
- **Reproducible.** One command rebuilds every number from the real data, and the 34 automated tests run on every push (GitHub Actions).

---

## 5. Real data: what we used and what it changed

### 5.1 Pipeline

1. `parse_gwra.py` downloads the CGWB *Dynamic Ground Water Resources of Rajasthan (as on 31 March 2023)* report and parses the block annexure: 288 assessment units, 18 fields each. Dudu was checked by hand against the PDF.
2. `fetch_weather.py` pulls NASA POWER daily weather for Dudu (26.65° N, 75.24° E, 395 m) from October 2022 to June 2025, and hourly sunlight for January and May 2025. It computes FAO-56 Penman-Monteith reference evapotranspiration (ET0), then applies a wheat crop-coefficient curve (Kc 0.4 / 1.15 / 0.4, sown 15 November) to get crop water need (ETc).
3. `build_profile.cjs` sets the engine's crop water need from the weather, then finds by bisection the recharge scale at which the modelled stage of extraction equals Dudu's 148.63%.

### 5.2 Round 1 assumption vs Round 2 real data

| Input | Round 1 | Round 2 (real) | Effect |
|---|---|---|---|
| January crop water need | 2.4–3.2 mm/day | 3.2 mm/day (2.75–3.65) | Slightly higher |
| March crop water need | 3.8–4.6 mm/day | 3.9 mm/day (3.53–4.31) | Same |
| May crop water need | 4.8–5.6 mm/day | **9.0 mm/day (8.31–9.75)** | 1.7× higher: summer crops are very expensive in water |
| Share of farms with a summer crop | 50% | 15% | At 50%, the design keeps almost no water |
| Stage of extraction target | 147.11% (state) | 148.63% (Dudu) | Calibrated |
| Recharge | 36.7 mm (weighted) | 34.1 mm modelled vs 34.8 mm CGWB | Within 2% |
| Spare solar hours | Assumed 10:00–15:00 | Real sunlight peaks 11:00–13:00 in both January and May | Confirms the window |

**Why 15% summer cropping.** India sows about 60 lakh ha of zaid (summer) crops against roughly 650 lakh ha of rabi, which is under 10%. We use 15% to allow for fodder in Jaipur's dairy belt, and test 10%, 25% and 50%.

### 5.3 Headline: Round 1 vs Round 2 (median feeder, full year)

| | Round 1 | Round 2 |
|---|---|---|
| Feeders that pass every rule | 26 of 30 | 28 of 30 |
| Water kept vs daytime blocks | ~1.40 lakh m³ | 1.49 lakh m³ |
| Water kept vs today | not reported | 0.48 lakh m³ |
| Member cash gain | ~₹3,600 | ₹7,495 |
| DISCOM net gain (after its payment) | ~₹2.40 lakh | ₹1.85 lakh |
| Peak relief vs daytime blocks | ~45 kW | 63 kW |

---

## 6. Results

### 6.1 The honest headline

Three facts sit next to every headline number.

1. **Against today, the saving is a third of the headline.** At the median feeder Neer-Urja keeps 1.49 lakh m³ a year compared with daytime blocks, but 0.48 lakh m³ compared with today. At P10 it is 0.18 lakh m³ *more* pumping than today.
   - The difference is the daytime rebound, which our model sets at 8% and which the evidence does not pin down.
   - Neer-Urja is therefore best understood as **insurance against the rebound**: the higher the real rebound, the more it keeps against blocks (1.96 lakh m³ at 39%).
   - With no rebound, it keeps about 1.2 lakh m³ against both references.
2. **The morning peak rises against today.** On the showcase feeder the January 07:00–10:00 load is:
   - 167 kW today;
   - 364 kW with daytime blocks;
   - 303 kW with Neer-Urja.

   Neer-Urja takes back 61 kW of a 197 kW rise. Peak relief is a benefit only against the DISCOM's cost-minimising block plan. We therefore lead with **flexibility that is water-safe and can refuse**, not with peak reduction.
3. **One feeder type closes a small share of Dudu's gap.**
   - Dudu's irrigation draft equals about 19 feeders like ours.
   - A full rollout would keep about 28 lakh m³ a year against blocks, about **10%** of Dudu's 2.72 crore m³ overdraft, or about **3%** against today.
   - The crop-shift and recharge track does the rest of the work. Neer-Urja's metering and payment system is what lets the state pay for that work by the verified m³.
   - Better-fit places exist: 47 Rajasthan blocks sit between 100% and 130% stage of extraction, where more villages can carry a cap. Dudu, at 149%, is the hard case.

### 6.2 Robustness: 30 synthetic Dudu feeders, each calibrated and re-planned [Simulated, full year]

| Per feeder per year | P10 | Median | P90 |
|---|---|---|---|
| Villages joined (of 12) | 2 | 4 | 5 |
| Members (of 240 pumps) | 28 | 64 | 88 |
| Water kept vs daytime blocks (m³) | 86,560 | 1,48,742 | 2,14,879 |
| Water kept vs today (m³) | −18,030 | 48,282 | 1,04,075 |
| m³ kept per member hectare (vs blocks) | 1,196 | 1,519 | 1,805 |
| Member cash gain | ₹4,123 | ₹7,495 | ₹9,985 |
| DISCOM net gain (after its 30% payment) | ₹47,075 | ₹1,85,119 | ₹4,02,783 |
| Peak relief vs blocks (kW, verified in a called event) | 0 | 63 | 105 |
| State cost per m³ kept vs blocks | ₹3.69 | ₹4.44 | ₹5.39 |
| CO₂ avoided vs today (t) | 133 | 151 | 165 |

### 6.3 The showcase feeder (the draw closest to the median) [Simulated]

- **Size.** 240 pumps, 12 villages, 358 ha irrigated. 4 villages join (63 members, 83 ha); 8 go to the crop-shift track.
- **Prices chosen.** Flexibility ₹0/kWh; water ₹3/m³ paid to farmers by the state. The DISCOM pays its 30% share into the programme (₹84,037 a year). On 20 of the 28 passing feeders the planner also sets a flexibility price above zero.
- **Water kept (full year).** 1,53,273 m³ vs daytime blocks; 46,577 m³ vs today.
- **January 07:00–10:00 load.** 167 kW today, 364 kW with daytime blocks, 303 kW with Neer-Urja; 54 kW firm relief in a called event.
- **Refusal.** Asked for 200 kW of morning relief, members can give 56 kW. The other 144 kW is refused because it belongs to non-members, whose supply Neer-Urja never touches.

| Member village | Stage of extraction today | With daytime blocks | With Neer-Urja |
|---|---|---|---|
| Bhojpura (alluvial) | 142% | 145% | **129%** |
| Ratanpura (alluvial) | 125% | 128% | **114%** |
| Sanwarda (alluvial) | 123% | 126% | **122%** |
| Sirsi Khurd (hard rock) | 151% | 154% | **137%** |

### 6.4 Measurement and verification [Simulated meter logs on real weather; 50 seasons; one rabi season]

| Check (control feeder, nobody treated) | Median | Benchmark |
|---|---|---|
| Season error per pump, CV(RMSE) | 8.5% | ≤ 15% (ASHRAE G14) |
| Season bias per pump, NMBE | −2.2% | ±5% |
| Weekly error per pump, CV(RMSE) | 18.8% | Noisy, hence season-end settlement |
| Counterfactual bias on members, P10 to P90: model only | −10.2% to +9.8% | |
| ...after control-feeder correction | −9.0% to +6.1% | |

**These accuracy numbers are on simulated logs.** The logs are built from crop need plus noise we chose, so passing the standard here shows the method is sound, not that real pumps will fit as well. Real accuracy is the first thing the shadow season measures. The hostile test (section 3.5) shows one way it fails.

| Settlement (one rabi season, showcase feeder) | Value |
|---|---|
| Share of the true saving's value paid (50 seasons) | 80% (P10–P90 57%–107%) |
| This season: members / water paid | 63 members / ₹3,64,720 for 1,21,573 m³ verified (true 1,06,964 m³) |
| Pump-weeks overridden / with missing data | 95 / 32 (no water payment) |
| Windfall to non-savers: village-average baseline vs Neer-Urja | ₹8,35,630 vs ₹45,998 |
| Baseline inflators caught / honest farmers falsely flagged | 59% / 4.6% |
| **Inflators paid vs true saving** | **0.67×** (honest farmers 0.82×) |
| Hostile case (fixed irrigation turns): season CV(RMSE) / share of value paid | 19.8% (fails) / 15% |

**Residual risk, stated.** About 5% of honest farmers are flagged; they get a Jal Sathi re-test before the cap binds. Payment uses a lower confidence bound, so in a typical season farmers are paid about 80% of the true value: the rule leans towards under-paying.

### 6.5 Stress tests on the showcase feeder (each re-planned; full year)

| Scenario | Result | Members | Water vs blocks | Water vs today | Member gain | DISCOM net |
|---|---|---|---|---|---|---|
| Base case | passes | 63 | 1,53,273 | 46,577 | ₹6,764 | ₹1,96,087 |
| **No daytime rebound** | passes | 63 | 1,20,014 | **1,22,567** | ₹6,771 | ₹2,03,208 |
| Daytime rebound 16% | passes | 53 | 1,46,209 | −52,361 | ₹8,062 | ₹1,28,516 |
| Daytime rebound 39% | passes | 52 | 1,96,188 | −2,12,275 | ₹7,980 | ₹1,69,208 |
| **DISCOM blocks also avoid the 07–10 peak** | passes, but no peak relief | 48 | −95,519 | 93,850 | ₹822 | ₹0 |
| **Over-irrigation only 5–20% (base 20–55%)** | no design | 14 | 24,358 | −91,327 | ₹2,805 | ₹44,349 |
| **Over-irrigation 10–30%** | no design | 14 | 29,995 | −83,004 | ₹4,319 | ₹50,248 |
| Summer cropping 10% | passes | 65 | 1,55,640 | 49,742 | ₹6,834 | ₹2,19,329 |
| Summer cropping 25% | passes | 13 | 46,809 | −62,568 | ₹880 | ₹1,92,181 |
| Summer cropping 50% (R1 assumption) | passes, little water | 17 | 21,837 | −91,273 | ₹2,530 | ₹1,68,319 |
| Heatwave +4 °C | no design | 13 | 34,219 | −56,359 | ₹6,465 | ₹1,78,759 |
| Recharge 25% lower (drought) | no design | 0 | 0 | −1,06,695 | 0 | 0 |
| Only 15% have a tank or pond | passes | 50 | 1,34,012 | 21,025 | ₹6,310 | ₹2,18,334 |
| 20% of member-weeks overridden | passes | 63 | 1,44,749 | 38,054 | ₹6,346 | ₹1,87,402 |
| Individual sign-up, not village | no design | 8 | 29,109 | −77,586 | ₹8,717 | ₹5,513 |
| No state water contract (DISCOM only) | passes | 56 | 1,45,303 | 38,608 | ₹1,953 | ₹77,847 |
| FY2026-27 (no flexibility penalty yet) | passes | 60 | 1,51,849 | 45,154 | ₹5,779 | ₹1,15,785 |
| No DISCOM floor (first draft) | passes | 60 | 1,51,849 | 45,154 | ₹4,448 | ₹2,68,584 |

Water in m³ a year. Where no design passes, the binding rule is the state budget per member: too few villages can carry a cap to spread fixed costs.

**What the new rows show.**
- **Rebound.** The case for Neer-Urja grows with the rebound. The pilot measures it on control feeders.
- **Peak-aware blocks.** If the DISCOM plans its own blocks to start after 10:00, the morning peak goes away without Neer-Urja. The feeder then hits its limit at noon, and crop water met falls (January 95.8% → 94.1%). Neer-Urja's peak relief is then zero, and its role is to share the scarce noon hours inside each village's allowance. We therefore do not lead with peak relief.
- **Over-irrigation.** The saving depends on farmers over-irrigating by 20–55% today. Punjab's PBPK saved 6–25% with no yield loss, which supports the low end of that range. At 5–20% no design passes. This is the single most important unknown, so the shadow season measures it, and it is a go/no-go rule (section 12).

---

## 7. The year-by-year path

The allowance tightens by 10 points a year. Scheduling against a cap works only while villages can still meet their crops inside it [Simulated, showcase feeder].

| Year | Allowance (share of sustainable) | Villages on the schedule track | Water vs blocks | What runs |
|---|---|---|---|---|
| 1 | 140% | 4 of 12 (63 members) | 1.53 lakh m³ | Schedule and cap; shadow-season baselines become the payment basis |
| 2 | 130% | 1 (17 members) | 0.31 lakh m³ | Schedule in the strongest village; the others move to crop shift and drip |
| 3 | 120% | 1, only if the state budget rises to ₹16,000 per member (₹12,000 fails) | 0.37 lakh m³ | Crop shift, drip and recharge carry the water saving, paid per verified m³ on the same system |
| 4–5 | 110% → 100% | none | from the crop-shift track only | Neer-Urja becomes the measurement and payment system for the village water budget |

**What this means.**
- The scheduling product is a **two-year entry** that builds the system: loggers, per-pump baselines, the Jal Sathi network and a payment file the state auditor trusts.
- From year 3, that same system pays for verified water from crop shift, drip and recharge.
- The state budget per member is the binding rule. Keeping scheduling alive in year 3 needs ₹16,000 per member instead of ₹12,000.

---

## 8. Architecture and technology

![Architecture](architecture.svg)

**Layers.**
1. **Data in:** CGWB block account, weather, pump logger or PM-KUSUM remote monitoring, DISCOM feeder data, farmer registry (AgriStack), Jal Sathi field records.
2. **Neer-Urja core:** allowance → planner → flexibility envelope → measure and verify → settlement, plus the API, audit log and consent registry.
3. **Channels:** operator console, DISCOM API, Jal Sathi app, farmer IVR and SMS, state view and DBT file.
4. **Payers:** the DISCOM (its share of verified gain), the state (per verified m³); farmers receive by DBT.

**Technologies used (prototype)**

| Part | Technology | Why |
|---|---|---|
| Engine, M&V, settlement | Plain JavaScript (runs in browser and Node.js), no libraries | One code base for console and server; auditable; zero licence cost |
| Operator console | React 18 + Vite 5, hand-built SVG charts | Static build hosts anywhere (GitHub Pages today, a state data centre later); familiar to most Indian development teams |
| API | Node.js built-in `http`, OpenAPI 3 spec | Reference server for DISCOM or state integration; runs locally |
| Data pipeline | Python 3.11, PyMuPDF (PDF parsing), requests | Re-fetch and re-parse public data |
| Voice | edge-tts (hi-IN-SwaraNeural) for the demo; Bhashini in a pilot | Hindi audio for feature phones |
| Hosting | GitHub Pages (static) | Free, public, always on |
| Tests | Node `assert`, 34 tests, run on every push by GitHub Actions | Guarantees, not snapshots |

**Third-party data and services.**
- **Used to build the data, offline:** NASA POWER API (weather), the CGWB report (PDF download) and Microsoft Edge text-to-speech (demo audio).
- **At run time:** no data API is called. The page loads its fonts from Google Fonts and falls back to system fonts.
- **Production integrations:** Bhashini (TTS), an IVR/SMS provider (e.g. Exotel or a state SMS gateway), PFMS/DBT, AgriStack, PM-KUSUM RMS, DISCOM SCADA/MDM.

**Where Schneider Electric fits.**
- **At the pump.** Schneider's **Altivar Solar ATV320** drive (0.37–15 kW, built-in MPPT, switches between PV and grid, dry-run and overload protection) matches the 3.7–7.5 kW pumps in our model.
  - A drive or starter that records kWh and run time, and accepts a time window, could replace the separate logger at the starter.
  - It would also give a hardware path to automatic schedules for farmers who want them.
- **At the DISCOM.** Schneider's **EcoStruxure ADMS and DERMS** were launched for Indian utilities at DistribuElec 2024. Neer-Urja's flexibility offers (kW by hour, with the binding constraint) are the kind of input a DERMS dispatches. Neer-Urja would sit as the water-aware aggregator that feeds it.
- **Before any pilot**, product names and capabilities would be confirmed with Schneider. We have not tested integration.

**Safety and governance.**
- The pump starter keeps local control; if the cloud fails, pumps fall back to the published blocks.
- No AI model issues a pump command. The planner is deterministic, and every decision is logged with its binding constraint.
- Personal data:
  - only pseudonymous pump references leave the state system;
  - consent under the DPDP Act 2023 is recorded with a hash;
  - use is limited to the water account, schedule and payments;
  - consent can be withdrawn at any time.

---

## 9. Making it work in India

| Constraint | Design response |
|---|---|
| Feature phones, low literacy, many dialects | One outbound call, one keypress; Hindi/Dhundhari voice; the Jal Sathi for everything else |
| Patchy 2G in fields | The Jal Sathi app keeps an offline queue; the logger stores data and sends when it can |
| No pump-level water meters | kWh × flow-tested pump factor; efficiency check; ±7% per-pump error assumed and tested |
| Farmers distrust caps | Voluntary, village-level, paid, always overridable; supply never cut |
| Weak enforcement capacity | Verification by data, not inspection; control feeder; gaming screens |
| Fiscal limits | State cost per member below ₹12,000 in year 1; the DISCOM pays its share; the state pays only for verified m³ |
| DISCOM incentives | RERC DF/DSM obligations; never worse off than its own blocks |
| Village politics, elite capture | Gram sabha decides to join; drinking water first; village budget visible to all |
| Existing schemes | Builds on PM-KUSUM (feeder solarisation, remote monitoring), Atal Bhujal (water budgets), Khet Talai (farm ponds), AgriStack, DBT |

### 9.1 Why has this not been done before?

Paying farmers to pump less is not a new idea. What is new is that all the pieces needed to run it at scale now exist together.

| What was missing | What changed |
|---|---|
| **No way to measure each pump.** Most farm connections were unmetered or flat-rate. | Cheap GSM loggers and smart starters; feeder and transformer metering under RDSS (launched 2021); PM-KUSUM pumps come with remote monitoring. |
| **No lever.** Farm power came at night on a rotation, so there was no schedule to shape. | Daytime solar feeders (PM-KUSUM component C, launched 2019; Rajasthan's 2027 daytime-supply target) make *when* farmers pump a choice. |
| **No buyer for flexibility.** DISCOMs had no obligation to use demand flexibility. | RERC DF/DSM Regulations 2026: targets from FY27 and a charge for shortfall. |
| **Split ownership.** Water sits with the groundwater and agriculture departments, power with the DISCOM. Neither could pay for the other's benefit. | Two payers, each paying for its own verified outcome. |
| **No way to pay or talk to farmers at scale.** | DBT/PFMS (PM-KISAN since 2019), AgriStack farmer IDs (rolling out from 2024), Bhashini Indian-language voice (since 2022). |
| **Pilots failed on measurement, not on the idea.** Gujarat's pay-to-save pilot (2016) paid low users a windfall because the baseline was a village average; Punjab's PBPK (2018) saved 6–25% but stayed small. | Per-pump, weather-adjusted baselines with a control feeder and gaming tests, which this prototype demonstrates. |
| **Politics.** Caps on water or power for farmers are hard to impose. | Voluntary, village-level, paid, and supply is never cut. |

### 9.2 Problems we expect in implementation, and how we handle them

| Likely problem | Why it happens | How Neer-Urja handles it |
|---|---|---|
| DISCOM slow to share data | Data is sensitive; no internal owner | Start with feeder meter data and the block schedule only; data-sharing MoU through the DF/DSM cell; the DISCOM keeps control |
| Logger tampering or bypass (direct hooking) | Incentive to show low use | Tamper switch on the starter; members' logger total reconciled weekly with feeder and transformer meters; unexplained gaps put the village's payment on hold |
| Weak mobile signal | Fields are far from towers | Loggers store and forward; weeks with missing data are unpaid, not penalised |
| Farmers cannot always follow the hours | Labour, canal turns, crop emergencies | Override always allowed, costing only that week's water payment (about ₹270); results hold at 80% compliance |
| Farmers irrigate in fixed turns, not by weather | Labour and habit | The shadow season detects poor-fit pumps; they are settled on season totals against the control feeder |
| Payments fail or arrive late | Bank seeding errors, PFMS delays | Weekly advances; Jal Sathi fixes seeding at enrolment; complaints by pressing 9; payment status in the receipt |
| Neighbours pump the water members save | Groundwater is shared | The allowance covers the whole village, including non-members; a village joins only if enough of its pumps are members; village piezometers track the water level |
| Large farmers capture the allowance | Unequal land and power | Allowance per hectare by crop; drinking water first; the village ledger is read out at the gram sabha |
| Baseline gaming in the shadow season | Farmers learn that a higher baseline pays more | Payment formula frozen before the shadow season; flag at 1.15×, cap at 0.9× the peer median; re-test for flagged pumps |
| No legal power to cap groundwater | Under Indian law, groundwater rights go with land ownership (Indian Easements Act, 1882) | Neer-Urja is a voluntary paid contract, not a regulation |
| Jal Sathis drop out | Low pay, travel | ₹7,000 a month; recruited from local self-help groups; one per about 100 pumps; trained backups on each feeder |
| State budget stops | Political cycles | Multi-year outcome contract; a DISCOM-only Plan B still passes on the showcase feeder |
| Crop loss fears | Farmers fear the schedule will hurt yields | Service floor in the planner; summer and heat scenarios trigger the crop-shift track instead of a cap |
| Disputes over measurement | Farmers distrust "the computer" | Plain receipts every week; appeals through the Jal Sathi; an independent verifier signs the payment file |

---

## 10. Business model

**Who pays.** Two payers, each for what it values, both on verified outcomes:
- **The state water programme** pays the farmer per verified m³ saved (₹3/m³ on the showcase feeder) and funds the programme: loggers, Jal Sathis, IVR, verification.
  - **Funding source:** a groundwater outcome budget of the Atal Bhujal type, or a state water-security line.
  - MMKMUY's ₹12,000 per farmer is a benchmark of what the state already spends per farmer on power. It is not money Neer-Urja can count on: redirecting it would be a political decision.
- **The DISCOM** pays at least **30% of its verified gain** against its own blocks into the programme (avoided purchase cost plus avoided DF/DSM charge). Where the planner sets a flexibility price, that payment counts toward the 30%. The DISCOM keeps the other 70% and is never worse off than with its own blocks.

**How Neer-Urja earns.** A service fee for software, logger operations, IVR, the Jal Sathi network and M&V: **₹150 per member pump a year** for the platform, plus a **10% management margin** on programme operations.

**Unit economics, showcase feeder, full year (₹)**

| Line | ₹ |
|---|---|
| Water payments to members (₹3/m³) | 4,84,658 |
| Programme cost: loggers annualised over 7 years at 10% (₹77,643), operations (₹2,01,412: IVR, Jal Sathi, flow tests, platform, verification), margin (₹27,905) | 3,06,960 |
| Land levelling, crop-shift payments and top-ups | 20,889 |
| Less: DISCOM's 30% share paid into the programme | −84,037 |
| **State cost** | **7,28,470** (₹11,563 per member) |
| DISCOM gross gain vs its own blocks | 2,80,125 |
| DISCOM net gain after its share | 1,96,087 |
| State cost per m³ kept, vs blocks / vs today | ₹4.75 / ₹15.64 |

The figure measured by M&V for one rabi season (₹3,64,720 paid for 1,21,573 m³) is a subset of the full-year planner figure above, which covers rabi, late rabi and summer.

**How the cost compares with other ways to keep water [Derived; different scopes, so indicative only].**

| Option | ₹ per m³ | Source and note |
|---|---|---|
| Small recharge structures (field bunds, recharge pits) | about 1.3–3 | Kolar (Karnataka) study, cost per m³ impounded |
| Recharge projects in CGWB aquifer management plans | about 20–25 | Our division of planned cost by planned recharge (Ramdurg, Dharmapuri plans) |
| Neer-Urja, vs daytime blocks | 4.44 (median) | This study |
| Neer-Urja, vs today | 14.86 (median) | This study |
| Drip subsidy (PMKSY-PDMC, 55% of equipment cost) | no published per-m³ figure found | We could not find a defensible number |

Neer-Urja is not the cheapest way to add water to an aquifer. It is a way to **stop new pumping** that daytime power invites, and to **measure** what any intervention saves, at a cost in the range of planned recharge projects.

**Farmer economics.**
- A member gains ₹7,495 a year at the median, about ₹270 a week over 28 weeks.
- The average member farms 1.32 ha, which earns about ₹72,600 a season from wheat at ₹55,000 per ha [Assumption]. The payment is about 10% of that.
- One override costs that week's water payment: about ₹270 on average, or ₹3 for every m³ the farmer would have saved that week.

**Benchmark for the DISCOM.** 63 kW of firm winter-peak relief would cost ₹1.1–1.7 lakh a year from a 2-hour battery at 2025 tender prices (₹1.48–2.3 lakh per MW per month) [Derived]. Note that this relief is measured against the DISCOM's cost-minimising blocks (section 6.1).

**Plan B.** If no state water contract is signed, a DISCOM-only version still passes on the showcase feeder (₹1,953 per member, ₹77,847 DISCOM net), but keeps less water.

### 10.1 Why Neer-Urja lasts (the moat)

The software is open source and the data is public, so the code is not the moat. What lasts:

1. **Per-pump baseline data.** After one shadow season, the operator holds a weather-adjusted baseline for every member pump. A later entrant must spend a season to match it.
2. **The verifier role.** Being the party whose payment file the state auditor signs is a position, not a feature.
3. **The Jal Sathi network.** Trained, local and trusted, and slow to copy.
4. **The refusal rule book.** Each refusal maps to a logged constraint (water, tank, crop, wire). That audit trail is what a regulator will ask for.

---

## 11. Costs

### 11.1 Cost to build the prototype

**₹0 in cash.** Public data (CGWB, NASA POWER) and free tools (Node.js, Python, GitHub Pages, edge-tts). The only input is team time.

### 11.2 Cost to pilot

| | Shadow season (2 + 2 feeders, 6 months, nobody paid) | Paid pilot (6 + 6 feeders, 6 months) |
|---|---|---|
| Loggers + starters (members and control pumps) | 248 × ₹6,000 = ₹14.88 lakh | 744 × ₹6,000 = ₹44.64 lakh |
| Flow tests | ₹0.99 lakh | ₹2.98 lakh |
| Jal Sathis | ₹0.84 lakh | ₹1.68 lakh |
| IVR / SMS | ₹0.34 lakh | ₹0.62 lakh |
| Field operations | ₹2.40 lakh | ₹7.20 lakh |
| Independent evaluation | ₹1.50 lakh | ₹4.00 lakh |
| **Total** | **₹21.0 lakh** | **₹61.1 lakh** (+ water payments) |

Loggers bought for the shadow season are reused in the paid pilot. Budget fallback: 4 + 4 feeders (81% power at a 20% saving).

### 11.3 Cost to scale

| 1,000 feeders (about 64,000 members) | Value |
|---|---|
| Water kept vs daytime blocks / vs today | 14.9 crore m³ / 4.8 crore m³ a year |
| Peak relief vs daytime blocks | 63 MW |
| Up-front loggers | ₹38.4 crore |
| State cost a year (payments + programme, net of DISCOM share) | ₹71.8 crore |
| Neer-Urja service revenue (platform fee + margin) | about ₹3.8 crore a year |

For scale: Rajasthan's 205 over-exploited units in the GWRA 2023 annexure pump 11.66 lakh ham a year for irrigation. 1,000 feeders keep about 1.3% of that against blocks. Neer-Urja is one lever in a portfolio with crop shift, drip and recharge, and it provides the measurement and payment layer for all of them.

---

## 12. Success metric and evaluation plan

**Key success metric:** groundwater kept in the ground per feeder per year, verified by the control-feeder M&V (m³ per feeder per year). It is reported against **both** daytime blocks and today.

- **Model targets:** 1.49 lakh m³ vs blocks, 0.48 lakh m³ vs today (median). That would lower the stage of extraction of member villages by 4–17 points against blocks alone (e.g. Bhojpura 145% → 129%).
- **Secondary metrics:** water-safe flexibility delivered (kW, with refusals logged by reason); member income (₹); share of the true saving paid (80–100%); share of weeks on schedule (≥ 80%); crop water met (no fall vs blocks).

**Stop / go rules for the pilot**

| After the shadow season | Go if | Otherwise |
|---|---|---|
| Baseline accuracy on real logs | Season CV(RMSE) ≤ 15%, NMBE within ±5% | Fix the model, add covariates or settle on season totals before paying anyone |
| **Measured over-irrigation** | Members pump at least 20% above crop need on average | Below that the saving is too small: move the feeder to the crop-shift track |
| **Measured daytime rebound** (control feeders) | Reported either way; it sets the "vs blocks" claim | — |
| Logger data completeness | ≥ 90% of pump-weeks | Fix hardware or connectivity |
| Village sign-up | ≥ 3 villages per feeder with κ ≥ 1.10 | Move the feeder to the crop-shift track |
| **After the paid pilot** | Detectable saving ≥ 15% vs control; no fall in crop water met | Redesign prices or stop |

**User validation (not yet done).**
- We have not yet spoken to farmers, a DISCOM engineer or a groundwater officer. Before the pilot we will:
  - play the 7 pm call to five farmers on metered connections and ask whether they would press 1, and what payment would make them follow it;
  - ask one JVVNL DF/DSM engineer how they would use the offers;
  - ask one groundwater officer or NGO how the village ledger would be read.
- Results will be reported with first name, role and date, with consent. Until then, the farmer response in the model is an assumption.

---

## 13. Adversarial review: the strongest objections and our answers

| Objection | Answer | What changed because of it |
|---|---|---|
| "This is a simulation. Nothing is proven." | Correct, and stated. The prototype shows the *method* runs on real data and is internally consistent. Behaviour, over-irrigation, rebound and real baseline accuracy are what the shadow season tests, before any money moves. | Shadow season and go/no-go rules, including over-irrigation |
| "Your headline is against a future you assumed." | Yes. Against today the median saving is 0.48 lakh m³, not 1.49 lakh. We show both everywhere, and the rebound sensitivity. | Two-column headline; rebound 0–39% rows |
| "The peak goes up, not down." | Against today, yes: 167 → 303 kW. Neer-Urja takes back 61 kW of the 197 kW that daytime blocks add. A DISCOM can remove the peak alone by starting blocks after 10:00, at a cost to crops. | Lead changed from peak relief to water-safe flexibility; peak-aware run added |
| "Paying for saved water failed in Gujarat." | It failed on the baseline (average-based, windfall). Ours is per pump, weather-adjusted and control-corrected; the windfall test shows ₹8.36 lakh vs ₹0.46 lakh. | Windfall and inflation tests |
| "Farmers will inflate their baseline." | Under the revised rule (flag 1.15×, cap 0.9×), inflators are paid 0.67× their true saving and honest farmers 0.82×: cheating pays less than honesty. | Tighter rule, re-test for flagged pumps |
| "Your accuracy test is circular." | True for simulated logs, and stated. The hostile test shows the weather baseline failing on turn-based irrigation (19.8% error, 15% of value paid). | Hostile test added; season-total settlement for poor-fit pumps |
| "The saving rests on assumed over-irrigation." | Yes. At 5–20% over-irrigation no design passes. It is now a go/no-go rule measured in the shadow season. | Over-irrigation rows and rule |
| "It stops working in year 3." | Scheduling does, by design. It is the entry product. From year 3, the same metering and payment system pays for crop shift, drip and recharge. | Year-by-year path (section 7) |
| "Two payers is one payer." | It was, on the first-draft showcase feeder. Now the DISCOM pays at least 30% of its verified gain (₹84,037 a year on the showcase feeder). | DISCOM floor |
| "kWh is not water." | Each pump gets a flow test; efficiency is sanity-checked; ±7% per-pump error is simulated in every result. | Flow-test calculator and plausibility check |
| "2 feeders is a pilot that cannot fail or succeed." | Agreed: 30% power. We recommend 6 + 6 for the paid pilot. | Power analysis drove the pilot design |
| "Dudu barely moves." | A full rollout closes about 10% of Dudu's overdraft vs blocks (3% vs today). Dudu is the hard case; 47 blocks at 100–130% are better fits. | Overdraft share and better-fit blocks shown |
| "Why would a DISCOM pay?" | DF/DSM obligation and charge; it keeps 70% of its verified gain. In FY27 (no charge yet) it still nets ₹1.16 lakh. | FY27 scenario |
| "Data privacy." | Pseudonymous IDs, consent hash, purpose limitation; the ID mapping stays in the state DBT system. | DPDP consent flow in the app |

---

## 14. What we fixed after our own red-team review (December 2026)

| Finding | Fix |
|---|---|
| Demo script, screenshots and form described an older site | All rewritten against the current console |
| A simulated peak-relief number was labelled "Verified" in the console | Relabelled "Simulated" everywhere; no simulated number carries a verified label |
| Money figures did not add up across documents | Every figure labelled by feeder (median or showcase) and period (full year or one season); the state cost is built line by line (section 10) |
| "No external dependency" (fonts load from Google), "open API" (not hosted), "tests in CI" (no CI), "offline-first Android app" (browser preview) | Wording corrected; CI added (GitHub Actions runs the tests on every push) |
| Headline only against an assumed future | "vs today" shown next to every water number; rebound sensitivity |
| Peak relief against today | Stated first; lead changed to water-safe flexibility; peak-aware DISCOM run |
| Glide path fails in year 3 | Year-by-year path; scheduling as a two-year entry product |
| One payer on the showcase feeder | DISCOM pays at least 30% of its verified gain |
| Saving rests on assumed over-irrigation | Stress rows and a go/no-go rule |
| Circular accuracy test | Hostile turn-based test added and reported |
| Inflators earned more than honest farmers | Flag and cap tightened; inflators now earn less |
| Weak sources (16–39% rebound, RERC) | 16–39% now cited as a Kleinman Center commentary with the contrary IWMI evidence; RERC cited to the gazette text |
| Red-team arithmetic on Dudu's overdraft (stated 1%) | Recomputed: about 10% vs blocks and 3% vs today |
| No user conversations | Not yet done; stated, with a plan (section 12) |

---

## 15. Broader impact

- **Water.** At 1,000 feeders, 14.9 crore m³ a year stays in over-exploited aquifers compared with daytime blocks alone (4.8 crore m³ compared with today). That protects drinking-water wells that share the same aquifers.
- **Grid and climate.** Water-safe flexible demand toward RERC targets; more solar used at noon; 151 t CO₂ a year avoided per feeder vs today (median).
- **Farmers.** ₹4,000–10,000 a year in new cash for members, paid by DBT, with no supply cut. Daytime irrigation is also safer than night pumping (snakebite, cold, accidents).
- **Jobs.** One trained Jal Sathi per about 100 pumps, ideally women from self-help groups.
- **Replicability.** Any state moving farm feeders to daytime solar can use it: Maharashtra (Mukhyamantri Saur Krishi Vahini), Gujarat (Kisan Suryoday), Punjab, Haryana, Madhya Pradesh, Karnataka. The engine needs only the GWRA block row, weather and feeder data, all of which already exist.
- **SDGs.** 6 (water), 7 (clean energy), 2 (food), 13 (climate).

### 15.1 If it is done: who benefits, and how much

| Who | Benefit | Size (median feeder, full year, unless stated) |
|---|---|---|
| **Member farmer** | New cash income by DBT, no supply cut, daytime irrigation instead of night pumping, protection of the well they depend on | ₹7,495 a year (₹4,123–9,985), about 10% of a season's wheat revenue |
| **Village** | Aquifer decline slows; drinking-water wells protected; a visible water budget; local jobs (Jal Sathi) | Stage of extraction 4–17 points lower than with daytime blocks alone (e.g. Bhojpura 145% → 129%) |
| **DISCOM** | Water-safe flexibility toward RERC targets, lower purchase cost; keeps 70% of its verified gain | ₹1.85 lakh a year net |
| **State government** | Measured water at a known price; a payment system that later serves crop shift, drip and recharge | ₹4.44 per m³ vs blocks, ₹14.86 vs today |
| **Environment** | Water left in over-exploited aquifers; more noon solar used | 1.49 lakh m³ vs blocks (0.48 lakh vs today) and 151 t CO₂ a year per feeder |
| **At 1,000 feeders** | One district-scale programme | 14.9 crore m³ of water a year vs blocks, 64,000 farmers paid |

---

## 16. Next steps

| When | Step |
|---|---|
| Now | Five farmer calls, one DISCOM engineer, one groundwater officer (section 12) |
| Month 0–1 | Share the prototype with JVVNL's DF/DSM cell and the Rajasthan Ground Water Department; agree data access for 4 feeders, in Dudu and in one block at 100–130% |
| Month 1–2 | Pick 2 + 2 matched feeders; gram sabha meetings; recruit and train Jal Sathis; install loggers; flow tests |
| Month 2–8 | Shadow season (rabi): fit baselines; measure over-irrigation and rebound; test accuracy against the go/no-go rules; no payments |
| Month 8–9 | Freeze the payment formula; sign the water contract (state) and the flexibility contract with the 30% share (DISCOM) |
| Month 9–15 | Paid pilot on 6 + 6 feeders with independent evaluation |
| Year 2+ | Scale to a district; move year-3 villages to crop shift, drip and recharge on the same system; integrate Bhashini, PM-KUSUM RMS, AgriStack and PFMS |

---

## 17. Sources and files

**Data and policy**

- CGWB, *Dynamic Ground Water Resources of Rajasthan (as on 31 March 2023)*, block annexure: https://cgwb.gov.in/cgwbpnm/publication-detail/1293
- CGWB GWRA 2025 state figures (147.11%, 213 of 302) via PIB release
- NASA POWER daily and hourly data: https://power.larc.nasa.gov/
- FAO Irrigation and Drainage Paper 56 (Allen et al. 1998): Penman-Monteith ET0 and crop coefficients
- RERC DF/DSM Regulations 2026, gazette text dated 17 April 2026: https://www.eqmagpro.com/wp-content/uploads/2026/08/Reg165-31-56_compressed.pdf ; RERC order: https://jmkresearch.com/wp-content/uploads/2026/04/rerc_Order-2.pdf ; summary by Prayas (Energy Group): https://energy.prayaspune.org/our-work/policy-regulatory-engagements/rerc-df-dsm-regulations
- CEA resource adequacy plan for Rajasthan; Rajasthan peak 19,165 MW (February 2025)
- MMKMUY: ₹1,000 a month (₹12,000 a year) per metered farmer
- MSP 2026-27: wheat ₹2,585, mustard ₹6,200, gram ₹5,875 per quintal
- Rebound evidence:
  - Kleinman Center for Energy Policy, commentary, "Powering farms or draining aquifers?" (16–39% higher withdrawals among Rajasthan solar-pump users): https://kleinmanenergy.upenn.edu/commentary/blog/powering-farms-or-draining-aquifers-solar-irrigation-and-the-hidden-costs-of-clean-energy/
  - IWMI/CGIAR, "Does solar irrigation threaten groundwater sustainability? Evidence from India and Bangladesh": https://www.cgiar.org/research/publication/does-solar-irrigation-threaten-groundwater-sustainability-evidence-from-india-and-bangladesh
- Fishman et al. (2016), Gujarat pay-to-save pilot; TERI and World Bank on Punjab's PBPK

**Costs used for comparison**

- Nagaraj et al., Kolar (Karnataka), cost of rainwater harvesting structures per m³: https://ageconsearch.umn.edu/record/118229/files/4-N-Nagaraj.pdf
- CGWB aquifer management plans, Ramdurg: https://www.cgwb.gov.in/sites/default/files/2022-10/ramdurg_corrected_feb2016_2.pdf ; Dharmapuri: https://cgwb.gov.in/sites/default/files/2022-10/dharmapuri_district_4_indur_final.pdf

**Software patterns referenced for the console**

- Oracle DERMS, demand response event journey: https://docs.oracle.com/en/industries/utilities/cloud-integrations/264/cpmcs-derms-user-guide/CPMCS-DERMS-USER-GUIDE/DERMS_User_Guide_User_Operations.5.3.html
- EnergyHub, demand response: https://www.energyhub.com/edge-derms-platform/vpp-strategies/demand-response
- AutoGrid Flex at National Grid: https://www.renewableenergyworld.com/?p=8079832574

**Schneider Electric**

- Altivar Solar ATV320: https://www.se.com/za/en/product-range/247470166-altivar-solar
- EcoStruxure ADMS (India): https://se.com/in/en/work/solutions/for-business/electric-utilities/advanced-distribution-management-system-adms
- DistribuElec 2024 launch: https://www.pv-magazine-india.com/press-releases/schneider-electric-showcases-innovative-electricity-4-0-solutions-at-distribuelec-2024/

**Files in the repository**

- `results/r2_results.json`: every number in this document
- `analysis/generate_results.cjs`: builds it (`npm run results`)
- `docs/DATA.md`, `docs/ASSUMPTIONS.md`: provenance and assumptions
- `results/dbt_settlement_sample.csv`: sample payment file
- `data/sample/pump_logs_sample.csv`: ingest format
