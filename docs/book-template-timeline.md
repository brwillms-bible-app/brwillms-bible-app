# Book template: timeline link

This is a standing requirement for every book, including books built later (Judges, 1 and 2 Samuel, 1 Kings, and beyond). Approved by Barry on Dec 6, 2026. It is enforced by `tests/book-conformance.test.ts` and shipped by the Map-section link and `/timeline?book=<slug>`.

## What every new book must have

1. **`timelineIds`** on the book index (`src/data/books/<slug>.json`): one or more era ids from `src/data/timeline/periods.json` (for example `"exodus"` or `"conquest-judges"`).
2. **Every scene** must include `id`, `title`, `reference`, `order`, `timelineId`, `era`, and `status`. `order` is the story order inside this book. `timelineId` must match one of the book's `timelineIds`. Do not add year or date fields; captions stay approximate prose.
3. **A Media timeline entry is recommended**, not required for the link to appear:

   ```json
   {
     "id": "<slug>-timeline",
     "kind": "timeline",
     "title": "A short book-specific heading",
     "blurb": "Where this book sits, in plain words. Dates are approximate."
   }
   ```

   If this entry is missing, the screen heading falls back to "{Book} in order" and the period caption or `glance.when`.

## Where it plugs in

- **Scaffold** (`scripts/books/scaffold-book.py`): writes `timelineId`, `era`, and `order` on every scene from `scripts/books/scaffold/<slug>.json` (`timelineId`), writes `timelineIds` on the book index (and stops if an id is not in `periods.json`), and adds a default Media timeline item (title `"{Book} in order"` or `timelineTitle` from the scaffold json, blurb from `glance.when`) instead of `"media": []`.
- **Book JSON**: the fields above. The Map-section link is standard hub UI; it should not be copied into every book file.
- **Conformance** (`tests/book-conformance.test.ts`): for every book with at least one scene, require `timelineIds` to resolve to `periods.json`, and require every scene to have `order` and a `timelineId` in that list. Do not fail a book only because it has no Media timeline item. Do not require a timeline link on books with no scenes.

## If a book's data is not ready

- **No scenes yet** (Luke today): hide the "See the timeline" link. Do not show a disabled or empty control.
- **Scenes exist but there is no Media timeline item** (Joshua today): still show the link. Use the fallback heading and the scenes in `order`.
- **Book not enabled yet** (Numbers, Judges, 1 and 2 Samuel, 1 Kings today): keep the data in the template so the link is ready when the book is turned on. Neighbor hints may name a not-yet-enabled book, but only enabled books should be tappable.

## What the standard control does

On every book hub (and in the Maps group on a landing page such as Ruth), the Map section includes a "See the timeline" link that opens this book's events in story order. A "See the whole story" control zooms out to the existing whole-Bible timeline (`/timeline`), with this book highlighted. Back returns to the book Map section.

## Screens and URLs

| Screen | URL | What it shows |
| --- | --- | --- |
| Map section link | `/book/<slug>#hub-map` | "See the timeline", under the map intro and above the map canvas. Generic: `JourneyOverviewMap` renders it for any book with built scenes. |
| Book timeline | `/timeline?book=<slug>` | The Media timeline title (or "{Book} in order"), blurb, era pill, "See the whole story", Before / Here / After books, then the book's built scenes in `order` with thumbnail and reference. A book that spans several eras (Genesis) is grouped under each era heading. Back goes to `/book/<slug>#hub-map`. |
| Zoom-out | `/timeline?book=<slug>&view=whole#you-are-here` | The whole-Bible timeline with that book's rows expanded and marked "You are here". Back goes to the book timeline. |

An unknown slug, or a book with no built scenes, shows the whole-Bible timeline instead. The hub opens the Map accordion when the page loads with `#hub-map` (also `#story-grid`, `#hub-cast`, `#hub-discuss`), so Back lands on the open Map section.

## Neighbor books

Before and After come from the canonical 66-book order (`switcherBookList`). Only books that are enabled (`builtBookSlugs`) are tappable and say "Open the book"; the rest are dashed and say "Not open yet". Genesis has no Before.

## Rules that stay true

- No years or dates are shown anywhere on these screens. The data has none; keep captions as approximate prose.
- Palette is parchment, teal, sage, rust, and gold; the link matches the Map pills, the zoom-out matches the rust outline buttons.
- Do not add per-book code for any of this. If a new book needs something special, change the shared component.

## Checklist when you add a book

1. `timelineIds` on the book index; every scene has `order` and a `timelineId` from that list.
2. Optional: a short book-specific Media timeline `title` and `blurb` (the scaffold writes a default).
3. Run `npx vitest run tests/book-conformance.test.ts tests/book-timeline.test.ts`.
4. Open `/book/<slug>#hub-map` and `/timeline?book=<slug>` on a phone-width screen in light and dark.
