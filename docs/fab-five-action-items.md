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

## 2026-12-21 — Full-App 8-Member Review (Bundles 1 & 2, branch `feat/bundle1-ux-nav-and-naming`)

Full-app review across all 8 panel members (Biblical / Pastoral SME, UX Designer, Product / Everyday Reader, Pastor / Small-Group Leader, Ethical Subscription Strategist, Workflow Expert, Educational Expert, Older / Less Tech-Savvy Reader).

| # | Reviewer | Point | Status | Notes |
|---|----------|-------|--------|-------|
| A1 | UX Designer | Big-screen / widescreen multi-column layout overhaul for Home, Book hubs, Reading Plans, and Chapter Reader to minimize vertical scrolling on widescreen and ultra-wide monitors. | decided | Implemented in Bundle 2 (`bundle2-bigscreen.css`, `ChapterSideRails.tsx`): 3-rail dashboard on both full and text-only chapters (`>= 1200px` / `>= 1680px`) with sticky Chapters + scene outline left rail, 65–75ch center Scripture column, Pictures & Notes / Study & Overview right rail, and one-click Focus view toggle. |
| A2 | UX Designer & Workflow Expert | Big-screen side-anchored study panels and wider content grids on Scene, Subject, Quizzes, and My Album pages. | decided | Implemented in Bundle 2 (`MeetJesusShowcase.tsx`, `FeelingFinder.tsx`): side-by-side 2-column splits on `/meet-jesus` (1.00 screen at 3440px, 1.26 at 1440px) and `/on-your-mind` (1.00 screen at 3440px, 1.30 at 1440px, keeping 988/911 >= 44x44px). |
| A3 | Educational Expert | Big-screen timeline and study-flow density improvements for side-by-side comprehension. | decided | Implemented in Bundle 2 (`QuizzesHubList.tsx`, `/topics/[slug]/page.tsx`, `bundle2-bigscreen.css`): multi-column Quizzes (5 cols at 1440px, 6–8 cols at >=1680px; 1.78 screens ultra-wide), multi-column Timeline eras (3–5 cols; 2.44 screens ultra-wide), and 3-rail Subject pages (1.00 screen on `/topics/grace` ultra-wide, down from 28.4 screens). |
| A4 | Older / Less Tech-Savvy Reader | Widescreen typography, clear section hierarchy, and calm spacing without long single-column stacks. | decided | Implemented in Bundle 2 (`OtBookSynopses.tsx`, `NtBookSynopses.tsx`, `PlanList.tsx`, `bundle2-bigscreen.css`): Home auto-opens all 66 books in multi-column OT/NT grids at `>= 1200px` (3100px wide), Plans uses a 2-column split with multi-column day-by-day schedule (1.70 screens ultra-wide), and Maps uses a 4–6 column book grid (6.82 screens ultra-wide) with 0 horizontal overflow and 0 phone regressions. |
| A5 | UX Designer & Older / Less Tech-Savvy Reader | Phone text-only chapters (e.g. Romans 8, Psalm 119) had a fixed 81px Previous/Next bar covering Scripture on load because `main` bottom padding was only 20px. | decided | Implemented in Bundle 1: static Previous/Next bar on text-only chapters plus safe-area bottom padding on `main` and `.footer`. |
| A6 | UX Designer & Product / Everyday Reader | On `390x844` phone, the chapter reader text box was only 379px tall (45%) because the header took 2 rows (146px). | decided | Implemented in Bundle 1: compact single-row chapter topbar on phone giving Scripture significantly more vertical breathing room. |
| A7 | Workflow Expert | Header falsely marked "Home" as `aria-current="page"` on books, chapters, plans, quizzes, timeline, and progress. | decided | Implemented in Bundle 1: `navSectionForPath` only highlights Home on `/` and My Album on `/collection`. |
| A8 | Older / Less Tech-Savvy Reader & Product / Everyday Reader | Show an unmistakable "Books" button consistently in the header on Maps, Plans, Quizzes, Timeline, My Album, Meet Jesus, and Progress; label phone Search clearly; add a Maps entry point on Home. | decided | Implemented in Bundle 1 across `WalkingThrough.tsx`, `bundle1-ux.css`, and `HomeQuickLinks.tsx`. |
| A9 | Workflow Expert & Older / Less Tech-Savvy Reader | Remove duplicate Back links and redundant breadcrumbs on Meet Jesus, What's on your mind, Quizzes, and Meet Jesus scenes; fix Meet Jesus scenes loading scrolled down (`scrollY: 746`) past the top Back button. | decided | Implemented in Bundle 1: removed duplicate Back links/breadcrumb and autoplay `scrollIntoView` jump. |
| A10 | Workflow Expert | Scene bottom Back links opened from Home painted strip hardcoded "Back to Jesus playlist" instead of honoring `?from=`; Subject pages opened from search hardcoded "Back to Home". | decided | Implemented in Bundle 1: `HomePaintingStrip` passes `?from=%2F`, `SceneBottomLinks` and `TopicBottomBack` honor `?from=`. |
| A11 | UX Designer & Product / Everyday Reader | On phone scene pages while audio is playing, floating Back and floating Audio player overlapped verse text and "Why it matters". | decided | Implemented in Bundle 1: added bottom safe clearance, compact floating Back width when audio plays, and clean vertical lifting. |
| A12 | Workflow Expert | After VOTD -> Read in context on phone, floating "Back to Home" overlapped footer text 3px above the fixed Previous/Next bar. | decided | Implemented in Bundle 1: eliminated collision via static text-only Prev/Next and generous footer bottom padding. |
| A13 | Older / Less Tech-Savvy Reader & UX Designer | Tap targets >= 44x44px for 988/911 crisis links, reading plan day links, audio speed chips, book-hub verse links, and Home book names. | decided | Implemented in Bundle 1 in `bundle1-ux.css`. |
| A14 | Older / Less Tech-Savvy Reader | Active "Feelings" tab contrast was 4.49:1 (below 4.5:1 WCAG AA). | decided | Implemented in Bundle 1: deep teal `#274f4c` + cream `#fbf4e1` (8.3:1 light; 9.5:1 night). |
| A15 | Product / Everyday Reader & Workflow Expert | In word search, enable Go and make pressing Enter open the top search result instead of staying disabled. | decided | Implemented in Bundle 1 in `VerseJump.tsx`. |
| A16 | Product / Everyday Reader | Reduce 3-tap friction to reach a book from Home on phone. | decided | Implemented in Bundle 1: added direct "Choose a book" quick-link button on Home opening the book picker in 1 tap. |
| A17 | UX Designer | Remove unnecessary nested scroll boxes on desktop scene text and Bible-in-a-Year day list so content flows naturally. | decided | Implemented in Bundle 1 in `bundle1-ux.css`. |
| A18 | Product / Everyday Reader & Educational Expert | Add jump chips / collapsed groups on long phone lists (Maps, My Album, Quizzes) and make My Album open with shelves collapsed by default. | decided | Implemented in Bundle 1 across `albumShelves.ts`, `MapsStandalone.tsx`, and `QuizzesHubList.tsx`. |
| A19 | Ethical Subscription Strategist | All navigation, accessibility, naming, and ease-of-use improvements remain 100% Free for every reader. | decided | Confirmed 100% Free with zero gating. |
| A20 | Biblical / Pastoral SME & Pastor / Small-Group Leader | Standardize all 66 book names (including Song of Solomon across lists, timeline, headers, quizzes, plans, and search aliases for Song of Songs / Canticles) and ensure natural "Walking through..." header phrasing. | decided | Implemented in Bundle 1 with a Vitest test enforcing all-66-book naming consistency. |

