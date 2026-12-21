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
