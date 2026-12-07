---
name: Neer-Urja operator console
description: Tomorrow's farm pumping, set and read like a railway timetable.
colors:
  loco: "#14213d"
  loco-2: "#1c2c4f"
  loco-3: "#2a3b62"
  loco-ink: "#c7cfe0"
  loco-dim: "#8592ae"
  board: "#f2c200"
  board-ink: "#14213d"
  board-pale: "#fff4c2"
  board-wash: "#fffbe8"
  water: "#0b6e8a"
  water-2: "#d7ebf0"
  water-deep: "#085066"
  peak: "#c4400b"
  peak-2: "#fde6db"
  solar: "#fff3c4"
  solar-ink: "#8a6a00"
  ground: "#f3f4f1"
  surface: "#ffffff"
  line: "#dfe2dc"
  line-2: "#eceee9"
  ink: "#14213d"
  ink-2: "#48526a"
  ink-3: "#6b7387"
  ok: "#276a43"
  ok-2: "#e2f1e7"
  bad: "#b42318"
  bad-2: "#fbe4e1"
  warn: "#9a4507"
  warn-2: "#fdf0dc"
  off-schedule: "#9aa6bf"
  series-today: "#9aa3b5"
  series-blocks: "#5b6478"
typography:
  headline:
    fontFamily: "Archivo, 'Noto Sans Devanagari', system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 720
    lineHeight: 1.2
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 90"
  figure:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "27px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.01em"
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 78"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 680
    lineHeight: 1.3
  body:
    fontFamily: "Archivo, 'Noto Sans Devanagari', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "'tnum'"
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "0.05em"
  hour-numeral:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 70"
  mono:
    fontFamily: "ui-monospace, 'Cascadia Mono', Consolas, monospace"
    fontSize: "12px"
    lineHeight: 1.5
rounded:
  tag: "3px"
  sm: "8px"
  md: "12px"
  step: "10px"
  modal: "14px"
  pill: "11px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "24px"
  page-x: "28px"
components:
  button-primary:
    backgroundColor: "{colors.loco}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "34px"
  button-primary-hover:
    backgroundColor: "{colors.loco-2}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "34px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "34px"
  button-ghost-hover:
    backgroundColor: "{colors.line-2}"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.loco-ink}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  nav-item-hover:
    backgroundColor: "{colors.loco-2}"
    textColor: "{colors.surface}"
  nav-item-active:
    backgroundColor: "{colors.board}"
    textColor: "{colors.board-ink}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "34px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "14px 18px 16px"
  prov-real:
    backgroundColor: "{colors.loco}"
    textColor: "{colors.board}"
    rounded: "{rounded.tag}"
    height: "19px"
    padding: "0 6px"
  prov-derived:
    backgroundColor: "{colors.water-2}"
    textColor: "{colors.water-deep}"
    rounded: "{rounded.tag}"
  prov-verified:
    backgroundColor: "{colors.ok-2}"
    textColor: "{colors.ok}"
    rounded: "{rounded.tag}"
  prov-simulated:
    backgroundColor: "#eceef2"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.tag}"
  prov-assumption:
    backgroundColor: "{colors.warn-2}"
    textColor: "{colors.warn}"
    rounded: "{rounded.tag}"
  pill:
    rounded: "{rounded.pill}"
    height: "22px"
    padding: "0 8px"
  timetable-row-changed:
    backgroundColor: "{colors.board-wash}"
  timetable-run:
    backgroundColor: "{colors.water}"
---

# Design System: Neer-Urja operator console

## Overview

**Creative North Star: "Timetable at a Glance"**

The console is an Indian Railways timetable and station nameboard. Villages are rows, the 24 hours are columns, member pump runs are scheduled services. A deep loco-blue sidebar and ink carry the structure; station-board yellow, always with dark text, marks only what is current or what changed. The winter-morning peak is a vermilion hatch, the spare-solar window a pale yellow band, and every scheduled run is water teal.

