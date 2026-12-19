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
- **Accuracy audit (updated Dec 19, 2026, scripture-accuracy triage).** `python3 scripts/scripture-accuracy-check.py --fail-on-hard` now exits 0 with **0 hard findings** (wording 0, reference 0, attribution 0; punctuation-only notes remain informational and are not hard findings).
  All 43 earlier hard findings were triaged against the official BSB (`/workspace/bsb-source/bsb.txt`):
  - **Real data bugs fixed (11 attribution findings, all in `src/data/narration-scripts/numbers.json`):** Numbers is registered but not enabled, and its script is used for on-screen speaker styling only (never sent to ElevenLabs), so no audio changed and no credits were spent.
    The bundle still held the older Numbers script: the Dec 12 correction on branch `narration-scripts-lev-num-deut-2026-12-12` (`13199f4`, "give every Numbers line a real speaker") was never merged.
    Examples: Numbers 11:23, 12:14 and 20:12 (the LORD answering Moses) were labeled `moses`; 22:12 and 22:35 (God / the angel of the LORD speaking to Balaam) were labeled `balaam`; 22:18-19, 23:12, 23:15 and 23:29 (Balaam speaking) were labeled `balak`; 16:8-11 (Moses to Korah) was labeled generic `speaker`; 10:31-32 merged Hobab's reply with Moses's "Please do not leave us" under `hobab`.
    The restored script also fixes further mislabels the checker did not flag, for example 22:9 and 22:20 (God speaking, labeled `balaam`/`balak`), 22:30 (the donkey, labeled `balaam`), 16:22 (Moses and Aaron, labeled `the_lord`), 16:26 (Moses, labeled `the_lord`), 17:12-13 (the Israelites, labeled `the_lord`), 21:17-18 (Israel's song, labeled `the_lord`), 27:16-17 (Moses, labeled `the_lord`), 32:16-19, 32:25-27 and 32:31-32 (Reuben and Gad, labeled `moses`), and 34:17-28 (the LORD, labeled `moses`).
    The joined text is unchanged (identical to the previous script, ignoring quote marks and spacing). The 17 new group/person speaker ids from that script are aliased to the six-voice cast in `src/data/voices.json` (men and groups to Will), and Numbers 21:14-15 (the quotation from the Book of the Wars of the LORD) is labeled `speaker` (Will) instead of `narrator`, so `speaker-check --strict` stays green.
  - **Checker false positives refined (32 findings), without weakening detection:**
    - Joshua 17:1-18 (2 wording findings, `audio.json` joshua-17 and narration script `joshua-the-daughters-of-zelophehad`): the spoken words match the BSB exactly. The only difference was a joining space the checker inserted between the em dash and the opening quote in 17:17 (Manasseh, em dash, opening quote), so this was a reconstruction artifact, not a spoken-word discrepancy, and no re-record is needed. `reconstruct_bsb` now joins a dash directly to a following opening quote, as the BSB does.
    - Joshua 22:22 speaker label (1 attribution): `eastern_tribes` is correct. Joshua 22:21 introduces the speech as "the Reubenites, the Gadites, and the half-tribe of Manasseh answered"; the checker kept only the last name, "Manasseh". A group speaker id is now accepted when the introducing clause is a compound subject listing several parties.
    - Judges, 1 Samuel, 2 Samuel coverage (6 reference findings, book index and ot-scenes files): these books are registered but not enabled (`"enabled": false`), unfinished text-only scaffolds readers cannot open. The full-coverage check now applies only to enabled books, and reports the gaps again if such a book is enabled.
    - Luke 2:8-14 and John 1:1-5 overlaps (2 reference findings): intentional duplicate scenes `shepherds-angels` and `word-was-god`, hidden from every menu since Dec 12, 2026. The checker looked for a literal array in `v1Scope.ts`, but `V1_HIDDEN_NAV_SCENE_IDS` now aliases `HIDDEN_SCENE_IDS` in `src/lib/hiddenScenes.ts`; it now reads that list.
    - Quiz findings (21 wording): 18 are wrong answer options (distractors) that are deliberately not Scripture, for example Exodus "Who sent it?"; 1 is a one-word scare quote in a Ruth explanation ("chance"); 2 are John proof quotes where the BSB verse itself ends without a closing quote mark (John 7:37, 21:17), so scanning the serialized JSON ran the quote into the next fields. Quiz files are now checked string by string: proof quotes are compared with the BSB verses they cite, correct options and explanations are checked against the BSB, and distractors and one-word scare quotes are skipped. All 307 quiz proof quotes and every quoted correct answer were verified against the BSB.
  - Mutation checks on a scratch copy confirmed the refined checker still fails on: a corrupted quiz proof quote, a misquoted correct answer, a misquoted Scripture quote in an explanation, a changed word in Joshua 17 audio, Joshua 22:22 labeled `joshua`, Numbers 11:23 labeled `moses`, a skipped verse in enabled Ruth, Judges coverage gaps once Judges is enabled, and the Luke/John overlaps once the hidden-scene list is emptied.
  - Still Partial: the scripture-text portion of item 9 is now checked and green, but the manual review of bios, art, maps and timeline, and the portrait age/background research, were not re-run portrait by portrait.
- **Worktree hygiene (Dec 19, 2026).** Removed the 8 leftover side worktrees with `git worktree remove --force`, then `git worktree prune`: `emmaus-audio-compare-wt`, `emmaus-caleb`, `emmaus-exodus-audio-wt`, `emmaus-float-desktop-wt`, `emmaus-release-2026-12-06b`, `emmaus-ruth-joshua-audio-wt`, `emmaus-scripts-wt`, `emmaus-voice-level-rj-wt`. Their git branches are kept.
  Salvaged into `docs/`: `cast-audit-exodus-2026-12-12.md` and `exodus-11-40-cast-audit.md` (from `exodus-audio-2026-12-12`), and `cast-audit-lev-num-deut-2026-12-12.md` (from `narration-scripts-lev-num-deut-2026-12-12`).
  Untracked files that existed only in a worktree were copied to `/workspace/emmaus-salvaged-from-worktrees-2026-12-19/`: the Dec 19 Cana / John 2 audio-comparison clips and private compare page, and `before-after.png` from the Caleb worktree.
  `emmaus-float-desktop-wt` (`299496e`, desktop floating play/pause on scene pages): **not** in `next-bundle-2026-12-06` and **not** superseded. Scene pages still use the sticky art column with the Listen button at 1280px and wider (`friday-fixes.css`), and the current `FloatingPlayControl.tsx` still uses the original visibility rule, so on desktop scene pages the floating control can stay hidden while audio plays. The change remains on branch `floating-play-desktop-2026-12-12` for a separate decision.
  `git worktree list` now shows only `/workspace/emmaus-repo` and `/workspace/emmaus-next-bundle`.
- **Portrait age/background research.** Not re-reviewed portrait by portrait in this pass; an earlier audit (`/workspace/emmaus-age-audit/audit.md`, older commit 5144c97, JPEG-era files) exists but is not a current sign-off.
