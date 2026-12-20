# Nave's Topical Bible Integration

Emmaus integrates **Nave's Topical Bible** to power subject and topic lookup across the free app (Jump search bar and "What's on your mind today?") and to provide the subject-tagged question foundation for Emmaus Pro's custom quiz and devotional builder.

## Source & Public-Domain Attribution

- **Underlying work:** Orville J. Nave, *Nave's Topical Bible* (1896), **Public Domain**.
- **Structured CSV packaging:** Brady Stephenson, *BibleData* (`NavesTopicalDictionary.csv`), **CC BY 4.0**, https://github.com/BradyStephenson/bible-data (DOI: `10.5281/zenodo.19539956`).

## Ingestion Pipeline

1. Raw CSV stored at `data/sources/naves-topical-dictionary.csv`.
2. `node scripts/build-naves-topics.mjs` parses all 5,319 subjects, 21,963 subtopics, and 70,609 Scripture references, normalizing book codes (including `So` for Song of Songs and `Jude` for Jude) to Emmaus's canonical book slugs and validating every chapter and verse against `src/lib/bible/books.ts` (BSB versification).
3. Output is written to `data/naves-topics.json` (server-only, keeping client JS bundles lean).
4. `node scripts/tag-trivia-topics.mjs` tags every question (main + checkpoint) in `src/data/trivia/*.json` with `topics: string[]` mapped to canonical Nave's slugs.

## Runtime API

- `src/lib/topics/naves.ts`:
  - `searchTopics(query, limit)` — searches all 5,319 Nave's subjects with modern everyday aliases.
  - `getTopicDetail(slug)` — resolves subtopics, exact BSB Scripture excerpts, direct `/book/<slug>/<ch>#vN` links for open books, and clearly labeled coming-soon links (`/read/<slug>/<ch>#vN`).
  - `getQuestionsByTopic(slug)` & `getTopicStudyBundle(slug)` — queries tagged trivia questions and verses by subject for Emmaus Pro.
- `GET /api/topics?q=forgiveness` — topic search endpoint.
- `GET /api/topics/[slug]` — resolved topic detail endpoint.
- `/topics/[slug]` — dedicated server-rendered subject page.

## v3: OpenBible.info modern relevance layer (Barry approved, Dec 20, 2026)

- Source: OpenBible.info `topic-votes.txt` (generated 2026-12-14), **CC BY 4.0**. Only topic names, verse references and vote scores are imported — **no ESV text**. All verse wording is Emmaus's own BSB text.
- Build: `node scripts/build-openbible-topics.mjs` writes `data/openbible-topics.json` (server-only). High-vote filter: votes >= max(10, 15% of the topic's top score); up to 16 ranked candidates kept, 5–8 shown.
- Two layers only: one top box (**Start here** = pastor-curated verses on locked sensitive/crisis topics; **Key verses** = top 5–8 OpenBible.info verses elsewhere, deduplicated against Nave's below), then **Deep study: Nave's 1896 index** intact with study notes. Reminder: "Tap any verse to read it in its full chapter."
- Locked topics (suicide, self-harm, abuse, depression, grief, despair/despondency, anxiety/care, fear, forgiveness): votes never choose the top verses. Suicide/self-harm keep the 988/911 card first.
- Vote counts are never shown. Modern subjects (loneliness, depression, stress, addiction, burnout -> weary) are searchable in Jump and /on-your-mind and open /topics/<slug> with Key verses + related Nave's subjects.
- Review queue: `docs/openbible-review-queue.md` (`node scripts/build-openbible-review-queue.mjs`).
- Attribution footer: OpenBible.info Topical Bible (CC BY 4.0, filtered/adapted), Brady Stephenson's BibleData (CC BY 4.0), Orville J. Nave (1896, public domain). Free tier, no gating.
