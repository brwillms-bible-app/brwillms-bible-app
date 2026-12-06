# Product decisions

A dated log of choices that should stay consistent across books and releases. Later notes add to this file; they do not silently rewrite earlier ones.

## 5 December 2026 — One narrator card and one God card, shown in every book's cast list

**Decision (Barry, clarified 5 December 2026, 7:27 AM CT):** There is one narrator card and one God card in the data. They are not copied per book. The same two cards appear in the “Who’s in this book” list of every book (including Deuteronomy and Luke). My Album counts each card once.

This clarification replaces an earlier 5 December idea that the pair should unlock once at the start and not be repeated on later book hubs, and it also replaces a brief 7:26 AM CT direction to create separate per-book card instances. Both of those were reversed the same morning.

**How it works**

- The only card records are the existing Genesis cards, `char-narrator` and `char-the_lord`. They reuse the guide portrait and the light-only LORD art (God is shown only as light, cloud, or a voice).
- Every book’s roster points at those same card ids (`cardId`). There are no `char-narrator-exodus` (or similar) copies, and none are added for Deuteronomy or Luke.
- Both cards stay tied to the first scene, Genesis **Day One: Light Shines** (`creation-light`). They unlock when that scene is finished, which is the same “finish a scene to unlock” rule the rest of the album uses, and they then appear unlocked on every book’s list.
- In My Album they live under Genesis and are counted once. Book hubs show them at the top of each “Who’s in this book” list.

Dated 5 December 2026.

## Confirmed product decision — December 5, 2026

**Promise cards in My Album**

Barry confirmed:

- The 46 promise cards stay visible in My Album as cards to earn.
- About two per book is the intended density for books going forward.
- They unlock from the book's first scene.
- In Exodus they unlock from the burning bush, where God speaks.

### Notes on today's data

The 46 cards were not hidden and were not removed. They already appear in My Album on the book shelves, with a Promise type badge once earned. There is no separate Promises filter or "God's promises" heading in the album.

Current counts are higher than two per book in the books that already have cards:

| Book | Promise cards |
|---|---|
| Genesis | 8 |
| Exodus | 18 |
| Leviticus | 3 |
| Ruth | 1 |
| John | 16 |

Other books in the app do not yet have promise cards. New cards should aim for about two per book.

Before this decision, each promise card unlocked on the scene where that promise is spoken. Unlock rules were aligned to the decision above: the card still points at that story scene after it is earned, but it is earned when the reader finishes the book's first scene, or, in Exodus, The Burning Bush.

### Spec confirmed on the 7:48 AM call, December 5, 2026

Barry confirmed the spec above on the call and asked for it to be built for every book currently in the app (Genesis, Exodus, Leviticus, Ruth, John). The rule lives in `unlockSceneIdFor` in `src/lib/cards.ts`: a promise card unlocks from its book's first scene, and `PROMISE_UNLOCK_SCENE_OVERRIDES` holds the only exception (Exodus, the burning bush). Books added later pick up the first-scene rule with no code change. Numbers, Deuteronomy, Joshua, Judges, 1 Samuel, 2 Samuel, 1 Kings and Luke have no promise cards yet and are not in the album.

Unlock scenes: Genesis, Day One: Light Shines. Exodus, The Burning Bush. Leviticus, Called from the Tent. Ruth, To Moab. John, The Word Became Flesh.

Existing counts were not trimmed to two per book; see the table above. Ruth is below two (1).

## Book timeline link and card: standard for every book (Dec 6, 2026)

Barry approved a book-scoped timeline as part of the standard book template, then asked for a compact version. Every book with built scenes gets a "See the timeline" link in its Map section. It opens `/timeline?book=<slug>`: the generated heading "The Book of [Name] timeline" (never hand-written), then one 96px card with the era phrase, dots, and a List toggle (no summary line on the card). Short books show one dot per event; long books show 5 to 10 section dots that swap in their events inside the same card; a book with no data shows one era dot. "See the whole story" zooms out to the full timeline with the book marked "You are here". Books not built yet (Judges, 1 and 2 Samuel, 1 Kings, and later) get it from their data alone. No dates are shown. Details and the checklist for new books: `docs/book-template-timeline.md`.
