# Emmaus Changelog

A plain-language record of what changed in Emmaus for readers, newest first. Each release lists its date, the release commit on `main`, and its backup tag. Work that is still on private previews and not yet live is listed under **Unreleased**.

Keeping this file current is a standing step in the Production Release Checklist (`docs/book-definition-of-done.md`): every production release gets a new dated entry here before Barry is asked to approve it.

## [Unreleased]

Private preview work that is not live yet. Nothing here goes to production without Barry's explicit go.

- **Skipped verses closed in 9 books** (branch `preview/skipped-verses-full-coverage`, private preview only). 1 Samuel, 2 Samuel, 1 Kings, 2 Chronicles, Ezekiel, Isaiah, Jeremiah, Proverbs, and Psalms now give every chapter and verse its own illustrated scene.
  - **194 new scene paintings** (desktop 1280×720 and phone 640×360 WebP) fill the verses that had no scene: 1 Samuel 2, 2 Samuel 4, 1 Kings 9, 2 Chronicles 18, Ezekiel 26, Jeremiah 31, Isaiah 43, Proverbs 15, Psalms 46. In Psalms the new scenes group neighboring psalms, and in Proverbs they follow the book's thematic scenes.
  - **30 natural extensions** widen an existing scene to the rest of the same episode, such as 1 Samuel 14:1-52 and Psalms 42-43, without new art.
  - Each new scene has its study notes, a speaker-tagged narration script for dialogue styling, an ambient sound tag, and its place on the book's map.
  - The completeness check now fails `--strict` when any verse of a book is not in a built scene, and this is listed in the Production Release Checklist.

- **Book timeline moved into the book hub** (branch `preview/retire-book-timeline-changelog`, approved 8-reviewer council plan BT1–BT16). The standalone per-book timeline page (`/timeline?book=<book>`) is retired on phone, wide and ultra-wide.
  - Each book hub's **Timeline** group now shows that book's timeline in place: one "Where this book fits in the Bible story" line, then the book's events, sections, or Genesis's era rows as compact chips that spread across the width on wide screens. The repeated "Timeline" labels and blurbs are gone.
  - The **Timeline** pill in the chapter reader and on scene pages opens the whole-Bible Timeline with the book marked **You are here** and scrolled into view. Its Back button returns to the exact chapter or scene.
  - Old `/timeline?book=<book>` links redirect to the book's hub Timeline group (`/book/<book>#timeline`).
  - The Maps group's "See the timeline" link opens the hub Timeline group in place.
  - Phone fix: on the Timeline page, the floating Back pill now appears once the top Back button scrolls away (it watched the hidden wide-layout Back button before).
- **Numbers and Judges narration** (branch `preview/numbers-judges-audio`): chapter audio for all 36 chapters of Numbers and 21 chapters of Judges, on a private preview.

## [2026-12-28] James, Jonah, and Galatians chapter audio — release tag `release-2026-12-28-james-jonah-galatians-audio`

Backup tag: `backup-2026-12-28-pre-james-jonah-galatians-audio` (on `422ef3b9`, the previous live release). Barry listened to and approved this audio and gave the production go-ahead for only these three books (Dec 28, 2026).

- **James** (5 chapters), **Jonah** (4 chapters), and **Galatians** (6 chapters) now have narrated chapter audio with the moving read-along highlight. They are no longer marked "Read only · Audio coming soon".
- Each book's scenes play their part of the chapter recording.
- `CHANGELOG.md` is added, and updating it is now a required step in the Production Release Checklist.

## [2026-12-22] Home fixes and wide-screen Home and Maps — `422ef3b9`

Tag: `release-2026-12-22-home-wide-maps-a2hs` (Barry's go-live, Dec 22, 2026).

- Wide and ultra-wide Home: pop-up at-a-glance lists line up, art keeps its full 16:9 shape without cropping, and one Progress card sits in the left half beside a larger painting.
- Wide and ultra-wide Maps: the map is slightly smaller and the place legend sits to the right of the map, so readers no longer scroll down to see it.
- Add to Home Screen now lives only in the settings gear, not on Home.
- Home for readers who have started shows one Continue card; readers who have not started still see Meet Jesus; a "What's next" card appears after finishing.
- Home Listen opens the chapter reader with the moving highlight; Home shows one story card and no Meet Jesus button.
- Home council fixes H1–H4, and a Back button in the chapter play bar.

## [2026-12-21] Meet Jesus steps aside once finished — `d607f9cd`

Tag: `release-2026-12-21-meet-jesus-finished`.

- On Home, the Meet Jesus card steps aside once a reader has finished it.

## [2026-12-21] Character portraits and dashboard polish — `4c36395b`

Tag: `release-2026-12-21-portraits-and-dashboard-polish`.

- 27 approved character portraits wired across 9 books; no portraits left pending.
- D-series fixes from the 8-member dashboard review.

## [2026-12-21] Wide dashboards and art fixes — `19cee1e9`

Tag: `release-2026-12-21-wide-dashboards-and-art-fixes`.

- Interactive dashboards (Study, Home, Maps, Quizzes, Timeline, Subject Guide) on wide and ultra-wide screens (1200px and wider). Phones below 1200px keep the production layout.
- Fixed 76 scenes that span more than one chapter, reused 20 portraits where the same person appears, cleaned up 23 minor roles, and hardened the completeness gate.
- Big-screen bundles: multi-column dashboards and three-rail readers; ease of use, navigation, back-navigation, tap targets, and consistent naming across all 66 books.

## [2026-12-21] Verse of the Day links and wide-screen Maps — `ad4a8112`

Tag: `release-2026-12-21-ultrawide-maps-and-context`.

- Verse of the Day "Read in context" opens inside Emmaus for every book, never on an outside site.
- Widescreen and ultra-wide Maps: a smaller inline map with side rails, a full Map Dashboard, closer framing of the Genesis overview, and bigger, high-contrast Back and Close buttons.

## [2026-12-20] All 66 books — `b7dc52b1`

Tag: `release-2026-12-20-all-66-books`.

- Every book of the Bible can be opened. Books without narration show "Read only · Audio coming soon".
- Home lists all 27 New Testament books in grouped sections, matching the Old Testament.
- App-wide back navigation: a clear Back button at the top of every internal page, returning to the exact previous page.
- Maps standard: place pills always visible, tapped place details in a card below the map, a place pre-selected on load, and a Prev / counter / Next bar at the top of the detail card.
- Tablet layout tuning, and Meet Jesus phone polish.

## [2026-12-19] Eight-book release — `810f7dab`

Tag: `release-2026-12-19-8-books`.

- Inline scene headings inside the chapter reader, rolled out to all 8 built books; the expanded scene panel sits in its own card, separate from the Scripture.
- Leviticus and Deuteronomy narration recorded; Genesis 1–12 re-recorded; Jesus's lines in John and Luke re-recorded with a calmer, warmer delivery. Audio rebuilt as clean single-encode files.
- "In History" notes: 38 verified outside historical witnesses and archaeological finds across the 8 books.
- Fast verse jump and search; Meet Jesus 7-scene playlist.
- Promise cards for Joshua and Luke.
- Floating play/pause on desktop scene pages.

## [2026-12-12] Earlier release — `0437f272`

Tag: `release-2026-12-12`.

- Quizzes, unified reader, person pages, and wide-screen header work from the Dec 12 bundle. Galilee and Judea map narration re-recorded with the current Luke wording.
