# "What's on your mind today?" Feeling-Finder & 988/911 Crisis Handler — spec

Feature 2 on the product roadmap in `docs/product-feature-dod.md`. Branch `v1.1-feeling-finder`.

## Who it is for

Readers who arrive carrying something (grief, doubt, fear, weariness) or glad about something (gratitude, joy), and
newcomers who may know little about the Bible. It must work on a fresh first visit with empty `localStorage`.

## Entry points

- Dedicated route: **`/on-your-mind`**. Deep link to one state: `/on-your-mind?feeling=<state-id>` (for example `?feeling=grief`).
- Home: a quiet fourth chip, **"What's on your mind?"**, at the end of the existing quick-link row (after Timeline, Browse books,
  Reading plans). On a 390px phone that row is a 2-column grid, so the fourth chip fills the empty second slot and adds no height.
  The Home Play button, Meet Jesus and the painting strip stay on the first screen.

## Journey

1. The reader sees the heading "What's on your mind today?", a short warm intro, a free-text box, and 32 curated states in three
   plain groups: "When it's heavy", "When you're searching or waiting", "When your heart is glad".
2. **Free text:** the **crisis detector runs first** on every submission (`src/lib/feelingFinder/crisis.ts`). Only if it finds nothing
   does feeling matching run (`src/lib/feelingFinder/match.ts`), returning up to 3 states. If nothing matches, gentle honest
   suggestions are offered (never only cheerful ones).
3. **A state** shows each passage with a one-sentence lead-in that places it in its story, the exact BSB verses with verse numbers,
   the reference, a warm brief reflection, and a 1-tap **"▶ Listen to this scene"** bridge.
4. **Crisis path:** a gentle, prominent note, "You don't have to carry this alone", with **Call or text 988** (US Suicide & Crisis
   Lifeline, `tel:988`) and **Call 911** (US Emergency, `tel:911`), a line for readers outside the US, and tender Scripture in
   context (Psalm 34:18, Psalm 9:9-10, 1 Kings 19:4-5, where God cares for Elijah who prayed to die). No cheerful card, no jokes,
   no diagnosis. The state chips are hidden while the note is shown.
5. A quiet support line with 988 and 911 sits at the bottom of the page at all times.

## Exit points

- "Listen to this scene" opens `/scene/<id>?play=1`. Scene pages outside the Meet Jesus rail now honor `?play=1` by starting the
  narration; if the browser blocks playback that did not start from a tap, the Listen button is scrolled into view, ready to tap.
- "← Back to Home".

## Curated states (32)

Grief, lament, feeling abandoned by God, doubt, exhaustion, anger, anxiety, loneliness, guilt/shame, fear, waiting, heartbreak,
temptation, feeling unseen, overwhelm, betrayal, gratitude, joy, wonder, awe, peace, seeking guidance, needing courage,
forgiveness, hope, discouragement, bitterness/disappointment, worn down by sorrow, feeling not good enough, restlessness,
relief after a hard season, seeking God.

All quoted verses are copied from `data/bsb-official.txt` and re-checked by `tests/feeling-finder.test.ts`. Every bridge points to a
scene in one of the 8 open books that has narration (Luke bridges use Luke 1–12 only, since Luke 13–24 have no recordings).

## Crisis terms

`suicidal`, `suicide`, `kill myself`, `hopeless`, `self-harm`, `hurt myself`, `end it`, `want to die`, emergency terms (`emergency`,
`911`, `988`, in danger, being hurt/abused, overdose), plus close variants and misspellings (`suiside`, `sucidal`, `suicde`,
`suicial`, `hopless`, `kill my self`, `selfharm`, `wanna die`, `kms`, `unalive`, leetspeak, stretched letters). The detector is
deliberately sensitive. Known trade-off: "end it" in a breakup sentence ("I want to end it with my boyfriend") also shows the
support note, which is considered the safer error.

## Product decisions recorded

- Both 988 and 911 are shown in the crisis handler (Barry).
- Previews only until Barry approves production.
