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
