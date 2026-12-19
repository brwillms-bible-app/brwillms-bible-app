# Product Feature Definition of Done

The standard for calling an Emmaus product feature ready, and the workflow that gets a feature there. Product features are the parts of the app that sit around the books: guided onboarding, the "What's on your mind today?" feeling-finder, the 988/911 crisis handler, the "Learn about Jesus" intro, search, and the daily reading habit loop. Like a book, a product feature is done only when every item below is met and its row in the per-feature sign-off ledger is current. Anything still open goes on that feature's gap list.

This page is the product counterpart to `docs/book-definition-of-done.md`. The Production Release Checklist in that file includes a **First-Visit & Product Experience Gate** that points back here, so no UI change ships that breaks the first-60-seconds experience.

## The standard

1. **Scope & user-journey spec**
   - The feature has a written spec: who it is for, the entry points, each step of the journey, the exit points into scenes, books, plans or search, and what "done" looks like for the reader.
   - The spec includes the **30-second first-visit test**: a first-time visitor on a phone can tell within 30 seconds what Emmaus is and what to do next, without reading instructions.
   - Agreed product decisions Barry has made on calls or in chat are recorded in the spec (for example, both 988 and 911 in the crisis handler).

2. **Automated verification**
   - Unit and component tests cover the feature's behavior, including its empty, first-visit and error states.
   - The Vitest suite is green and `next build` exits 0 with zero errors.

