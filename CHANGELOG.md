# Emmaus Changelog

A plain-language record of what changed in Emmaus for readers, newest first. Each release lists its date, the release commit on `main`, and its backup tag. Work that is still on private previews and not yet live is listed under **Unreleased**.

Keeping this file current is a standing step in the Production Release Checklist (`docs/book-definition-of-done.md`): every production release gets a new dated entry here before Barry is asked to approve it.

## [Unreleased]

Private preview only. Nothing below is on live production, and production stays on hold.

- **My Album + Progress redesign (next release).** Private preview only, on branch `preview/album-progress-20270102`. Nothing here is on live production.
  - **My Album on the phone** now has a few aligned controls instead of loose rows of small pills: the four sections (Cards, Favorite verses, Explore, Quizzes) sit in a 2 by 2 grid and the card-type filters in a 3 by 2 grid, all easy to tap.
  - **My Album on wide screens** is a workspace: a framed left panel holds the album count, sections, card-type filters and a list of books as buttons, and the cards fill the rest of the screen in a paged grid (Previous / Next) with no page scrolling. On Favorite verses and Explore the left panel hugs its content instead of leaving an empty frame.
  - **The Family Tree tab is gone from My Album.** The family tree now appears on each family member's character card and under Explore > Genealogy; old Family Tree links open Genealogy.
  - **Progress on wide screens** uses the full width: the Whole Bible summary is a compact strip at the top, the Old and New Testament sit side by side, and sections are compact framed rows that open with plus/minus circles. The long explanation sits behind a small plus/minus circle next to "The whole Bible". Wide screens fit on one screen, including 2048x640.
  - **Backup, sync code and move-to-another-device** moved off the Progress page to a new Settings page, `/settings/backup`, reached from a "Backup & move to another device" button on Progress and from the Settings menu. Old transfer links to `/progress#restore=...` still work and open the new page. On wide screens the backup page puts its two steps side by side, and its buttons are filled.
  - **Quizzes hub in night mode:** on phone and tablet the outer panel is now the same dark color as the page instead of a lighter warm gray.

- **Back navigation fixes, unified Back pill style, automated route gate, and wide BSB footnotes (next release).** Private preview only, on branch `preview/back-nav-20270102`.
  - **Fixed the "Back to Joel" / "Back to Psalms" wrong-label bug:** `ReturnOriginKeeper` now remembers each link's original unstamped `href`, restores persistent header/left-bar links on route change, and recomputes `?from=`/`?via=` fresh on every click. It also exempts all bottom and phone scene back controls so back links never ping-pong.
  - **Complete route coverage & no hardcoded back paths:** added `/topics` to `returnOriginPath`/`returnOrigin`, preserved `?from=`/`?via=` when switching topics in `SubjectGuideWorkspace`, wired exact-origin back targets into `TriviaQuiz` and `TriviaCheckpointQuiz`, replaced hardcoded bottom links in `TopicProductionBody` and `/ten-commandments`, standardized "Back to …" labels on `TopicBottomBack` and `SceneBottomLinks`, and removed duplicate `<FloatingBack>` mounts on `/quizzes` and `/timeline`.
  - **One consistent high-contrast Back pill at every scroll position:** removed the legacy `map-dashboard.css` override on `.floating-back` and `.maps-page > .back-btn` and unified `.back-btn`, `.floating-back`, `.reader-bar-back`, and `.story-step-phone-back` in `button-colors.css` so top and scrolled pills share the exact same solid teal fill, white text, border, and shadow in light and night, while keeping the phone bottom Back hidden until the top Back scrolls out of view.
  - **Automated back-navigation gate:** `tests/back-navigation-audit.test.ts` now scans every `src/app/**/page.tsx` route (except Home) and fails if any route lacks a back path, plus tests the stale-origin regression, `/topics` origin, unified CSS, and wide BSB footnotes.
  - **Wide scene reader BSB footnotes:** on wide screens (`>=1200px`), `BsbTextNotes` are now surfaced inside the `Notes & Recap` tab for scenes that have textual footnotes (e.g. John 7:53–8:11), keeping the compact single-row header and zero outer scroll.

