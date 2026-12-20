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