3. **Biblical, historical & pastoral tone review**
   - Every Scripture reference and quote is exact BSB, with the correct verse reference, and passages are shown **in context** (a short lead-in or the surrounding scene), not as isolated one-liners.
   - No Scripture fortune-cookie framing: no upbeat one-liner slapped on grief, anger, doubt or loss.
   - Honest lament, grief, doubt, exhaustion and anger are included where the feature touches feelings, with passages that meet the reader where they are.
   - Historical and cultural notes match the biblical and historical accuracy standard used for books (`docs/book-definition-of-done.md`, item 9, including the approved open-licensed reference sources in `docs/reference-datasets.md`).
   - **"In History" notes (quiet confidence layer):** Outside historical witnesses and archaeology (for example, Tacitus, Josephus *Antiquities* 20.200, Pliny the Younger, the Pilate Stone, Pool of Siloam, or the Tel Dan Stele) are labeled **"In History"**—never **"Proof"**—styled like a quiet museum plaque (1–2 sentences plus fine-print source), and tucked inside **Explore this scene**, **person profiles**, and **map place notes** (the book overview's **Go Deeper** may link to them; never place them on Home or first-visit onboarding). Every note states the author or find, its date, what it says, and its limits (use *confirms* or *fits with*, never *proves the Bible*, and mark disputed sources such as the *Testimonium Flavianum* additions as disputed).
   - Tone is warm, plain and respectful of newcomers who may know little about the Bible.

4. **Crisis-safety check** (required for any free-text or emotional input, such as "What's on your mind today?")
   - Verified automated tests confirm that crisis terms (`suicidal`, `suicide`, `kill myself`, `hopeless`, `self-harm`, `hurt myself`, `end it`, emergency terms, and close variants or misspellings) surface a gentle, prominent human-support note.
   - The note shows **both 988 (US Suicide & Crisis Lifeline)** and **911 (US Emergency)**, with tappable call links, alongside tender Scripture shown in context.
   - A crisis input never returns a glib or cheerful card, never jokes, and never diagnoses.
   - Tests also confirm that non-crisis feelings do not trigger the crisis note, and that the crisis path works on a fresh first visit.

5. **6-way visual QA**
   - Checked at phone (390px), desktop (1280px) and ultra-wide (3440x1440), each in light and dark.
   - Layout matches the latest build's UI and component conventions, with no older screens lagging behind newer ones.

6. **First-Visit 60-Second Smoke Test**
   - Start from a fresh incognito window or empty `localStorage`, with no saved progress, streak or settings.
   - Within the first 60 seconds a new visitor can **hear narrated audio in 1 tap** and **see paintings without expanding a collapsed button** (no hidden "Browse all scenes" gallery).
   - There are **no empty-room dead ends** on visit #1: no empty chips, empty states or prompts (such as a reading-plan prompt) that block or crowd out the first scene.
   - The path onward (for example "Learn about Jesus" or onboarding) is clear and leads into a real narrated scene.

7. **Manual sign-off**
   - Record the feature's sign-offs (spec, tone/safety review, 6-way QA) in the per-feature sign-off ledger below, with date and commit hash, so stale checks are caught after later UI changes.

## Workflow

- **One gap list per feature.** List what is missing against the standard above, work through it in order (spec, build and tests, tone review, crisis-safety check if applicable, 6-way QA, first-visit smoke test), and tick items off as they close.
- **Previews only until approved.** Product features and UI changes go to private previews only. A live production deploy still needs Barry's explicit OK every time, and must pass the Production Release Checklist in `docs/book-definition-of-done.md`, including the First-Visit & Product Experience Gate.
- **Re-check after UI changes.** Any later change to Home, navigation, onboarding or search re-runs the First-Visit 60-Second Smoke Test and refreshes the affected ledger rows.

## Roadmap features (priority order)

1. **Guided First-Time Onboarding & "Learn about Jesus" Intro Path**, including an instant Play hero, a visible painting strip, and the 7-day John and 14-day Genesis plans above the 3-year plan.
2. **"What's on your mind today?" Feeling-Finder & 988/911 Crisis Handler**, with 25–35 curated honest states, BSB passages in context, and a 1-tap "Listen to this scene" bridge.
3. **Story-First Cross-Book Search**, showing Scenes, People, Maps and Curated Passages first, and the 66-book BSB text second.
4. **Daily Reading Habit Loop**, with a gentle, low-shame return and cross-device continuity options.

## Per-feature manual sign-off ledger

A row is current only when its sign-off commit hash matches the commit the feature was last checked against, or a later commit that does not change the feature. Status values: **Planned**, **In progress**, **In preview**, **Signed off**.

Live check on Dec 19, 2026 against `918cf47`: Playwright (Google Chrome) on a local production build (`next build` + `next start`), fresh browser contexts, at phone 390x844, desktop 1280x800 and ultra-wide 3440x1440, each in light and dark.

| # | Feature | Status | Spec | Tone/Safety Review | 6-Way QA | Sign-off Date + Commit Hash |
|---|---|---|---|---|---|---|
| 1 | Guided First-Time Onboarding & "Learn about Jesus" Intro Path (instant Play hero, visible painting strip, 7-day/14-day plans above 3-year plan) | In preview | Spec recorded in this doc; built (Play-first Home hero, visible painting strip, visit-#1 chrome, `/meet-jesus` warm intro, 7-scene Meet Jesus rail, `/plans` order). The intro is labeled "Meet Jesus" in the app. | Tone: warm plain intro line "Jesus is God come close. Watch how He treats ordinary people."; no "In History" notes on Home or onboarding | Green: fresh-session Home shows the hero painting, "▶ Listen to Water into Wine" and "Meet Jesus" on the first screen at all 3 sizes, light and dark; 1 tap started the narration (`john-scene-water-into-wine.m4a`, HTTP 206, playing) in all 6; painting strip visible with 7 paintings; visit-#1 quick links show only Timeline, Browse books, Reading plans; `/meet-jesus` shows the intro and all 7 tracks; rail runs Scene 1 of 7 through 7 of 7 to "You met Jesus" with links to reading plans and more books; `/plans` lists Meet Jesus, A week with Jesus in John (7 days) and The story of Genesis (14 days) above the longer plans; 0 console/page errors; no horizontal overflow | Dec 19, 2026 · checked at 918cf47 |
| 2 | "What's on your mind today?" Feeling-Finder & 988/911 Crisis Handler (25–35 curated honest states, BSB passages in context, 1-tap "Listen to this scene" bridge) | In progress (built on branch `v1.1-feeling-finder`, not yet previewed or signed off) | Spec recorded in `docs/feeling-finder-spec.md`. Built: dedicated route `/on-your-mind` (deep link `?feeling=<id>`), a quiet "What's on your mind?" chip in the Home quick-link row, 32 curated honest states in three groups, free-text matching, and a "▶ Listen to this scene" bridge to `/scene/<id>?play=1` (scene pages outside the Meet Jesus rail now start narration on `?play=1`). | Tone: each passage has a story lead-in, exact BSB verses and reference, and a warm reflection; lament, grief, doubt, exhaustion, anger, bitterness and feeling abandoned are included. Crisis-safety: the crisis detector runs first on every free-text input; crisis input shows "You don't have to carry this alone" with tappable **988** (`tel:988`) and **911** (`tel:911`) plus Psalm 34:18, Psalm 9:9-10 and 1 Kings 19:3-5 in context, with no state cards. `tests/feeling-finder.test.ts` (92 tests) covers 43 crisis inputs incl. variants/misspellings, 22 non-crisis negatives, crisis-before-matching, exact BSB wording against `data/bsb-official.txt`, open narrated bridge scenes, and fresh-visit rendering. Pastoral tone review by Barry still pending. | Green on local `next dev` (port 3971), fresh contexts, phone 390x844, desktop 1280x800, ultra-wide 3440x1440, light and dark: Home keeps Play, Meet Jesus and the painting strip where they were on the first screen (the new chip sits below the strip on phone); `/on-your-mind` shows all 32 chips; grief card, crisis note (after "I feel hopless and want to end it") and non-crisis match ("I feel lonely and anxious" → Lonely, Anxious) render correctly; `?play=1` started the Lazarus narration (HTTP 206); no horizontal overflow; 0 page errors. Dev-only console warnings (hydration attribute mismatch, ScenePlayer key) appear on scene pages. | Dec 19, 2026 · branch `v1.1-feeling-finder` (full suite, build and release gates deferred to the unified v1.1 preview) |
| 3 | Story-First Cross-Book Search (Scenes, People, Maps, Curated Passages first; 66-book BSB text second) | Built on branch (v1.1) | Built as the top-bar **Jump** search: references (`Jn 3:16` opens `/book/john/3#v16` with verse 16 highlighted and "Listen from verse 16"; `Ps 23`, `Deuteronomy 6`), book names (`Ruth` opens a chapter picker), and word search with a "Painted scenes" group before BSB verses (`shepherd` → The Good Shepherd; `jericho` → The Walls of Jericho). v1.1 (`v1.1-search-sync`): word search now also shows **People** (cast of the open books, opens `/person/<book>/<id>`; `pilate` → Pontius Pilate in John), **Maps** (map titles and places/pins, one row per book, opens `/book/<slug>#maps` with the Maps group open; `jericho` → Jericho on the Joshua map) and **Curated passages** (63 well-known passages such as Creation, the Ten Commandments, the Shema, the Beatitudes, the Good Shepherd, the Prodigal Son and the Resurrection, opening the chapter at the exact verse; books not yet open use `/read`). Order: Painted scenes, People, Maps, Curated passages, then BSB verses. Reference jumps, book-name jumps and scenes-before-verses are unchanged. ArrowDown/ArrowUp move between the search box and results. | Curated list holds titles, references and search words only (no Scripture text); tests check every curated reference against the bundled BSB and every linked scene. Tone review by Barry still pending. | Green at phone 390x844, desktop 1280x800 and ultra-wide 3440x1440, light and dark: all groups render, 0 targets under 44px, no horizontal overflow, person/map/passage links land correctly, arrow keys work, `Jn 3:16` and `Ruth` behave as before; 0 console/page errors | Dec 19, 2026 · v1.1 branch `v1.1-search-sync` (from 810f7da); not merged, not deployed |
| 4 | Daily Reading Habit Loop (gentle low-shame return + cross-device continuity options) | Built on branch (v1.1) | Built: reading plans with "no streaks and no catch-up guilt — if you miss a day, we simply keep your place"; Home "Today's reading" card after starting a plan; Home "Pick up where you left off" Continue card after reading; a fresh launch of `/` within the resume window returns to the last chapter and verse. v1.1 (`v1.1-search-sync`): **Backup & move to another device** panel at the bottom of `/progress`. On one device: Download backup file (JSON) or Copy sync code (also gives a transfer link `/progress#restore=...`; the data stays after the # and is never sent to a server). On the other device: paste the code or link, or choose the file, then **Review before restoring** shows what is in the backup, what is on this device, and what it will look like after, with **Merge** (recommended, keeps what is saved on both devices) or **Replace**. Covers scenes and chapters finished, maps opened, reading plans, favorites, last place, listening history, quiz results, reflections and journal notes, and settings. No account, no streaks, no nag banners. | Calm wording, no streaks or guilt language; note that anyone with the code or link can load the saved progress. Earlier: Low-shame wording confirmed on `/plans` | Green at all 3 sizes, light and dark: code, link and file restore round-trips verified (merge kept both devices' scenes; replace matched the backup), malformed code shows a calm error, 0 targets under 44px, no horizontal overflow, 0 console/page errors Earlier (pre-backup panel): Green for the built behavior at all 3 sizes, light and dark; 0 console/page errors. Note: a direct load of `/` with no same-site referrer (new tab or relaunch) resumes the last chapter, which is the intended resume behavior | Dec 19, 2026 · v1.1 branch `v1.1-search-sync` (from 810f7da); not merged, not deployed |

Features 2 and any other feature that takes free-text or emotional input record the crisis-safety check in the **Tone/Safety Review** column.

### First-Visit 60-Second Smoke Test (Dec 19, 2026, `918cf47`)

Fresh context (only the automatic visit counter `pba.a2hs.visits.v1` was written), all 6 viewport/theme combinations:

- 1-tap narrated audio: **Pass**. "▶ Listen to Water into Wine" is on the first screen and starts the real narrated scene in one tap.
- Paintings visible without expanding a collapsed button: **Pass**. Hero painting and the "Painted scenes" strip are visible on the first screen.
- No empty-room dead ends on visit #1: **Pass**. My Album, Quizzes and Progress chips are hidden on visit #1; no reading-plan prompt blocks the first scene.
- Clear path onward: **Pass**. "Meet Jesus" leads to the intro and the 7-scene narrated rail.
- 988/911 crisis-handler test: **Not applicable**, because the feeling-finder is not live.
- Console errors / page errors: **0** on Home, Meet Jesus intro, rail scenes, Jump search, plans and return-to-Home flows.