- **One-screen wide scene reader and phone bottom Back fix.** On wide screens (`>=1200px`), scene pages now fit in a fixed `100dvh` Framed Parchment workspace with zero outer-page scroll (verified at Barry's `2048×640` gate through `3440×1440`, light and night): a compact single-row header holds Back, title, passage, Read chapter, Timeline, and Previous/Next; the left card frames the true 16:9 uncropped painting with Listen, View image, and synopsis; the right card provides `Scripture` (pinned narration controls + internally scrolling `>=16.5px` verses), `Notes & Recap`, and `Map` tabs. On phones (`<=860px`), the bottom Back pill inside the fixed Previous/Next bar stays hidden while the top Back button is visible and appears only after it scrolls out of view.

- **Samuel scenes and new art (next release).** Private preview only, on branch preview/samuel-art-20270102. Nothing here is on live production.
  - **1 and 2 Samuel now cover every verse with its own scene, with no overlapping scenes.** Seven new scene cards were added: Saul's Rash Oath (1 Samuel 14:24-52), The Philistines Send David Back (1 Samuel 29:1-11), The Battle at Gibeon (2 Samuel 2:12-32), The Capture of Rabbah (2 Samuel 12:26-31), The Philistine Giants (2 Samuel 21:15-22), David's Last Words (2 Samuel 23:1-7) and David's Mighty Men (2 Samuel 23:8-39). The combined "David's Last Words and Mighty Men" scene was split into the two chapter 23 scenes. Neighboring scenes that had stretched over these verses were trimmed back to their own passage. 1 Samuel now has 31 scenes and 2 Samuel has 28.
  - **12 approved Samuel paintings** are wired in: the seven new scenes, plus new paintings on David Rescues Keilah, David Among the Philistines, David's Victories, War with the Ammonites and Arameans (the v3 painting) and Sheba's Rebellion. Each has a desktop 1280×720 and a phone 640×360 WebP.
  - **15 approved portrait repaints** replace the earlier portraits and keep their card IDs. Luke's Mary now shows the new young Mary at the annunciation; other books keep the shared older Mary portrait. Joshua's Exodus portrait is shared by Exodus and Joshua.
  - **31 approved scene repaints** (62 files) replace earlier scene paintings and keep their card IDs.
  - **Narration** was recorded for three new 2 Samuel scenes: The Capture of Rabbah, David's Last Words and The Philistine Giants. These scenes now show Listen. The other new or newly painted Samuel scenes stay read-only for now, because recording them would take the ElevenLabs balance below the 5,000-credit reserve.
  - **Fixes found while checking the new art:** on scenes with no Listen button, "View image" no longer sits on top of the "Narration ... coming later" note and stays on one line. On mid-width landscape screens such as 1024x768, the scene painting is no longer cropped at the top and bottom. Small uppercase labels on the book hub and person pages now meet the 12px label and 13px control minimums.

- **Explore round 3 and Framed Parchment (style A).** Private preview only. On phone and tablet, the Subject Guide search and group pills now sit above the key verses. Timeline search and era pills are compact, so the first era is on the first phone screen. Maps Prev/Next and the quiz Open buttons are solid teal. After scrolling, the floating Back pill sits on a solid strip at the bottom and no longer covers the content, and the page keeps its place. At 3440x1440, Plans, Quizzes and What's on your mind fill the lower part of the screen. Barry picked style A, Framed Parchment: a deeper tan page, near-white cards with warm-brown borders, a double frame around the map, darker headings, and stronger teal and rust, in light and night, without changing the layout. The night Home "What's on your mind" panel is dark instead of cream. Phone and tablet Settings buttons are solid. Laptop Home "Read & Listen" and "All 7 scenes" are 13px.

- **Skipped verses closed in 9 books** (branch `preview/skipped-verses-full-coverage`, private preview only). 1 Samuel, 2 Samuel, 1 Kings, 2 Chronicles, Ezekiel, Isaiah, Jeremiah, Proverbs, and Psalms now give every chapter and verse its own illustrated scene.
  - **194 new scene paintings** (desktop 1280×720 and phone 640×360 WebP) fill the verses that had no scene: 1 Samuel 2, 2 Samuel 4, 1 Kings 9, 2 Chronicles 18, Ezekiel 26, Jeremiah 31, Isaiah 43, Proverbs 15, Psalms 46. In Psalms the new scenes group neighboring psalms, and in Proverbs they follow the book's thematic scenes.
  - **30 natural extensions** widen an existing scene to the rest of the same episode, such as 1 Samuel 14:1-52 and Psalms 42-43, without new art.
  - Each new scene has its study notes, a speaker-tagged narration script for dialogue styling, an ambient sound tag, and its place on the book's map.
  - The completeness check now fails `--strict` when any verse of a book is not in a built scene, and this is listed in the Production Release Checklist.


- **Walkers-apart logo, and phone and tablet Explore fixes.** Private preview only. The walkers-apart Emmaus mark sits left of the wordmark: 40px in the wide left bar, 38px on phone, 46px on tablet, and about 25px in the collapsed rail in place of the letter E, in light and night. On phone and tablet, Maps shows the map picture first, with the legend below it, then a search box, filled jump pills (All, Old T., New T., Journeys) and Old Testament / New Testament sections that open with plus/minus circles. The Subject Guide keeps the subject first and adds a filled “Browse or search subjects” button that jumps to the same search, group pills and plus/minus sections. Quizzes use a search box, Old Testament / New Testament pills, and testament sections with plus/minus circles, two cards per row on phone. Timeline adds a search box and a row of era pills, keeps the eras on the first screen, and keeps My Album and Progress after the eras. Crisis care shows the feeling groups sooner and the search placeholder is no longer cut off. Plans shows the first plan card on the first phone screen. Wide Quizzes no longer reports a hidden tall document height.
- **Screen and review standard.** The book definition of done and the Production Release Checklist now include a Screen and review standard: every build, mockup and review is checked and shown at ten sizes (390x844, 820x1180, 1024x768, 1280x720, 1366x768, 1920x940, 2048x640, 2560x880, 3440x1440 and 1080x1920) in light and night, with a contact sheet of every size; every council review lists all 8 reviewers separately with their own score and specific problems, logs every point in the action-item list, and calls out anything not fully fixed with the reason; and new pages are designed phone-first. It also records the assembly line: each item moves through phone-first plan and mockup, council on the mockup, build, self-check, per-reviewer council to 9+, gates, private preview and Drive link, Barry's review, then the Production Release Checklist and his explicit go, and the item at the front finishes before a new one starts.
- **Explore pages on one screen.** On wide screens (1200px and up), What's on your mind, Plans, Timeline, Quizzes, Subject Guide and Maps fit on one screen without scrolling the page; lists and Scripture panels scroll inside themselves. Map chips wrap instead of being cut off. The 988 and 911 buttons are filled teal. On phone and tablet, 988 and 911 now sit on the first screen of What's on your mind. Private preview only.
- **Reader scene cards.** On wide screens the chapter reader shows inline scene headings with plus/minus circles, and the right panel shows the selected scene: a 16:9 uncropped painting, title, summary, Why it matters, People and Places, key verse, Jump to verse and Full scene view, plus a next-scene or Coming up card so the panel is not left blank. The left chapter panel adds Later in <Book> cards when there is room, without repeating the scenes already shown on the right. On rotated monitors the scene panel sits under the Scripture. Portrait tablets get full-width Scripture with inline expandable scene cards, and the blank Scripture area on 1024×1366 and 834×1194 is fixed. Phone is unchanged. Private preview only.
- **Home layout fixes and button hover.** Laptop Home story choices are readable painted rows instead of faint dome thumbnails; the Begin title stays on one line and no longer sits under the Begin button at 1920px; finished-Meet-Jesus next-step labels are no longer clipped; book-hub chapter numbers no longer show outside the tiles. "Full guide & crisis care" is a rounded tinted-teal pill, and button-styled controls no longer underline on hover or focus, in light and night.
- **Wide left navigation bar & icon rail.** At `>=1200px`, replaced the top navigation bar with a 196px labeled left bar (READ: Home, Books (66), Search & Jump, Reading Plans; EXPLORE: Maps, Timeline, Quizzes, Subject Guide; YOURS: My Album, Progress; footer Night Mode and Settings), collapsing to a 56px icon rail inside book hubs and chapter reader with a plus/minus-circle overlay over a dim scrim.
- **Mode-aware Home & vertical screen layouts.** Home adapts across four reader states (new reader, mid Meet Jesus, finished Meet Jesus, active reading plan) with `?from=home` Back navigation from Go to a verse. Added `HomeTallShelf` and tall book-hub painted scenes for rotated portrait monitors (`1200×1920`, `1440×2560`), plus `HomeTabletTallFill` and whole-thumbnail wrapping on portrait tablets (`768–1199px`).
- **App-wide button visibility & zero floating controls on wide.** Added a consistent teal button treatment (`button-colors.css`): solid teal Back buttons with white text and tinted teal secondary/outline buttons with teal borders and high-contrast text (AA+ in light and night modes, gold focus ring, minimum 13px control text including phone playback speed chips). Disabled floating Back controls on `>=1200px` so floating controls stay on phone and tablet only.
- **Wide Home dashboard.** On wide screens Home is a painting stage beside a dashboard: Start and Verse of the Day on the first row, What's on your mind today across the next row, then Go to a verse, then Explore. What's on your mind uses the warm tinted band, with the pastoral lead-in above a centered italic verse between thin gold rules, and Read in context plus Full guide & crisis care below. Go to a verse has Old Testament / New Testament, Book, Chapter, and Verse, with Whole chapter as the first verse choice. The Water into Wine painting is the pour-fix Cana painting. Private preview only.

- **Wide Home, one screen.** On wide screens the Jump into any chapter card and its Genesis chapter panel are gone. What's on your mind today fills the middle column. The left column drops the Your Daily Workspace label, keeps "Walk through Scripture at your own pace" on one line, and puts Meet Jesus and Start a Reading Plan on one row, with Verse of the Day and the quick links under them. The page does not scroll at 2048×640 or 2560×880.
- **Books menu chapter and verse picker.** On wide screens, choosing a book in the header Books menu opens a compact chapter grid, then a verse grid, and goes to that verse. Phone still opens the book.
- **Quieter wide Home structure.** Thin dividers between the columns, a rule under section labels, slightly stronger card borders, and a small gold accent beside Verse of the Day, What's on your mind today, and Meet Jesus. Wide buttons are a notch smaller, still at least 32px tall.

- **Short wide Home fits without clipping.** At Barry's 2048×730 and 2048×760 view, the daily buttons, Verse of the Day with Read in context, What's on your mind today, and the Meet Jesus scene chips stay inside their cards. The page does not scroll at those heights. Below about 660px tall, Home scrolls instead of slicing cards.
- **What's on your mind today.** The Home feelings card no longer says Pastoral Guide.
- **Meet Jesus header.** On wide screens the header reads "Meet Jesus · 7 stories", and the scene title appears once, under the painting, with its reference.
- **Smaller wide headings.** Wide Home card headings use a shared smaller scale (about 28px page titles).
- **Meet Jesus painting frame.** The Home painting has a thin frame and space above and below it, still 16:9 and uncropped, and loads the 1280px painting on wide screens.
- **New Cana painting.** Water into Wine now uses the scattered-oil-lamps painting. The Mary, moment, and Cana vignettes were re-cropped from it. Scene and card IDs are unchanged.
- **Old Testament and New Testament buttons.** In Jump into any chapter, both buttons clear the book filter and switch the book pills, and the chosen testament is marked pressed.

- **Wide Home fills the screen.** On wide screens the three Home columns stretch down to a thin footer. The book pills in Jump into any chapter stop on a whole row, and the rest stay behind All 66 list. On tall wide screens the book list shows more whole rows, all of Genesis's chapters stay visible, and What's on your mind shows the full passage plus its other key verse.
- **Wide Home polish.** The left quick links stay fully visible at 1920×960, including My Album and Progress, in three columns. The Genesis chapter numbers stay inside Jump into any chapter. On tall wide screens the quick links sit at the bottom of the left column so the column bottoms line up.
- **Wide Home fits on one screen.** At 1920×960 and 3440×1300, Home keeps the daily reading on the left, Jump into any chapter with "What's on your mind?" under it in the center, and Meet Jesus on the right. The quick links sit at the bottom of the left column, and the footer is one thin line. The page does not scroll past the screen.
- **One book list on wide Home.** From 1200px up, the repeated Old and New Testament at-a-glance lists are hidden. Phone still shows them.
- **Browse books opens the Books menu.** On phone, Browse books opens the header Books list at the top instead of jumping down to collapsed at-a-glance rows.
- **Settings label.** The header gear now shows the word Settings.
- **Home pills are solid buttons.** Home shortcut, feeling, scene, and book pills use the same solid fill as Continue, in light and dark mode.
- **"What's on your mind?" stays on one line.** The phone pill uses slightly smaller text so it matches the other pills.
- **Finished painted scenes are marked.** A small quiet check sits in the corner of a finished scene tile. Unfinished scenes stay first, with no extra rows.
- **Follow along stays clear of play.** On phone scenes, Follow along sits beside the floating play button and above the bottom Back pill. Both keep a 44px tap target.
- **Home opens at the top.** Home starts at the top of the page, including when the reader comes back with the browser Back or Forward button.

- **Focus view pops the text forward.** On wide screens (1200px and up), Focus view no longer removes the side panels. The reading pane widens, lifts slightly, and uses larger type, while the left and right panels stay in place and fade back. Tapping a faded panel, or the Study view | Focus view switch, returns to Study view. The hint reads "Focus view: Bring the text forward". Phone and tablet are unchanged.
- **One plus/minus circle for expandable sections.** Scene headings, Old and New Testament at-a-glance sections, book hub sections, Go Deeper, My Album shelves, map legend, cross references, progress sections, "More from this scene", On your mind, About this book, overview accordions, and "In plain words" now use the same plus/minus circle: plus when closed, minus when open. Dropdown menus that open a list keep their caret.
- **The LORD is not listed among the people.** "The LORD", "God", and "God the Father" no longer appear in People or Cast lists, collectible-card people lists, My Album portraits, chapter People, or scene and book Who chips. James, Brother of the Lord, Abraham, the angel of the LORD, and similar people stay. The shared LORD card record stays in the registry so card ids and unlocks are unchanged. His presence stays in the paintings and the text.
- **Speed pills stay on one line.** At 1200-1440px the four speeds (0.75x, 1x, 1.25x, 1.5x) sit on the same line as Back and Listen, without overlapping the play button, and keep a 44px tap height.
- **Ultra-wide Quiz tab.** At 2200px and wider, the chapter Quiz becomes a card about 520px wide with a "Verse behind this question" card beside it. Before an answer it shows progress through questions 1-5. After an answer it shows the Berean Standard Bible verse, the explanation, and a link to that verse. At 1920px the quiz is unchanged.

The skipped-verses scene coverage work (`preview/skipped-verses-full-coverage`) is still a private preview and is not part of this release.

## [2026-12-28] All approved previews, plus Philippians and 1 Peter audio — release tag `release-2026-12-28-all-previews`

Backup tag: `backup-2026-12-28-pre-all-previews` (on `f7f83388`, the previous live release). Barry said "I mean release everything" (Dec 28, 2026, 3:22 PM CT) and then approved the 1 Peter 2:24–25 retake.

- **New Testament at a glance can be listened to.** Each of the 27 New Testament books on Home's at-a-glance list has its own Listen button that plays that book's short introduction and then stops. Intros never move on to the next book by themselves, and there is no "Listen to all" button.
- **Luke's introduction ending.** Luke's at-a-glance introduction now ends with "...the poor, the outsider, and the forgotten." The old closing line about listening to chapters 1–12 is gone, in both the recording and the text on the page.
- **Philippians and 1 Peter chapter audio.** All 4 chapters of Philippians and all 5 chapters of 1 Peter now have narration with the moving read-along highlight, and are no longer marked "Read only · Audio coming soon". 1 Peter chapter 2 uses the approved retake of verses 24–25.
- **Numbers and Judges narration.** Chapter audio for all 36 chapters of Numbers and all 21 chapters of Judges. The Narrator is no longer listed in the Numbers cast.
- **Seven new Numbers character portraits.** Caleb, Phinehas, Korah, Balaam, Balak, the daughters of Zelophehad, and Hobab have the approved repainted portraits, each standing in a living biblical setting.
- **One portrait per person.** A canonical character registry names all 368 biblical people and groups, so a person who appears in several books shows the same portrait everywhere (apart from registered age or ministry stages). The seven new Numbers portraits are the ones shown for those people. Three shared card ids were split so different people no longer collide, and the Narrator was removed from the cast lists that still had it.
- **Left control panel on wide screens.** On wide and ultra-wide screens, book hubs and the chapter reader have a left control panel for moving around the book, and the outer page stays within the screen.
- **Wide chapter reader.** Narrated chapters scroll properly on wide screens, the "Done" button under the Scripture column is compact, and People portraits are shown uncropped. The LORD is shown only as light.
- **Cleaner wide-screen chapter reader.** The chapter title and chapter switcher now share the top row with the chapter count and a clear **Study view | Focus view** switch, so the reading pane starts level with the side panels. Focus view shows one centered column of slightly larger text and hides the Timeline button. The chapter text scrolls inside the reading pane in both views.
- **Uncropped wide-screen media and smaller buttons.** Scene paintings keep their full 16:9 shape, maps keep a consistent 4:3 shape, and portraits show the whole head and hair. Quiz answers and other buttons are sized to their text.
- **New playback speeds.** Narration speeds are now 0.75×, 1×, 1.25× and 1.5×. The 2× option is removed, and a saved 2× preference becomes 1.5×.
- **Ultra-wide Home.** At 1800px and wider, Home uses three columns: the daily reading, Jump into any chapter, and Meet Jesus. The Read button and the at-a-glance buttons are sized to their content.
- **At-a-glance sections look clickable.** The Old and New Testament at-a-glance headers are tinted, bordered rows with a Show/Hide chevron.
- **Book timeline moved into the book hub.** The separate one-book timeline page is retired. Each book hub's Timeline group shows that book's timeline, and the Timeline pill in a chapter or scene opens the whole-Bible timeline with "You are here" and a Back button to the exact chapter or scene. Old one-book timeline links redirect to the hub. The whole-Bible era timeline stays.
- **Scripture accuracy fixes.** 59 scripture-accuracy problems were corrected, including speaker attributions, card quotations restored to the exact Bible wording, and scene ranges, and the accuracy checker itself was improved.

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
