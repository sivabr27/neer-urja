# Assumption register (Round 2)

Round 1's full register, with sources and ranges, is in `ASSUMPTIONS_R1.md` and still applies unless changed here.
"Tested" lists the stress scenario or test that varies the assumption.

## Changed or added in Round 2

| Assumption | Value | Why | Tested |
|---|---|---|---|
| Crop water need | From real weather (FAO-56), not R1's ranges | Real data available | R1 vs R2 comparison; heatwave +4 °C |
| Share of farms with a summer (zaid) crop | 15% (R1: 50%) | National zaid area ≈ 60 lakh ha vs ≈ 650 lakh ha rabi (<10%); +5 points for fodder near Jaipur | 10%, 25%, 50% scenarios |
| Recharge | Scaled so the model reproduces Dudu's 148.63% stage today | Calibration to CGWB | Recharge −25% scenario |
| Planner water tolerance | May give up ≤10% of the best water saving to pay members more | Enrolment depends on income | Test: never pays members less, water within 10% |
| Shadow-season baseline model | weekly kWh = a + b × weekly crop need, slopes pooled to the village | Standard weather-normalised M&V (IPMVP Option C) | Accuracy vs ASHRAE G14 over 50 seasons |
| Meter-data noise | daily noise 18%, village shock 5%, feeder shock 5%, region shock 6%, outage days 4%, logger gaps 3% | Conservative for GSM loggers | 50 seeds |
| Flow-test error | 7% SD per pump | IWMI field factors vary 4.7–9.4 m³/kWh; a flow test narrows it | In every M&V run |
| Compliance | 90% of member-weeks on schedule | Opt-out allowed | 60–100% slider; 80% scenario |
| Baseline inflators | 15% of members pump +25% in the shadow season | Adversarial | Inflation test; 50% inflators at +50% in tests |
| Inflation screen | Flag above 1.2× village median intensity (method-adjusted), cap at 1.1× | Balance catch rate vs false flags | 48% caught, 1.4% false flags |
| Settlement | 80% weekly advance; season-end true-up to point estimate − 1 SE | Farmers need cash weekly; the state needs a conservative total | 86% of true value paid (P10–P90 64–123%) |
| Control feeders | 1 per treated feeder, 60 control pumps metered per feeder | Difference-in-differences | Power analysis |
| Pilot unit costs | Logger + starter ₹6,000; flow test ₹400; Jal Sathi ₹7,000/month; field ops ₹40,000/month per 2 feeders; evaluation ₹1.5 lakh (2+2) or ₹4 lakh (6+6) | Our estimate for a GSM logger with starter; to be replaced by quotes in month 1 | Costs scale linearly |
| Programme margin | 10% on operations + ₹150 per member pump per year platform fee | Operator revenue | In state cost per member |
| Logger life | 7 years at 10% discount rate | Electronics in field conditions | — |

## Unchanged from Round 1 (main ones)

Feeder of 240 pumps in 12 villages; 40% of the unit's pumps off this feeder; over-pumping 1.2–1.55× crop need; storage on 35% of farms; daytime rebound +8%; IVR and keypress response 95%; 92% controllers online; DISCOM keeps ≥20% of its gain; state ceiling ₹12,000 per member; allowance glide 140% → 100% over 5 years; κ ≥ 1.10 to join.

## Known limits

- Farmer behaviour (enrolment, compliance, rebound) is modelled, not observed.
- Pump-level baselines are tested on simulated logs; real logs may be noisier. The shadow season's go/no-go rules exist for this.
- The 07:00–10:00 peak window is assumed from the CEA statement that the peak is on winter mornings.
- RERC's detailed measurement rules for DF/DSM could not be read; our M&V follows ASHRAE/IPMVP practice.
- Whether the state would redirect part of MMKMUY is unconfirmed; the state cost is shown as new spending.