Density is operational: 14px body, hairline rules, white work surfaces on a cool off-white ground, no decorative cards. Numbers are tabular everywhere and set in condensed Archivo when they are figures; every headline number carries a provenance tag (Real, Derived, Simulated, Verified, Assumption) whose tooltip names its source.

**Key Characteristics:**
- One shared 24-hour column armature across the timetable, the feeder load chart and every hour widget.
- Yellow means "current or changed", never decoration.
- Width axis does the hierarchy: condensed for figures and hour numerals, normal width for UI text.
- Flat surfaces divided by hairlines; elevation only on overlays.
- Provenance tag beside every figure.

## Colors

A two-anchor palette (loco blue, board yellow) over cool neutrals, with three time-of-day signal colors (peak vermilion, solar pale yellow, water teal) and plain status tones.

### Primary
- **Loco Blue** (loco): sidebar, primary button, ink, tooltips, toasts, code blocks, the Real provenance tag. `loco-2` is its hover and divider; `loco-3` a deeper step; `loco-ink` and `loco-dim` are text on the sidebar.
- **Station-Board Yellow** (board): the active nav item, brand mark, changed-row name chip, "open" count tags, focus ring, text selection. Always paired with `board-ink`. `board-wash` lights a whole changed or selected row; `board-pale` backs sun-tone pills.

### Secondary
- **Water Teal** (water): scheduled member runs, the Neer-Urja series in every chart, links, range/checkbox accent, allowance meters, the drop zone. `water-2` and `water-deep` form the Derived tag and water pills.

### Tertiary
- **Peak Vermilion** (peak): the 07–10 peak band label and hour numerals, sidebar count badges, over-allowance meters. `peak-2` is the hatch tint.
- **Solar Band** (solar): the 10–15 spare-solar column fill; `solar-ink` is its label and numeral color.

