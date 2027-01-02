# Book Definition of Done

The standard for calling an Emmaus book production-ready, and the workflow that gets a book there. The automated part is checked by `node scripts/book-completeness.mjs` (see the bottom of this page). A book is done only when every item below is met. Anything still open goes on that book's gap list.

## The standard

1. **Scripture**
   - Every verse is the official BSB text, unchanged, checked against `data/bsb-official.txt`.
   - No hard passage is skipped, softened or left out.

2. **Quiz**
   - 15 questions at most, with no padding. The target is 15.
   - Each question has 3 options, and the answer is revealed right away with a one-line reason and the BSB verse quote.
   - Every quote is exact BSB.
   - The set is registered in `src/lib/trivia.ts`, so the Quizzes hub, the book intro button and the end-of-book card all pick it up.
   - The shuffled before-and-after retake and "send score to a friend" come from the shared quiz code.
   - Every question (main quiz and section checkpoints) in `src/data/trivia/<book>.json` is tagged with canonical Nave's Topical Bible topic slugs (`topics: string[]`) via `node scripts/tag-trivia-topics.mjs`.

3. **Section checkpoints**
   - The book has section checkpoints in its trivia file, each with 5 to 8 questions in the same format as the quiz.
   - Each checkpoint's `lastSceneId` is a real scene id in that book.

4. **Scenes, timeline and maps**
   - Every scene is built, with unique ids and order values.
   - The timeline is valid: `timelineIds` resolve, every scene has a matching `timelineId`, long books have 5 to 10 `timelineSections`, and events and sections point at real scenes.
   - The book has a rank in `book-chronology.json`, so it sits in chronological order within its era.
   - The book has at least one map, and every wired map shows 2 or 3 labels.

5. **Character selection**
   - Review the book's full cast before painting: decide which named or recurring biblical figures warrant character cards and portraits versus unnamed minor/group roles (e.g., crowds, unnamed servants, elders).
   - Identify any character or miracle reused from another book around the same time period so card-back reuse notes are planned up front.
   - **Promise cards (hard check):** Verify the book's BSB text explicitly to decide whether promise cards are required (`promisesRequired: true` with a curated count of the book's landmark spoken promises of God grounded in exact BSB quotes, or `promisesRequired: false` when none apply, with zero forced padding). Every book must record this verification before release.

6. **Art** (see `docs/art-rules.md`)
   - Every scene has its own painting. Scene paintings are never reused, and none is a diagram or a placeholder.
   - Every character card has its portrait on disk, and each character has a unique background.
   - Reused character or miracle art (allowed only for the same person or miracle in a book from around the same time) carries a same-person or same-miracle note on the card back, in every book where it appears.
   - Portraits follow the character's biblical age and appearance research.
   - New paintings and portraits are WebP, with phone-sized versions. No placeholders or "coming soon" art.

7. **Audio**
   - Every chapter and every scene has narration. A scene may play a clip of its chapter recording.
   - Files are mono AAC `.m4a` at about 64 kbps. Legacy `.mp3` files are converted. No Ogg.
   - The cast audit is passed: every speaking role has a voice, missing voices are filled, and there are no British voices. Only the six-voice cast is used: Roger, Bill, Bradley, Callum, Will and Bella. Animal and non-human lines are read by Roger.
   - `node scripts/speaker-check.mjs --strict` passes with no findings.
   - Per-voice level normalization (gain only, same takes) is applied to every chapter before export. It is never skipped.
   - Every narration script is checked against the shared pronunciation dictionary (including "Job" with a long O, units like "kilometers", and verified biblical proper names) before recording.
   - Audio pre-flight estimates total ElevenLabs character cost against remaining credits and stops to ask Barry before going below the 5,000-credit floor.

8. **Latest-build UI parity**
   - Every book uses the latest build's layout and component conventions across its book page, chapter list, numbered scene list, chapter reader, character/miracle cards, maps, and quizzes, with no older book lagging behind newer ones.

