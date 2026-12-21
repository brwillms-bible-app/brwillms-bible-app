# Fab Five master action-item list

Every point raised by the Fab Five review panel (Biblical / Pastoral SME, UX Designer, Product / Everyday Reader,
Pastor / Small-Group Leader, Ethical Subscription Strategist) is logged here with a status so nothing gets dropped.

Status values: **in progress**, **decided**, **open for review**.

## 2026-12-20 — Maps stepping order and legend review (Maps standard v5, branch `fix-map-pill-connectors`)

| # | Reviewer | Point | Status | Notes |
|---|----------|-------|--------|-------|
| M1 | UX Designer | Next / Prev steps down the left column top-to-bottom, then down the right column top-to-bottom, matching the visual pill layout. | decided | Implemented in v5: order is read from the pills' actual on-screen positions (`visualStepOrder`). |
| M2 | UX Designer | Start `1 / N` at the top-left stop on load and whenever a filter chip changes. | decided | Implemented in v5; the automatic default follows the layout if it settles differently, until the reader taps, steps, or closes. |
| M3 | UX Designer | On wide / uncrowded maps without side columns, use the same rule: left half top-to-bottom, then right half top-to-bottom (y ascending, x ascending on ties). | decided | Implemented in v5 with one rule for every map. |
| M4 | Product / Everyday Reader | Use the consistent stepping rule everywhere (every map, every filter). | decided | Implemented in v5 across every `MapCanvas` map and filter chip. |
| M5 | Product / Everyday Reader | Highlight the selected place's leader line in gold so the gold pill and gold-halo pin are linked at a glance. | decided | Implemented in v5: gold, 3px, drawn above unselected lines. |
| M6 | Biblical / Pastoral SME & Pastor / Small-Group Leader | Optional biblical story-order toggle/mode on named journey filters (for example Abraham's journey in story order). | open for review | Future polish; the default stays the visual left-then-right order. |
| M7 | Ethical Subscription Strategist | All map navigation, stepping, and legend details stay 100% Free. | decided | No map navigation or legend detail is gated. |
| M8 | Barry (iPhone test of v4) | Some pills felt too close to others. | decided | Implemented in v5: edge-column pills spread evenly with at least an 8px gap, phone map height 300 → 336px, columns balanced by count. |
| M9 | v4 preview check | The arrow on "Read The Covenant at Mizpah →" could wrap alone. | decided | Implemented in v5: last word and arrow kept together in a nowrap span. |

## 2026-12-20 — Maps v5 iPhone check: Prev / Next controls moved (Maps standard v6)

| # | Reviewer | Point | Status | Notes |
|---|----------|-------|--------|-------|
| M10 | Barry (iPhone test of v5) | "The controls move up and down the page and on some maps I have to scroll down to access them." Fix: put the `← Prev \| 1 / N \| Next →` bar at the TOP of the legend card directly below the map, with zero vertical jump between stops, reachable without scrolling. | decided | Implemented in v6: the bar is the first row of the detail card (selected and empty states), with a subtle divider below it. On 390px phones the bar's bottom sits at about 618px on maps with filter chips and about 562px on Egypt, with 0px drift across every stop. |

## 2026-12-21 — Ultra-wide & widescreen Maps side-anchored layout + active Map Dashboard (branch `fix-ultrawide-maps`)

Barry: maps on his ultra-wide monitor were stretched into a skinny ribbon, and button text looked tiny inside large buttons. Follow-up: "These should be smaller in a more normal aspect ratio and pop into a map dashboard when active."

| # | Reviewer | Point | Status | Notes |
|---|----------|-------|--------|-------|
| U1 | UX Designer | Inline map in a normal aspect ratio, with the information that sat below the map anchored on the sides; an unmistakable Map Dashboard trigger; Esc + Close/Back returning to the exact scroll position; no accidental pill-tap hijack; Prev/Next bar pinned at the top of the detail card; enlarged button text. | in progress | Implemented on preview: 2 columns at 1200–1679px, 3 columns at 1680px and up, "Open Map Dashboard" button plus click on empty map preview (pills, pins, zoom controls excluded), Esc / backdrop / Close, scroll restored. Awaiting Barry's preview check. |
| U2 | Biblical / Pastoral SME | Tighter biblical geography framing; Scripture story links and In History notes visible in the side rail inside the Map Dashboard. | in progress | Normal aspect ratios (16:10 / 4:3 inline, 3:2 dashboard) replace the Spain-to-China ribbon; story links and In History sit in the right rail. Framing of the wide Genesis overview (Ur to Egypt) to review on preview. |
| U3 | Product / Everyday Reader | Inline card stays useful at a glance with the pre-selected signature place; phone Maps v7 untouched. | in progress | Inline card keeps the selected place detail beside the map. All new layout rules are inside min-width: 1200px; phone 390x844 checked: nav bar bottom 618px, 0px drift, 0 pill overlaps. |
| U4 | Pastor / Small-Group Leader | Left/Right arrow-key stepping inside the Map Dashboard. | in progress | Implemented: arrow keys press the dashboard's Prev / Next buttons. |
| U5 | Pastor / Small-Group Leader | Optional Presentation / Hide-sidebars toggle. | open for review | Not built; future option for teaching on a big screen. |
| U6 | Ethical Subscription Strategist | Keep the Map Dashboard and larger buttons 100% Free. | decided | No gating added. |
| U7 | Ethical Subscription Strategist | Future Pro/Church teaching slide/handout export or saved leader pins. | open for review | Future idea only. |

## 2026-12-21 — Map framing on wide screens + high-contrast Back buttons (branch `fix-ultrawide-maps`)

Barry asked of the ultra-wide Map Dashboard: "Should it be that zoomed out as a default?" and later: "Also the back button is the same color as the background and that might make it hard to see."
Review panel now has 8 members: Biblical / Pastoral SME, UX Designer, Product / Everyday Reader, Pastor / Small-Group Leader, Ethical Subscription Strategist, Workflow Expert, Educational Expert, Older / Less Tech-Savvy Reader.

| # | Reviewer | Point | Status | Notes |
|---|----------|-------|--------|-------|
| U8 | Barry | Genesis overview was zoomed out on wide screens and in the Map Dashboard (pins filled only ~15–26% of the frame). | in progress | On viewports >= 1200px, region overviews now fit their places and routes (max zoom 8) and re-fit after the dashboard opens or closes unless the reader panned or zoomed. Phone framing unchanged. |
| U9 | Older / Less Tech-Savvy Reader | Floating Back button and "Close map dashboard" blended into the parchment background. | in progress | Deep teal fill (#274f4c) with cream text (#fbf4e1), contrast 8.3:1; night mode uses light teal (#8fd0c9) with dark ink (9.5:1). |
| U10 | Workflow Expert | Closing the dashboard or using Back must return to the exact previous spot without hunting for the button. | in progress | Scroll position is restored on close; Back is now easy to spot. |
| U11 | Educational Expert | A closer default framing helps learners see the journey from Egypt to Canaan to Haran and Ur as one connected route. | in progress | Covered by the wide-screen re-fit. |
| U12 | UX Designer | Tighten the gap between the left rail and the centered inline map on ultra-wide. | in progress | Columns now size to the map and center as a group, 20px gaps (measured 20px). |
