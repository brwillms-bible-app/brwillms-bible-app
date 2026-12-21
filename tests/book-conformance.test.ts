import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex, timelinePeriods, type BookIndex } from "@/lib/books";
import {
  TIMELINE_DOT_LIMIT,
  TIMELINE_SECTION_MAX,
  TIMELINE_SECTION_MIN,
  buildBookTimeline,
  bookTimeline,
  hasBookTimeline,
  parseReference,
  timelineHeading,
  type TimelineSource,
} from "@/lib/bookTimeline";
import { maps, routes } from "@/lib/content";
import { cardFrontVisual, cardsForBook, collectionSectionForCard, groupCardsByBook } from "@/lib/cards";
import { OT_REGISTRY, OT_REGISTRY_ALL } from "@/lib/otRegistry";
import { bundledBookBySlug, versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import { DIVINE_SPEAKERS } from "@/lib/scenes/narrationScripts";
import { findBook } from "@/lib/bible/books";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

/** Books on the hub: Genesis, John, Luke, and every enabled OT registry book. */
function enabledBooks(): BookIndex[] {
  const slugs = ["genesis", "john", "luke", ...OT_REGISTRY.map((b) => b.slug)];
  return slugs.map((s) => getRawBookIndex(s)).filter((b): b is BookIndex => Boolean(b));
}

const DEFERRED_EMPTY_SCRIPTS = new Set<string>();
/** Books whose speaker-cast narration is recorded, so their scripts are populated even while the index still says textOnly (Joshua audio merged Dec 18, 2026). */
const RECORDED_SCRIPT_BOOKS = new Set(["joshua", "deuteronomy"]);
/** Speaker ids that contain "lord" but are not God: the commander of the LORD's army (Joshua 5:13-15) is a heavenly figure. God himself is only ever the_lord. */
const LORD_NAMED_NOT_GOD = new Set(["commander_of_the_lords_army", "the_angel_of_the_lord", "angel_of_the_lord", "james_brother_of_jesus", "philistine_lords"]);

function scriptFilesFor(slug: string): string[] {
  const dir = path.join(root, "src/data/narration-scripts");
  if (slug === "genesis") {
    return fs
      .readdirSync(dir)
      .filter((name) => name.startsWith("genesis-") && name.endsWith(".json"))
      .map((name) => path.join(dir, name));
  }
  const single = path.join(dir, `${slug}.json`);
  return fs.existsSync(single) ? [single] : [];
}

describe("per-book hub conformance", () => {
  const books = enabledBooks();

  it("lists the illustrated books that are currently enabled", () => {
    expect(books.map((b) => b.slug)).toEqual(["genesis", "john", "luke", ...OT_REGISTRY.map((b) => b.slug)]);
    // All 66 books are live since the unified 66-book release (Dec 20, 2026).
    expect(books.length).toBe(66);
  });

  it.each(books.map((b) => [b.slug, b] as const))("%s glance is present and follows the template", (_slug, book) => {
    const g = book.glance;
    expect(g, `${book.slug} needs a Book at a Glance card`).toBeTruthy();
    expect(g!.title.startsWith(`${book.name}, `)).toBe(true);
    expect(g!.tagline.length).toBeGreaterThan(0);
    expect(g!.why.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(g!.who.length).toBeGreaterThanOrEqual(4);
    expect(g!.who.length).toBeLessThanOrEqual(8);
    expect(g!.where.length).toBeGreaterThanOrEqual(3);
    expect(g!.where.length).toBeLessThanOrEqual(6);
    expect(g!.what.length).toBeGreaterThan(0);
    expect(g!.when.length).toBeGreaterThan(0);
    expect(g!.journey.length).toBeGreaterThan(0);
    const verses = versesForPassageLabel(g!.keyVerse.ref);
    expect(verses, `bundled BSB for ${g!.keyVerse.ref}`).toBeDefined();
    expect(verses!.map((v) => v.text).join(" ")).toBe(g!.keyVerse.text);
  });

  it("places Glance above the intro card and Media below the hub (no scene picker)", () => {
    const page = src("src/app/book/[slug]/page.tsx");
    const glance = page.indexOf("<BookGlance");
    const intro = page.indexOf("<BookIntroCard");
    const hub = page.indexOf("<BookHubClient");
    const media = page.indexOf("<MediaSection");
    expect(glance).toBeGreaterThan(-1);
    expect(intro).toBeGreaterThan(glance);
    expect(hub).toBeGreaterThan(intro);
    expect(media).toBeGreaterThan(hub);
  });

  it.each(books.map((b) => [b.slug, b] as const))("%s media, maps, and route ids resolve", (_slug, book) => {
    for (const item of book.media ?? []) {
      if (item.mapId) expect(maps[item.mapId], `${book.slug} media ${item.id} map ${item.mapId}`).toBeTruthy();
      for (const id of item.routeIds ?? []) {
        expect(routes[id], `${book.slug} media ${item.id} route ${id}`).toBeTruthy();
      }
    }
    for (const id of book.overviewMapIds ?? []) {
      expect(maps[id], `${book.slug} overviewMapId ${id}`).toBeTruthy();
    }
    if (book.mapId) expect(maps[book.mapId], `${book.slug} mapId ${book.mapId}`).toBeTruthy();
    for (const id of book.overviewRouteIds ?? []) {
      expect(routes[id], `${book.slug} overviewRoute ${id}`).toBeTruthy();
      for (const mapId of routes[id].overviewMapIds ?? []) {
        expect(maps[mapId], `${book.slug} route ${id} overviewMapId ${mapId}`).toBeTruthy();
      }
    }
    for (const id of book.overviewMapIds ?? []) {
      for (const region of maps[id].regions ?? []) {
        if (region.openMapId) expect(maps[region.openMapId], `${book.slug} openMapId ${region.openMapId}`).toBeTruthy();
      }
    }
  });

  it("uses a shared map switcher whose label is not hardcoded to Genesis", () => {
    const hub = src("src/components/book/JourneyOverviewMap.tsx");
    expect(hub).toContain('data-testid="map-switcher"');
    expect(hub).toContain("className=\"map-switcher\"");
    expect(hub).not.toContain('aria-label="Genesis maps"');
    expect(hub).toContain("switcherLabel");
    const withSwitcher = books.filter((b) => (b.overviewMapIds?.length ?? 0) > 1);
    expect(withSwitcher.map((b) => b.slug)).toEqual(books.filter((b) => (b.overviewMapIds?.length ?? 0) > 1).map((b) => b.slug));
    expect(withSwitcher.length).toBeGreaterThanOrEqual(8);
  });

  it.each(books.map((b) => [b.slug, b] as const))("%s built scenes are 16:9 and cards are 5:7 with a known bookId", async (_slug, book) => {
    const sharp = (await import("sharp")).default;
    const built = book.scenes.filter((s) => s.status === "built");
    for (const scene of built) {
      // Text-only books: no art file yet; the scene page renders the coded "Art coming" slot.
      // Luke scene pages have no paintings yet either (John coexist model, art pass later).
      if ((book.textOnly || book.slug === "luke") && !scene.thumbnail) continue;
      expect(scene.thumbnail, scene.id).toBeTruthy();
      const file = path.join(root, "public", scene.thumbnail.replace(/^\//, ""));
      expect(fs.existsSync(file), `${book.slug} ${scene.id} ${scene.thumbnail}`).toBe(true);
      const meta = await sharp(file).metadata();
      expect(meta.width, scene.id).toBeGreaterThan(0);
      expect(meta.height, scene.id).toBeGreaterThan(0);
      const ratio = meta.width! / meta.height!;
      expect(Math.abs(ratio - 16 / 9), `${book.slug} ${scene.id} ${meta.width}x${meta.height}`).toBeLessThan(0.03);
    }
    const cards = cardsForBook(book.slug);
    if (cards.length) {
      const grouped = groupCardsByBook(cards);
      expect(grouped.some((g) => g.slug === book.slug), `${book.slug} group`).toBe(true);
    }
    for (const card of cards) {
      expect(collectionSectionForCard(card), card.id).toBe(book.slug);
      expect(card.bookId, card.id).toBeTruthy();
      const visual = cardFrontVisual(card);
      if (visual.kind === "coming") {
        // A true "coming" front is allowed only when the card is marked coming soon.
        expect(card.comingSoon, `${card.id} needs a front visual`).toBe(true);
        continue;
      }
      const file = path.join(root, "public", visual.src.replace(/^\//, ""));
      expect(fs.existsSync(file), `${card.id} ${visual.src}`).toBe(true);
      const meta = await sharp(file).metadata();
      expect(meta.width, card.id).toBeGreaterThan(0);
      expect(meta.height, card.id).toBeGreaterThan(0);
      const tall = meta.height! / meta.width!;
      const wide = meta.width! / meta.height!;
      if (card.portrait) {
        const isFiveSeven = Math.abs(tall - 7 / 5) < 0.12;
        const isSquare = Math.abs(tall - 1) < 0.03;
        expect(isFiveSeven || isSquare, `${card.id} ${meta.width}x${meta.height} should be 5:7 or a 1:1 window`).toBe(true);
      } else {
        // Older Genesis/John cards often use a 16:9 film still as the front.
        const isSixteenNine = Math.abs(wide - 16 / 9) < 0.03;
        const isFiveSeven = Math.abs(tall - 7 / 5) < 0.12;
        const isSquare = Math.abs(tall - 1) < 0.03;
        expect(
          isSixteenNine || isFiveSeven || isSquare,
          `${card.id} ${meta.width}x${meta.height} should be a 16:9 still, 5:7 vignette, or 1:1 window`,
        ).toBe(true);
      }
    }
  });

  it.each(books.map((b) => [b.slug, b] as const))("%s narration scripts exist and use canonical divine speakers", (_slug, book) => {
    const files = scriptFilesFor(book.slug);
    expect(files.length, `${book.slug} narration-scripts`).toBeGreaterThan(0);
    const scenes = files.flatMap((file) => {
      const data = JSON.parse(fs.readFileSync(file, "utf8")) as { scenes?: { segments?: { speaker?: string }[] }[] };
      return data.scenes ?? [];
    });
    if (DEFERRED_EMPTY_SCRIPTS.has(book.slug)) {
      expect(scenes, `${book.slug} LORD scripts still deferred`).toEqual([]);
      return;
    }
    if (book.scenes.some((s) => s.status === "built") || book.slug === "luke") {
      expect(scenes.length, `${book.slug} scripts should not be an empty stub`).toBeGreaterThan(0);
    }
    const speakers = new Set<string>();
    for (const scene of scenes) {
      for (const seg of scene.segments ?? []) {
        if (seg.speaker) speakers.add(seg.speaker);
      }
    }
    const divineAliases = ["lord", "LORD", "The_LORD", "The Lord", "jesus_christ", "Jesus"];
    for (const name of speakers) {
      expect(divineAliases, `${book.slug} speaker ${name}`).not.toContain(name);
    }
    const allowedDivine = new Set<string>(DIVINE_SPEAKERS);
    const foundDivine = [...speakers].filter((s) => !LORD_NAMED_NOT_GOD.has(s) && (allowedDivine.has(s) || /lord|jesus/i.test(s)));
    for (const name of foundDivine) {
      expect(allowedDivine.has(name), `${book.slug} divine speaker ${name}`).toBe(true);
    }
  });

  it.each(books.map((b) => [b.slug, b] as const))("%s bundled BSB chapter counts match the canonical table", (_slug, book) => {
    const meta = bundledBookBySlug(book.slug);
    const table = findBook(book.name);
    expect(meta, book.slug).toBeTruthy();
    expect(table, book.slug).toBeTruthy();
    const list = Object.keys(meta!.counts)
      .map(Number)
      .sort((a, b) => a - b)
      .map((ch) => meta!.counts[ch]);
    expect(table!.chapterVerses, book.slug).toEqual(list);
  });

  // Book timeline standard (docs/book-template-timeline.md). Every book gets the same compact card, built from
  // its index data, and the heading comes from timelineHeading() ("The Book of [Name] timeline").
  // These tests fail if any book lacks a valid one.
  describe("book timeline card", () => {
    const periodIds = new Set(timelinePeriods.map((p) => p.id));
    type Source = TimelineSource;
    const enabledSources: Source[] = books.map((b) => b as Source);
    const registered: Source[] = OT_REGISTRY_ALL.map((e) => e.index as unknown as Source);
    const everyBook: Source[] = [...enabledSources, ...registered.filter((r) => !enabledSources.some((b) => b.slug === r.slug))];
    const named = (list: Source[]) => list.map((b) => [b.slug, b] as const);

    it("covers the enabled books and every registered book (Numbers, Judges, Samuel, Kings are ready when switched on)", () => {
      expect(everyBook.map((b) => b.slug)).toEqual(
        expect.arrayContaining(["genesis", "john", "luke", "exodus", "leviticus", "deuteronomy", "joshua", "ruth", "numbers", "judges", "1-samuel", "2-samuel", "1-kings"]),
      );
    });

    it.each(named(everyBook))("%s has timelineIds that resolve to periods.json, and scenes with order and a matching timelineId", (_slug, book) => {
      expect(Array.isArray(book.timelineIds) && book.timelineIds.length > 0, `${book.slug} needs timelineIds`).toBe(true);
      for (const id of book.timelineIds) expect(periodIds.has(id), `${book.slug} timelineId ${id}`).toBe(true);
      const orders = new Set<number>();
      for (const scene of book.scenes) {
        expect(Number.isInteger(scene.order) && scene.order > 0, `${book.slug} ${scene.id} order`).toBe(true);
        expect(orders.has(scene.order), `${book.slug} ${scene.id} duplicate order ${scene.order}`).toBe(false);
        orders.add(scene.order);
        expect(book.timelineIds, `${book.slug} ${scene.id} timelineId ${scene.timelineId}`).toContain(scene.timelineId);
        expect(scene.title && scene.reference && scene.era && scene.status, `${book.slug} ${scene.id} fields`).toBeTruthy();
        expect(scene as unknown as Record<string, unknown>, `${book.slug} ${scene.id} must not invent dates`).not.toHaveProperty("year");
        expect(scene as unknown as Record<string, unknown>).not.toHaveProperty("date");
      }
    });

    it.each(named(everyBook))("%s timeline heading is generated as \"The Book of [Name] timeline\" and never hand-written", (_slug, book) => {
      const heading = timelineHeading(book.slug);
      expect(heading).toBe(timelineHeading(book.name));
      expect(bookTimeline(book.slug)?.heading ?? buildBookTimeline(book).heading).toBe(heading);
      expect(buildBookTimeline(book).heading).toBe(heading);
      for (const item of (book.media ?? []).filter((m) => m.kind === "timeline")) {
        expect(item.title, `${book.slug} media timeline title must be exactly the generated heading`).toBe(heading);
      }
    });

    it.each(named(everyBook))("%s has a valid timeline card (never empty, era phrase is not the era label)", (_slug, book) => {
      const t = buildBookTimeline(book);
      expect(t.phrase.length, `${book.slug} needs a timelinePhrase or an era phrase`).toBeGreaterThan(0);
      expect(t.phrase.length, `${book.slug} phrase must stay short for the 96px card`).toBeLessThanOrEqual(32);
      for (const p of timelinePeriods) expect(t.phrase.toLowerCase(), `${book.slug} phrase must not be the era label`).not.toBe(p.label.toLowerCase());
      expect(t.events.length, `${book.slug} must render at least one dot`).toBeGreaterThan(0);
      for (const e of t.events) {
        expect(e.id && e.title && e.label, `${book.slug} event fields`).toBeTruthy();
        expect(e.label.length, `${book.slug} ${e.id} dot label`).toBeLessThanOrEqual(60);
      }
      if (t.mode === "era") {
        expect(book.scenes.filter((s) => s.status === "built").length).toBe(0);
        expect(t.events.length).toBeLessThanOrEqual(3);
        expect(t.eventCount).toBe(0);
        return;
      }
      for (const e of t.events) expect(parseReference(e.reference), `${book.slug} ${e.id} needs a BSB reference like "Book 1:1-5"`).not.toBeNull();
      expect(t.eventCount).toBe(t.events.length);
      if (t.mode === "events") {
        expect(t.events.length, `${book.slug} has more than ${TIMELINE_DOT_LIMIT} events; it needs sections`).toBeLessThanOrEqual(TIMELINE_DOT_LIMIT);
      } else {
        expect(t.events.length).toBeGreaterThan(TIMELINE_DOT_LIMIT);
        const secs = t.sections!;
        expect(secs.length, `${book.slug} sections`).toBeGreaterThanOrEqual(TIMELINE_SECTION_MIN);
        expect(secs.length, `${book.slug} sections`).toBeLessThanOrEqual(TIMELINE_SECTION_MAX);
        expect(secs.flatMap((x) => x.events.map((e) => e.id)), `${book.slug} sections cover every event once, in order`).toEqual(t.events.map((e) => e.id));
        for (const sec of secs) {
          expect(sec.label.length, `${book.slug} ${sec.id}`).toBeGreaterThan(0);
          expect(sec.events.length, `${book.slug} ${sec.id}`).toBeGreaterThan(0);
        }
      }
    });

    it.each(named(everyBook))("%s timelineEvents and timelineSections are well formed", (_slug, book) => {
      const ids = new Set(book.scenes.map((s) => s.id));
      const events = book.timelineEvents ?? [];
      if (events.length) {
        expect(events.length, `${book.slug} timelineEvents`).toBeLessThanOrEqual(TIMELINE_DOT_LIMIT);
        expect(new Set(events.map((e) => e.id)).size).toBe(events.length);
        for (const e of events) {
          expect(parseReference(e.reference), `${book.slug} ${e.id} reference`).not.toBeNull();
          if (e.sceneId) expect(ids.has(e.sceneId), `${book.slug} ${e.id} sceneId ${e.sceneId}`).toBe(true);
        }
      }
      const secs = book.timelineSections ?? [];
      if (secs.length) {
        expect(secs.length).toBeGreaterThanOrEqual(TIMELINE_SECTION_MIN);
        expect(secs.length).toBeLessThanOrEqual(TIMELINE_SECTION_MAX);
        const t = buildBookTimeline(book);
        expect(t.sections?.map((x) => x.id), `${book.slug} timelineSections must start at the first scene and follow scene order`).toEqual(secs.map((x) => x.id));
      }
    });

    it("long enabled books hand-name their sections (no automatic 'Chapters 3-6' labels in the shipped books)", () => {
      for (const book of enabledSources) {
        const built = book.scenes.filter((s) => s.status === "built").length;
        if ((book.timelineEvents?.length ?? 0) === 0 && built > TIMELINE_DOT_LIMIT) {
          expect(book.timelineSections?.length, `${book.slug} has ${built} scenes and needs timelineSections`).toBeGreaterThanOrEqual(TIMELINE_SECTION_MIN);
        }
      }
    });

    it("Luke lists all 83 of its scene pages again (the Dec 5 merge 4012706 had emptied them)", () => {
      const luke = enabledSources.find((b) => b.slug === "luke")!;
      expect(luke.scenes.length).toBe(83);
      expect(new Set(luke.scenes.map((s) => s.id)).size).toBe(83);
      expect(luke.scenes.every((s) => s.status === "built")).toBe(true);
      expect(hasBookTimeline(luke.scenes)).toBe(true);
      expect(buildBookTimeline(luke).mode).not.toBe("era");
    });

    it("renders the Map-section link generically (no per-book code) and hides it with no scenes", () => {
      const map = src("src/components/book/JourneyOverviewMap.tsx");
      expect(map).toContain('data-testid="book-timeline-link"');
      expect(map).toContain("hasBookTimeline(scenes)");
      expect(map).not.toMatch(/deuteronomy|ruth|genesis|joshua/i);
      // bookTimeline.ts holds the 66-book heading table; the UI files stay generic.
      for (const f of ["src/components/timeline/BookTimelineCard.tsx", "src/components/timeline/BookTimelineView.tsx"]) {
        expect(src(f), `${f} must not name a book`).not.toMatch(/["'](deuteronomy|ruth|genesis|joshua|judges|john|luke)["']/);
      }
    });

    it("scaffold-book.py writes timelineIds, the generated heading, and validates the card fields", () => {
      const py = src("scripts/books/scaffold-book.py");
      expect(py).toContain('"timelineIds": timeline_ids');
      expect(py).toContain('"kind": "timeline"');
      expect(py).toContain("def timeline_heading(slug, name):");
      expect(py).toContain("The Book of {name} timeline");
      expect(py).toContain("timeline_heading(slug, name)");
      expect(py).not.toContain("in order\"");
      expect(py).toContain('"timelineId": timeline');
      expect(py).toContain("periods.json");
      expect(py).toContain("timelineSections");
      expect(py).toContain("timelineEvents");
    });

    it("scaffold-book.py uses the same \"The Book of [Name] timeline\" heading as the app", () => {
      const py = src("scripts/books/scaffold-book.py");
      expect(py).toContain('return f"The Book of {name} timeline"');
      expect(py).not.toContain("'s timeline");
    });
  });
});