9. **Accuracy audit**
   - Biblical and historical accuracy audit covering BSB verse references and quotes, character bios/ages/relationships, art depictions (no anachronisms; God only as light, cloud, fire or voice; Satan only as a serpent), map places and routes, timeline chronology, and quiz questions/answers.
   - **Approved open-licensed reference sources (`docs/reference-datasets.md`):** Seed and cross-check Go Deeper prompts, promises, character bios, timelines, and map coordinates only against verified open-licensed (CC-BY / CC-BY-SA with attribution) or public-domain biblical datasets (e.g., Theographic Bible Metadata, OpenBible Geocoding & Cross-References, STEPBible Data, Nave's Topical Bible, Treasury of Scripture Knowledge). Never scrape or copy copyrighted study notes or commentaries (e.g., Enduring Word, Bible Gateway study notes).
   - **"In History" pass (all chapters & books):** Review every chapter, scene, person profile, and map pin in the book for verified outside historical witnesses and archaeology (e.g., ancient inscriptions, excavations, non-biblical historians). Wherever a real find applies, add a quiet 1–2 sentence **"In History"** note inside **Explore this scene**, the **person profile**, or the **map place note** (never labeled "Proof"), citing the author or find, date, exact claim, and limits (use *confirms* or *fits with*, never *proves the Bible*, and mark disputed sources as disputed). Leave scenes without a real find clean—zero padding.

10. **QA**
   - Checked at phone (390px), desktop (1280px) and ultra-wide (3440x1440), each in light and dark.
   - Record all manual sign-offs (UI parity, biblical/historical accuracy audit, portrait age/background research, cast audit, per-voice levelling, and 6-way QA) in a per-book sign-off ledger with date and commit hash so stale checks are caught after UI changes.

## Streamlined workflow

- **One running gap list per book.** `node scripts/book-completeness.mjs --all --gaps <dir>` writes `<dir>/<slug>.md` for every enabled book. That file is the book's to-do list. Re-run it after each change, and tick items off as they close. Keep the gap lists outside the repo, or wherever the team agrees, so they don't clutter branches.
- **Worktree hygiene (merge and prune).** Work on the shared bundle branch instead of leaving finished work in side branches or worktrees. Whenever a side worktree is used, merge its outputs back into the bundle branch and prune the worktree as part of closing the task so completed audio, art, or quizzes never get stranded.
- **Autonomous gap-filling.** For each book, work through its gap list in order (text, quiz, checkpoints, timeline and maps, character selection, art, audio, latest-build UI parity, accuracy audit, QA), following the standing rules: cast audit and speaker check before recording, level normalization before export, media standard, and art rules. Re-run the check after each fix. Stop a book only when the gate passes (`--strict` exits 0 for that book) or when a step needs Barry: ElevenLabs credits below 5,000, new library voices, a new book, or the Leviticus, Numbers and Deuteronomy recording go.
- **Release.** Passing the gate makes a book ready for a private preview. Previews can go out per change. A live production deploy still needs Barry's explicit OK every time, and before any production push every book readers can open must have its quiz. Backups go to GitHub as non-deploying tags.

## Screen and review standard

Barry, January 1, 2027. This standard applies to every build, mockup, and review.

1. **Ten sizes, light and night, with a contact sheet.** Every build, mockup and review is checked and shown at 390x844, 820x1180, 1024x768, 1280x720, 1366x768, 1920x940, 2048x640, 2560x880, 3440x1440 and 1080x1920, in light mode plus night mode, with a contact sheet covering every size.
2. **Eight reviewers, listed separately.** Every council review lists all 8 reviewers separately, each with their own score and specific problems (page, device, issue). Every point is logged in `docs/fab-five-action-items.md`, and anything not fully fixed is called out with the reason.
3. **Phone-first.** New pages are designed phone-first.

### Assembly line

Every item moves through these stations in order, and the item at the front finishes before a new one starts:

1. Phone-first plan and mockup
2. Council review of the mockup
3. Build
4. Self-check at all 10 sizes in light and night
5. Per-reviewer council, with fixes until each reviewer gives 9+
6. Gates: tsc, vitest, build, strict checks
7. Private preview plus the Drive doc link
8. Barry's review
9. Production Release Checklist and Barry's explicit go

## Production release checklist

Every item below must be green before asking Barry to approve a production deploy. If any item is red, hold the release and fix it first.

- [ ] **Automated completeness gate passes:** `node scripts/book-completeness.mjs --all --strict` exits 0 for every enabled book (including every openable book having its BSB quiz, checkpoints, maps, verified promise-card status, unique art, and WebP + phone assets).
- [ ] **Canonical character registry gate passes:** `node scripts/character-registry-check.mjs --strict` exits 0. Every character card and cast entry resolves to `src/data/canonical-characters.json`; no two distinct people share a card id; recurring people use only their canonical portrait or a registered age-stage/ministry-stage variant; the Narrator is absent from cast, cards, and `FRONT_STILLS`; and every referenced portrait and `-phone.webp` exists with no orphan `char-*.webp` left on disk. `node scripts/book-completeness.mjs --all --strict` runs this gate too.
- [ ] **100% verse-to-scene coverage (Barry, Dec 28, 2026):** every book covers 100% of its chapters and verses in dedicated built scene cards, with no skipped or unassigned verses and no scene stretched across unrelated chapters. `node scripts/book-completeness.mjs --all --strict` now checks this in the **Scenes** area: any verse of the bundled BSB text that is not inside a built scene's reference is a gap, and `--strict` exits 1. A scene reference that cannot be read is also a gap. Whether a multi-chapter scene stays within one episode is still a human review.
- [ ] **Audio & speaker gate passes:** `node scripts/speaker-check.mjs --strict` exits 0; every enabled book's narration is mono AAC `.m4a` (~64 kbps), checked against the shared pronunciation dictionary, and per-voice levelled.
- [ ] **Tests and build pass:** Vitest suite is green and `next build` exits 0 cleanly with zero errors.
- [ ] **Manual sign-off ledger is current:** Every enabled book has up-to-date sign-offs (date + commit hash) for latest-build UI parity, biblical & historical accuracy audit, portrait age/background research, and 6-way visual QA (390px phone, 1280px desktop, 3440x1440 ultra-wide, light & dark).
- [ ] **Read-Only Book Release Gate (for non-audio books, Barry, Dec 20, 2026):**
  - Visual art & architecture audit complete: living-scenery WebP assets + `-phone` variants, zero flat studio headshots, and zero classical Greek/Roman columns on Old Testament scenes.
  - Clean `textOnly: true` / "Audio coming soon" UI parity across book pages, chapter list, chapter reader, and scene pages with zero broken Listen controls, zero 404 audio requests, and zero Narrator entries in People/Cast lists.
  - Full `node scripts/book-completeness.mjs --all --strict`, `node scripts/speaker-check.mjs --strict`, `npx tsc --noEmit`, Vitest, and `next build` green.
  - Private Vercel preview verified on Barry's phone, annotated backup tag pushed, and explicit production go-ahead received before promoting to `main`.
- [ ] **First-Visit & Product Experience Gate:** Every enabled product feature has a current row in the per-feature sign-off ledger in [`docs/product-feature-dod.md`](product-feature-dod.md), and the First-Visit 60-Second Smoke Test passes on a fresh session (empty `localStorage` or incognito): 1-tap narrated audio, visible art without expanding a collapsed button, a clean "Learn about Jesus" / onboarding path, and the 988/911 crisis-handler test if the feeling-finder is live. No UI change may break the first-visit experience.
- [ ] **Worktree hygiene clean:** No finished book audio, art, or fixes are stranded in side worktrees; merged worktrees are pruned.
- [ ] **Private preview verified on Barry's phone:** Fresh private preview deployed with direct `?_vercel_share=` deep links to each change, checked by Barry on his phone.
- [ ] **Screen and review standard:** The build was checked and shown at 390x844, 820x1180, 1024x768, 1280x720, 1366x768, 1920x940, 2048x640, 2560x880, 3440x1440 and 1080x1920, in light mode plus night mode, with a contact sheet covering every size. The council review lists all 8 reviewers separately, each with their own score and specific problems (page, device, issue); every point is logged in [`docs/fab-five-action-items.md`](fab-five-action-items.md), and anything not fully fixed is called out with the reason. New pages were designed phone-first. The item moved through the Assembly line stations in order (see [Screen and review standard](#screen-and-review-standard)).
- [ ] **Changelog updated:** [`CHANGELOG.md`](../CHANGELOG.md) at the repo root has a new dated entry for this release (what readers will notice, the release commit, and its backup tag), and anything listed under **Unreleased** that ships in this release is moved into that entry.
- [ ] **Backup tag pushed:** Non-deploying GitHub backup tag pushed for the exact release commit.
- [ ] **Explicit production approval:** Barry gives an explicit go-ahead to deploy to `https://brwillms-bible-app.vercel.app`.

## Running the check

```
node scripts/book-completeness.mjs                      all enabled books
node scripts/book-completeness.mjs --book ruth --book luke
node scripts/book-completeness.mjs --book numbers       a registered book that is not enabled yet
node scripts/book-completeness.mjs --all --strict       exit 1 if any checked book has gaps
node scripts/book-completeness.mjs --all --json
node scripts/book-completeness.mjs --all --gaps /tmp/emmaus-gaps
```

Each area is marked **PASS**, **GAP** or **manual**. Manual items can't be proven from repo files: QA screens, latest-build UI parity, the accuracy audit, the cast-audit sign-off, per-voice levelling records, and unique portrait backgrounds and age research. They never count as gaps and never count as passes, so a book with no gaps still needs those sign-offs before release.

Enabled books are Genesis, John and Luke, plus every OT registry book with `"enabled": true`. Today that is 8 books: Genesis, Exodus, Leviticus, Deuteronomy, Joshua, Ruth, Luke and John. Numbers, Judges, 1–2 Samuel and 1 Kings are registered but not enabled.