### Neutral
- **Ground** (ground): page background. **Surface** (surface): cards, strips, drawers.
- **Line / Line-2**: card borders and inner hairlines (row dividers, hour gridlines).
- **Ink / Ink-2 / Ink-3**: primary text, secondary text, labels and captions.
- **Off-schedule Slate** (off-schedule): non-member runs that follow the DISCOM daytime blocks.
- **Series Today / Series Blocks**: comparison lines in charts (today's night rotation; daytime blocks only, dashed).
- **Status**: ok / bad / warn with their `-2` tints, for pills, reasons, validation, the feeder-limit line (bad, dashed).

### Named Rules
**The Board Yellow Rule.** Yellow marks the current selection or something that changed and still needs a look. It always carries dark ink, and a changed timetable row stays lit until the operator acknowledges it.

**The Teal Is Water Rule.** Water teal is reserved for scheduled member pumping and the Neer-Urja result series. Comparison series are slate greys, never a second hue.

## Typography

**Display / UI Font:** Archivo, variable width axis 62–125 and weight 400–800 (Google Fonts), with Noto Sans Devanagari (400, 600) for Hindi and system-ui fallback.
**Mono:** ui-monospace, Cascadia Mono, Consolas, for pump refs and code.

**Character:** One family, two widths. Condensed Archivo reads like timetable print for figures and hour numerals; normal width keeps controls and prose easy. `font-variant-numeric: tabular-nums` is set on body, so every column of numbers aligns.

### Hierarchy
- **Headline** (720, 24px, width 90%): page titles only. Drawer/modal titles step down to 17px/700/92%; How-it-works section heads 19px/700/90%.
- **Figure** (700, 27px, width 78%): KPI values; a unit sits beside in 14px/600 ink-3. Smaller figure blocks use 22px/700/78%.
- **Title** (680, 15px): card headings, with a 12.5px ink-3 subline.
- **Body** (400, 14px, 1.45): UI text; data tables 13.5px; captions 12–12.5px; page and prose paragraphs cap at 78–80ch.
- **Label** (650, 11.5px, uppercase, 0.05em): table headers, timetable column heads, top-bar context keys. Sidebar group heads 11px/650/0.09em.
- **Hour numeral** (700, 11px, width 70%): the 00–23 column heads and chart x-axis.

### Named Rules
**The Width Axis Rule.** Hierarchy for numbers comes from width and weight, not size jumps: figures run at 78–85% width, hour numerals at 70%, text at 100%.

## Layout

- **Shell:** grid of a 248px loco sidebar and a fluid main column. A 56px sticky top bar (translucent white, blurred) holds feeder/season context, sync state, role switcher and avatar. Content pads 22px 28px 48px and caps at 1560px.
- **Rhythm:** 18px is the house gap (between cards, grid columns, KPI strip and page head). Card padding 14px 18px; list rows 7–11px vertical, 18px horizontal; buttons and inputs 34px tall.
- **Overview grid:** main column plus a 360px right rail (attention list, allowance meters); two-up `1fr 1fr` grids elsewhere.
- **KPI strip:** one bordered surface split into 5 (or 4) cells by hairlines, not separate cards.
- **The 24-hour armature:** a shared column template `label | 24 hour columns | result`. Full: `176px repeat(24, minmax(18px, 1fr)) 150px`. Compact: `140px repeat(24, minmax(14px, 1fr)) 96px`. The timetable, the armature-mode hour chart (y-axis in the label column, plot spanning the 24 hours, unit in the result column), the band labels row (PEAK at 07, SPARE SOLAR at 10) and the mini timetables all align on it. Peak is hours 07–09, solar 10–14 everywhere.
- **Responsive:** at 1280px the KPI strip goes to 3 columns and the right rail drops below. At 960px the sidebar becomes an off-canvas drawer behind a menu button with scrim, top context trims, KPIs go 2-up, two-up grids stack, and the timetable switches to fixed 22px hours and scrolls horizontally. At 600px the armature tightens (`150px repeat(24, 24px) 104px` / `124px repeat(24, 20px) 84px`), the hour chart drops the armature for a 40px y-axis, and x-axis labels show every third hour.

## Elevation & Depth

Flat by default. Depth comes from the ground/surface step and 1px hairlines. Shadows appear only on things that float above the page.

### Shadow Vocabulary
- **Tooltip** (`0 6px 18px rgba(20,33,61,.22)`; provenance tip `0 6px 20px rgba(20,33,61,.25)`): chart hover tip and provenance tooltip, both loco-blue fills.
- **Drawer** (`-12px 0 40px rgba(20,33,61,.18)`): right-side detail drawer; the off-canvas nav uses `12px 0 40px rgba(20,33,61,.3)`.
- **Modal** (`0 20px 60px rgba(20,33,61,.3)`) and **Toast** (`0 10px 30px rgba(20,33,61,.3)`).
- **Segment thumb** (`0 1px 2px rgba(20,33,61,.12)`): the selected segment in a segmented control.

### Named Rules
**The Floating-Only Rule.** Cards, strips and tables never cast shadows; only tooltips, drawers, modals, toasts and the selected segment do, all tinted loco blue.

## Shapes

Softly rounded (raised from 8px in round 3 to read friendlier to first-time users). Cards, strips, result tiles, the day track and the TOC bar use 12px; day steps and detail panels 10px; buttons, inputs, nav items, tooltips and toasts 8px; the tour card 14px; provenance tags, count tags and acknowledge boxes 3px; status pills are full capsules (11px). Bar tracks and hour cells are 1–2px. The brand mark and loop icons are 7px rounded tiles of board yellow or loco blue. The peak window is drawn as a 135° hatch (`peak-2` 3px / near-white stripes), never a flat fill.

## Components

### Buttons
- **Shape:** 8px radius, 34px tall, 14px side padding, 13.5px/620 text, icon gap 7px.
- **Primary:** loco blue with white text and a board-yellow icon; hover steps to `loco-2`. One per page head ("Review tomorrow's schedule", "Publish").
- **Secondary:** white with `line` border; hover darkens the border and tints the fill.
- **Ghost:** transparent, ink-2; hover `line-2` fill. Used for pagination and quiet actions.
- **Active / Disabled:** press nudges down 1px; disabled at 45% opacity.
- **Link action:** 13px/600 water teal with a chevron ("Open schedule", "All villages").

### Provenance tags
- **Style:** 19px tall, 3px radius, 11px/700 uppercase, 0.03em. Real = loco blue with yellow text; Derived = water tint; Verified = ok tint; Simulated = grey; Assumption = warn tint.
- **Behavior:** focusable; hover or focus opens a 260px loco-blue tooltip naming the source.

### Pills and count tags
- **Pills:** 22px capsules, 12px/620, tones ok, bad, warn, sun, water, muted, outline. Used for status (Crop-Shift Track, Paid, Rejected).
- **Count tag:** board yellow, uppercase 11px/750, 3px radius ("3 OPEN"). Sidebar count badges are vermilion circles with white numerals.

### Cards / Containers
- **Corner Style:** 12px. **Background:** surface on ground. **Border:** 1px `line`. **Shadow:** a faint resting lift (`0 1px 2px rgba(20,33,61,.05), 0 2px 8px rgba(20,33,61,.04)`).
- **Header:** title + subline left, actions (link, provenance tag) right, 14px 18px 0 padding; body 12px 18px 16px. Lists inside cards run edge to edge with `line-2` row rules.

### KPI strip
One bordered surface, cells divided by `line-2`. Each cell: 12px ink-3 label, condensed figure with unit, then provenance tag and a one-line context.

### Inputs / Fields
- **Style:** 34px, white, 1px `line`, 6px radius, 13.5px text. Labels 12.5px/600 ink-2 above; hints 12px ink-3 below.
- **Focus:** global focus ring is a 2px board-yellow outline plus a 4px loco-blue halo. The table search border turns ink on focus-within.
- **Segmented control:** grey track (#e9ebe6), white raised thumb for the selected option.

### Navigation
- **Sidebar:** loco blue; grouped under uppercase group heads (Operate, Measure & pay, Field). Items 13.5px/500 in `loco-ink`; hover `loco-2` with white text; active is a full board-yellow slab with board ink at 680 weight. Footer note in `loco-dim`.
- **Top bar:** context keys in uppercase ink-3, values in ink; green sync dot with a soft ring; role switcher is a bordered select.
- **Mobile:** off-canvas sidebar with a loco-tinted scrim.

### Data table
Uppercase 11.5px headers on a #fafbf9 band with sort buttons; 42px rows, `line-2` rules, numeric columns right-aligned. Hover tints the row; the selected row takes `board-wash`. Search, filter selects and an "n of m" count sit in a toolbar above; pagination below.

### Timetable (signature)
Rows are villages on the shared armature; each hour cell has a left hairline. Peak columns show the vermilion hatch, solar columns the pale band, and the head row colors those numerals to match. A scheduled run is a water-teal bar inset 8px top and bottom, its opacity scaled to the share of member pumps running. Non-member runs use the slate `off-schedule` bar, thinner. A changed row is washed `board-wash`, its village name sits on a yellow chip, and a small square acknowledge box clears both. Rows expand to pump sub-rows (26px, indented, mono pump refs). The right column states water left this week.

### Hour chart
SVG on the same armature: peak and solar bands as column fills, hour gridlines, a dashed red feeder-limit line with its label, Neer-Urja series in teal at 3px, comparisons in slate (dashed for daytime blocks). Hover shows a loco-blue tooltip naming the hour and band.

### Attention list
Rows with an 8px status dot (peak, board, water), bold title, ink-3 meta, a teal text action and a check to acknowledge. An all-clear state reads in ok green.

### Drawer, modal, toast
Drawer 520px (680px wide) from the right with 18px 20px header, scrolling body and a tinted footer bar for actions. Modal 520px, 10px radius. Toasts are loco blue, bottom right, with a yellow check icon. Motion: 0.18–0.25s with `cubic-bezier(.2,.8,.2,1)`; all animation and transitions switch off under reduced motion.

## Do's and Don'ts

### Do:
- **Do** put every hour-based view on the shared armature (`--cols-full` / `--cols-compact`) so its hours line up with the timetable.
- **Do** mark the peak as the vermilion hatch at 07–10 and spare solar as the pale band at 10–15, in tables, charts and mini timetables alike.
- **Do** pair every headline number with a provenance tag (Real, Derived, Simulated, Verified, Assumption).
- **Do** set figures in condensed Archivo (78–85% width) with tabular numerals.
- **Do** keep changed rows lit in `board-wash` with a yellow name chip until acknowledged.
- **Do** use one primary (loco blue) button per page head.

### Don't:
- **Don't** use board yellow for decoration or with light text.
- **Don't** color comparison series in a second hue; slate greys only, Neer-Urja is teal.
- **Don't** break the KPI strip into separate shadowed cards.
- **Don't** put shadows on cards, tables or strips.
- **Don't** hard-code chart colors that drift from the tokens; use `peak`, `ok` and `water` values.


## Round 3 additions: the operating day

The console is organised around one operating day, in the pattern of DERMS operator tools (programmes, events, settlement).

- **Day track** (Today): six steps on a grid weighted by their hours (`minmax(112px, Nfr)`): 06:00 readings, 07–10 peak, 10–15 solar pumping, 15–18 DISCOM requests, 18:30 publish, 19:00 calls. States: done (ground tint, ok-green label), now (board-wash fill, board border, vermilion time marker inside the step), next (white). The picked step gets a 2px loco ring and opens a detail panel with "Jump clock" and "Open".
- **Live clock**: the real IST time placed on the demo date (Tue 21 Jan 2025), shown as a capsule in the top bar with a pulsing ok dot; a board-yellow dot when the user has jumped the clock.
- **Task list**: round 20px check circles (ok-green when done, struck-through title), a small time tag, one-line "why", and a ghost action button with an arrow.
- **Result tiles**: three tiles, each with the main figure (26px) against DISCOM blocks and a smaller figure (17px) against today's night supply; provenance tag in a ruled footer.
- **Event lifecycle**: Received → Offered → Scheduled → Delivered → Settled, as a five-dot track (ok-green done, board-yellow current). Compact form in tables; full form with an explanation line in the drawer. A five-column explainer strip sits above the events table on desktop.
- **Live stream** (Meter data): rows slide in every few seconds, monospace time and pump ref, OK/Rejected pill, rejection reason in bad red on a warm tint.
- **Page source line**: under every page title, a database glyph and one line saying where the page's numbers come from.
- **Guided tour**: a loco-tinted scrim with a spotlight cut-out ringed in board yellow, and a white 14px card with step count, title, body, progress dots, Skip / Back / Next. Started from the Start here screen. Arrow keys and Escape work.
- **Start here (sign-in)**: full-page, no sidebar. Headline and one paragraph, a loco-blue facts block with board-yellow numbers, five person cards (4px top edge in the person's colour: loco, water, ok-green, brown; the farmer card on board-wash), and a six-step hand-over chain.
- **Guide bar**: sticky to the bottom of the main column, loco blue with a 3px board-yellow top rule. Left: point of view, role, step dots. Middle: step title, then *Why this screen*, *Do* (in white, label in board yellow) and *Then*. Right: Back, a board-yellow Next or Hand over button, and close. Hidden while a drawer, modal or tour is open; the top-bar Guide button toggles it.
