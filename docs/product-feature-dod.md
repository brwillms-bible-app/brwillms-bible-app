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

| # | Feature | Status | Spec | Tone/Safety Review | 6-Way QA | Sign-off Date + Commit Hash |
|---|---|---|---|---|---|---|
| 1 | Guided First-Time Onboarding & "Learn about Jesus" Intro Path (instant Play hero, visible painting strip, 7-day/14-day plans above 3-year plan) | In progress | Spec recorded in this doc; built on `feat/onboarding-meet-jesus` (Play-first Home hero, visible 6-painting strip, visit-#1 chrome, `/meet-jesus` warm intro, 7-scene Meet Jesus rail, `/plans` order); tests `tests/onboarding-meet-jesus.test.ts` green; Vitest green except 3 failures already present at base f45a466; `next build` exit 0 | Pending tone review | Pending 6-way QA (phone 390 / desktop 1280 / ultra-wide 3440, light + dark) and first-visit 60-second smoke test | — |
| 2 | "What's on your mind today?" Feeling-Finder & 988/911 Crisis Handler (25–35 curated honest states, BSB passages in context, 1-tap "Listen to this scene" bridge) | Planned | — | — | — | — |
| 3 | Story-First Cross-Book Search (Scenes, People, Maps, Curated Passages first; 66-book BSB text second) | Planned | — | — | — | — |
| 4 | Daily Reading Habit Loop (gentle low-shame return + cross-device continuity options) | Planned | — | — | — | — |

Features 2 and any other feature that takes free-text or emotional input record the crisis-safety check in the **Tone/Safety Review** column.
