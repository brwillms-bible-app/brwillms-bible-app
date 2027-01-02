# Offline mode: phone-first plan and mockup (2027-01-02)

Branch `preview/offline-20270102`, from `preview/go-deeper-20270102` @ a922b6a6.

## What already exists

- `src/app/manifest.ts` gives the installable manifest (name, icons, standalone). `appleWebApp` is set in the root layout.
- There is **no service worker**. The compliance tests (`tests/compliance.test.ts`, `tests/screen-wake-lock.test.ts`) currently assert that `public/` has no `sw.js`. Those assertions get narrowed so the offline worker is allowed, while the ESV rule stays: ESV API responses (`/api/esv/*`, and `/api/passage` with `translation=esv`) are never cached.
- Scripture is the public-domain BSB, rendered into the page HTML on the server. Scene readers also fetch `/api/passage` (BSB/KJV/WEB/ASV) after "Start".
- Phone-size art already exists: 2,298 `*-phone.webp` files, 123 MB in total.

## Approved design (Barry, Jan 1, 2027) and how it is built

| Design point | Build |
|---|---|
| App shell and all Scripture text always work offline | On first visit the worker precaches the shell (Home, Settings, Offline & storage, the offline pages, CSS, JS, fonts, icons) and a compact copy of the whole BSB (about 4 MB). Any chapter opened offline that is not cached is shown as plain Scripture text from that copy. |
| Opening a book saves its phone art and narration | A small client component notices `/book/<slug>`, `/scene/<id>` and chapter pages, and asks the worker to save that book: hub, scenes, chapters, phone art, narration. |
| Reading plan: prefetch the next few days | The client reads `pba.readingPlan.v1`, works out today's and the next 3 days' passages, and asks the worker to save those chapters, scenes, phone art and audio. |
| Heavy readers get more cached ahead | Page views are counted on the device. After 40 views the reader is "heavy": plan-ahead grows from 3 to 7 days, and the 2 most recently opened books are kept. |
| Sensible storage | Phone art only. Media budget 150 MB (heavy: 300 MB), and never more than 25% of the space the browser reports as free through `navigator.storage.estimate()`. LRU eviction by book, never the current book or plan-ahead days. Persistent storage is requested once, only after the reader has opened a book. |
| Save-data / metered | If `navigator.connection.saveData` is on, or the connection is 2g, big media is not prefetched unless the reader turns on "Also save pictures and narration on limited or metered data" in Settings. Pages and text are still saved. |
| Calm status | A small "✓ Saved for offline" line on book hubs once the book is saved. Settings → Offline & storage shows space used, saved books, the metered-data choice and a filled "Remove downloads" button. No banners. |
| Offline fallback | An uncached page opened offline shows a friendly "This page isn't saved on this device" card with Back, Go to Home and Read Scripture. Chapter pages show the Scripture text instead. |
| Clean updates | Caches are named with the build id. A new deploy installs a new worker, deletes old shell and page caches, keeps saved media, and refreshes saved pages in the background. |

## Screens (phone first)

- **/settings** (new): a short Settings page with links to Backup & move to another device, Reading plans and Progress, then the **Offline & storage** card. On wide screens the two cards sit side by side.
- **Book hub**: a quiet "✓ Saved for offline" line under the tagline, only when the book is fully saved.
- **Offline fallback** and **offline Scripture reader**.

Mockups: `/workspace/emmaus-qa/offline-20270102/mockup/mockup-{settings,hub,fallback,reader}-{390x844,2048x640}.png`.

## Final implementation notes

- Reading plans save only the chapters, scenes, phone-size art and narration for today and the next 3 days (7 for frequent readers), not every whole book.
- After 40 page views, a frequent reader also gets nearby chapters and the start of the next book saved ahead.
- The worker script URL includes the build id. Essential offline files and Scripture are stored with the versioned app shell, so removing downloads does not remove them.
- Run `node scripts/qa/offline-check.mjs [base-url]` against a production build to check offline behavior.
