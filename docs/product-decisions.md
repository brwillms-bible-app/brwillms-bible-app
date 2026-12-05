# Product decisions

Dated confirmations from Barry. These are the source of record for later work. They do not change the live site by themselves.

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
