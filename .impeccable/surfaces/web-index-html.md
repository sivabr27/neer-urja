---
version: 1
slug: "web-index-html"
primary_target: "web/index.html"
related_targets: []
---

# Surface: Neer-Urja operator console (web/index.html → built index.html)

Scope: the whole operator console (all pages in web/src/pages). Mode: Operate.
Audience: Neer-Urja programme operator (primary); DISCOM DF/DSM cell, state groundwater dept, Jal Sathi via role switcher. Pitch audience: a company/DISCOM evaluating the product.
Job: publish tomorrow's schedule, answer flex requests, watch allowances, ingest and validate meter data, verify savings, sign settlements and the DBT file.
Constraints: real CGWB/NASA data, simulated feeders/farmers labelled; React + Vite static build; field phones kept as a preview page; architecture lives only on How it works.

## Direction contract

THESIS: Tomorrow's pumping is a railway timetable: villages are rows, hours are columns, member runs are scheduled services. Refuses the category default of white KPI cards over a generic line chart.

OWN-WORLD: Indian Railways "Trains at a Glance" and the black-on-yellow station nameboard. Deep loco-blue (#14213d) sidebar and ink; station-board yellow (#f2c200) for current selection, now/changed states and the brand mark, always with dark text; cool off-white ground (#f5f6f3) with white work surfaces; water teal (#0b6e8a) for member runs and Neer-Urja series; vermilion (#d9480f) hatch for the 07–10 peak; pale yellow for the spare-solar window. Archivo (width axis): condensed for timetable headers, hour numerals and KPIs with tabular figures; normal width for UI text. Hairline rules, 6–8 px radii, no shadows beyond one drawer elevation.

STORY: The operator sees in one glance which villages pump when tomorrow, what changed, and what needs attention; acts (publish, respond to a flex request, fix rejected rows, sign the weekly advance); trusts every number because its provenance tag opens the source.

FIRST VIEWPORT: Left loco-blue sidebar with grouped nav and yellow active item; top bar with feeder/season context, sync state and role switcher; page head with primary action "Review tomorrow's schedule"; five-KPI strip with provenance tags; below, left two-thirds: the timetable (villages × 24 hour columns, peak hatch, solar band, changed rows lit yellow) and the feeder load chart on the same hour columns; right third: Needs attention list with acknowledge, village allowance meters.

FORM: own grounded list position 3 of 7 (Indian Railways timetable), assigned by the roll; seed:23bb98c4e66bef64. Raises: changed rows hold yellow until acknowledged (gate board); one shared 24-hour armature (Crouwel grid); every number paired with its proof tag (monochrome marketing); scenarios on one fixed scale (botanical folio); villages carry fixed furniture everywhere (character catalog); rows update in place (split-flap).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