### Interactive Dashboard Redesign (Dec 21, 2026 — 8-Member Panel Critique B1–B12)

| ID | Raised by | Item | Status | Notes |
|---|---|---|---|---|
| B1 | UX Designer & Older / Less Tech-Savvy Reader | Fix phone (390×844) Genesis 1 layout bug where Scripture squeezed into the right half and audio speed chips collided over the Listen bar; remove fixed 60px inline scene heading clip. | done (preview) | Implemented in Phase 1 (`636ee899`) in `dashboard-redesign.css`. |
| B2 | UX Designer & Product / Everyday Reader | Dock a clean Audio Bar in the Chapter Reader with zero control collisions across phone, desktop, and ultra-wide. | done (preview) | Implemented in Phase 1 (`636ee899`) across `ChapterStudyWorkspace.tsx` and `dashboard-redesign.css`. |
| B3 | All 8 Reviewers | Replace static outbound side-rail links in the Chapter Reader with one live synchronized 5-tab Companion Panel (`Art`, `Map`, `People`, `History`, `Quiz`) that updates in place (with slide-up sheet on phone) for both audio and text-only books. | done (preview) | Implemented in Phase 1 (`636ee899`) via `ChapterStudyContext.tsx`, `ChapterStudyWorkspace.tsx`, and `chapterStudyData.ts`. |
| B4 | Product / Everyday Reader & Workflow Expert | Transform Home from a static 6-button row and 66-book wall into a live Daily Command Center (Continue Reading / today's plan progress, interactive painted-story switcher, searchable Book & Feeling launcher) and fix 1440×900 card collisions. | done (preview) | Implemented in Phase 1 (`636ee899`) via `HomeCommandCenter.tsx` and `HomeStoryFocus.tsx`. |
| B5 | UX Designer & Educational Expert | Convert `/maps` from a 64-pill text directory into a live master-detail Map Workspace with searchable book/journey rail and a live interactive map visible immediately on load obeying Barry's Map Standard (always-visible place pills, legend below map, pre-selected place, Prev/counter/Next at top of legend card). | done (preview) | Implemented in Phase 2 in `src/app/maps/MapsStandalone.tsx`. |
| B6 | Educational Expert & Product / Everyday Reader | Convert `/quizzes` from an 8-column `Not taken yet` spreadsheet into a live master-detail Quiz Workspace with searchable book/score rail and an interactive live quiz runner with instant Scripture feedback right in place. | done (preview) | Implemented in Phase 2 in `src/components/quizzes/QuizzesWorkspace.tsx` and `src/app/quizzes/page.tsx`. |
| B7 | Biblical / Pastoral SME, Educational Expert & Workflow Expert | Convert `/timeline` into an interactive era-rail master-detail workspace (era art, books/scenes, maps, and verified `In History` context) and convert `/topics` / `/topics/[slug]` into a 3-pane Subject Guide workspace with live full-chapter context reader in-pane (no repeated `Open in Emmaus` buttons; strict topical branding & 988/911 crisis rules). | done (preview) | Implemented in Phase 2 across `TimelineWorkspaceShell.tsx`, `BibleTimelineView.tsx`, `SubjectGuideWorkspace.tsx`, `/api/chapter-context`, `/topics/page.tsx`, and `/topics/[slug]/page.tsx`. |
| B8 | Biblical / Pastoral SME & Older / Less Tech-Savvy Reader | Calm down bright royal-blue quote styling and visual inline circle icons inside chapter Scripture to preserve a warm, reverent reading feel while keeping screen-reader speaker cues intact. | done (preview) | Implemented in Phase 1 (`636ee899`) in `dashboard-redesign.css` and `JesusMark.tsx`. |
| B9 | UX Designer | Fix ultra-wide (3440×1440) proportion discipline: keep Back buttons `width: fit-content`, prevent banners and cards from stretching 3,000px across, and keep Focus view cleanly anchored. | done (preview) | Implemented in Phase 1 & Phase 2 in `dashboard-redesign.css`. |
| B10 | Older / Less Tech-Savvy Reader & UX Designer | Ensure compact mobile pickers and >= 44×44px tap targets on all workspace controls, crisis links (988/911), and navigation buttons. | done (preview) | Implemented across Phase 1 & Phase 2. |
| B11 | Biblical / Pastoral SME | Enforce the Narrator rule (never show `char-narrator` in People/Cast lists or character cards) and preserve verified `In History` labels (never "Proof"). | done (preview) | Enforced in `chapterStudyData.ts`, `TimelineWorkspaceShell.tsx`, and unit tests. |
| B12 | Ethical Subscription Strategist | Keep the entire Interactive Dashboard redesign (Chapter Study Dashboard, Home Command Center, and master-detail Maps, Quizzes, Timeline, and Subject Guide) 100% Free for every reader. | decided | Confirmed 100% Free with zero gating. |
