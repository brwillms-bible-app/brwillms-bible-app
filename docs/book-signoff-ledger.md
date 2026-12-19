# Per-book manual sign-off ledger

Companion to `docs/book-definition-of-done.md` (item 10 and the Production Release Checklist item "Manual sign-off ledger is current").
One row per enabled book. A row is current only when its sign-off commit is the commit the book was last checked against, or a later commit that does not change that book.

**Checked against:** `918cf47` (next-bundle-2026-12-06, "In History" pass), Saturday Dec 19, 2026.
**Checked by:** Emmaus App (automated gates plus Playwright browser checks on a local production build, `next build` + `next start`).
**Status values:** **Green** (verified by a check run in this pass), **Partial** (partly verified; what is missing is named), **Open** (not verified in this pass).

## How each column was checked

- **Strict completeness:** `node scripts/book-completeness.mjs --all --strict` exited 0: "COMPLETE: every checked book passes the automated checks (strict)", 0 gaps for all 8 books.
- **Quiz:** completeness Quiz and Checkpoints areas PASS for all 8 books; `/trivia/<book>` returned HTTP 200 with the book's quiz heading for all 8 books in all 6 viewport/theme combinations.
- **Audio format:** every `public/audio/<book>-*` file probed with ffprobe: all mono AAC, 64.2–66.0 kbps; no legacy .mp3 or .ogg left in `public/audio`.
  Genesis 88 files, Exodus 40, Leviticus 34, Deuteronomy 39, Joshua 26, Ruth 4, Luke 69, John 67.
- **Playback:** chapter 1 reader "Listen to <Book> 1" played the chapter .m4a (audio advanced past 0 s, HTTP 206) for all 8 books in all 6 combinations; one scene page per book with an "In History" note also played its narration (HTTP 200, audio advanced) for all 8 books.
- **Speaker check:** `node scripts/speaker-check.mjs --strict` exited 0, "PASS (strict)", 0 findings.
- **Per-voice levelling:** confirmed from the recorded build history (no marker in the repo, as the completeness check notes):
  Genesis: `632265d` line-by-line v2 levelling, `e344ee5` clean single-encode rebuild, `55c9de6` Genesis 1–12 re-record with gain-only per-voice levelling at -23 LUFS.
  Exodus: `24b8d8c` merge of per-voice-levelled Exodus 1–40 at -23.0/-23.1 LUFS.
  Leviticus and Deuteronomy: `05ff47e`; stitch report `/workspace/leviticus-deuteronomy-audio-2026-12-19/stitch-report.json` shows 73 files built from clean raw masters with gain-only per-voice levelling, -23.1 to -23.0 LUFS, true peak at most -1.1 dBTP.
  Joshua: `021f173` merge of per-voice-levelled Joshua 1–24 at -23 LUFS.
  Ruth: levelled in `a9aa498`; `public/audio/ruth-1-1-22.m4a` in `918cf47` is byte-identical to that levelled version, and Ruth 2, 3 and 4 are byte-identical to `a9aa498` as well.
  Luke and John: `632265d`, `e344ee5`, and `00dfa3b` (Jesus lines rebuilt with gain-only per-voice levelling, -23.1 to -23.0 LUFS).
- **UI parity and 6-way QA:** Playwright at phone 390x844, desktop 1280x800 and ultra-wide 3440x1440, each in light and dark (48 book loads):
  every book landing returned 200 with the same layout (testament pill, title, hero painting, Orientation card, "Read <Book>", Listen / Learn / Look doors, In this book groups);
  every chapter 1 reader returned 200 with the reader bar, Listen control and inline scene headings; no horizontal overflow; no console or page errors; no failed requests;
  no "coming soon", placeholder or draft text. Side-by-side screenshot sheets of all 8 books were reviewed for phone light, phone dark chapter reader, desktop light/dark and ultra-wide dark.
- **"In History" pass (`918cf47`, 38 entries: Genesis 5, Exodus 4, Leviticus 3, Deuteronomy 3, Joshua 4, Ruth 3, Luke 6, John 10):**
  one scene page and one person profile per book showed visible "In History" boxes with a "Limits" line, in all 6 combinations;
  on each book page, opening the Maps group showed the map "In History" boxes (1–5 per book) at 390, 1280 and 3440. No box used the word "Proof". No console errors.
- **Scripture text:** completeness BSB text area PASS for all 8 books.
- **Tests and build:** `npx tsc --noEmit` exit 0; `npx vitest run` 182 files passed, 2 skipped (the browser e2e files that need a live server), 2046 tests passed, 11 skipped; `npm run build` exit 0.

## Ledger

| Book | Strict completeness | Quiz + checkpoints | Audio: format, playback, speaker check, per-voice levelling | Latest-build UI parity (6-way) | "In History" pass | Biblical & historical accuracy audit | Portrait age/background research | 6-way visual QA | Sign-off date + commit |
|---|---|---|---|---|---|---|---|---|---|
| Genesis | Green | Green | Green | Green | Green (5 entries) | Partial: BSB text gate PASS; full manual audit of bios, art, maps, timeline and quiz answers not re-run in this pass | Partial: automated portrait checks pass; age/appearance research not re-reviewed in this pass | Green | Dec 19, 2026 · checked at 918cf47 |
| Exodus | Green | Green | Green | Green | Green (4 entries) | Partial (same as Genesis) | Partial (same as Genesis) | Green | Dec 19, 2026 · checked at 918cf47 |
| Leviticus | Green | Green | Green | Green | Green (3 entries) | Partial (same as Genesis) | Partial (same as Genesis) | Green | Dec 19, 2026 · checked at 918cf47 |
| Deuteronomy | Green (note: book index marked textOnly) | Green | Green | Green | Green (3 entries) | Partial (same as Genesis) | Partial (same as Genesis) | Green | Dec 19, 2026 · checked at 918cf47 |
| Joshua | Green | Green | Green | Green | Green (4 entries) | Partial (same as Genesis) | Partial (same as Genesis) | Green | Dec 19, 2026 · checked at 918cf47 |
| Ruth | Green | Green | Green | Green | Green (3 entries) | Partial (same as Genesis) | Partial (same as Genesis) | Green | Dec 19, 2026 · checked at 918cf47 |
| Luke | Green | Green | Green | Green | Green (6 entries) | Partial (same as Genesis) | Partial (same as Genesis) | Green | Dec 19, 2026 · checked at 918cf47 |
| John | Green | Green | Green | Green | Green (10 entries) | Partial (same as Genesis) | Partial (same as Genesis) | Green | Dec 19, 2026 · checked at 918cf47 |

## Notes and caveats

- **Deuteronomy `textOnly: true`.** The flag dates from `a85b5e8` (Dec 4, 2026, when Deuteronomy was rebuilt as a text-first book). It was left true in `c6378c4` because flipping it fails the ambient-bed test.
  What readers get today: all 34 chapters of narration play in the reader ("Listen to Deuteronomy 1" played `deuteronomy-1-1-46.m4a`), scene pages show and play "▶ Listen" (for example `/scene/words-of-moses`), all 36 scenes are illustrated, and cards, maps, timeline and the 15-question quiz work. Deuteronomy's cards show in My Album.
  The visible effect found: Deuteronomy scene pages do not show the ambient-atmosphere line (for example "Tap Listen to hear the wilderness atmosphere.") that Leviticus and Joshua scene pages show, because the 36 Deuteronomy scenes have no ambient sound tags yet.
  In code, `textOnly` hides Listen on a scene page only when that scene has no narration (`ScenePlayer.tsx`), and marks text-only books' scenes as exempt from ambient tags (`tests/ambient.test.ts`).
  To clear the flag, add ambient tags for the 36 Deuteronomy scenes, then set `textOnly` to false and re-run the tests.
- **Accuracy audit.** `python3 scripts/scripture-accuracy-check.py --fail-on-hard` exited 1 with 23 wording, 8 reference and 12 attribution "hard" findings across the repo.
  Spot checks suggest many are checker artifacts: Ruth and Genesis "wording" hits are ordinary quoted words in quiz explanations (for example "chance"), a John quiz quote whose closing quotation mark confuses the parser, and Luke/John "reference" hits are intentional scene overlaps (Luke 2:8-14 nativity).
  Others were not adjudicated in this pass (Joshua 17 narration reconstruction, Joshua 22:22 speaker label, Exodus quiz quotes). The reference findings for Judges, 1 Samuel and 2 Samuel are in books that are not open.
  So the full biblical and historical accuracy audit (item 9) is recorded as Partial, not signed off.
- **Portrait age/background research.** Not re-reviewed portrait by portrait in this pass; an earlier audit (`/workspace/emmaus-age-audit/audit.md`, older commit 5144c97, JPEG-era files) exists but is not a current sign-off.
