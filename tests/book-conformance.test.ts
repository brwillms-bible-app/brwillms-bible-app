import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex, timelinePeriods, type BookIndex } from "@/lib/books";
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

const DEFERRED_EMPTY_SCRIPTS = new Set(["leviticus", "ruth"]);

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
    expect(books.map((b) => b.slug)).toEqual(["genesis", "john", "luke", "exodus", "leviticus", "deuteronomy", "joshua", "ruth"]);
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
    expect(withSwitcher.map((b) => b.slug)).toEqual(["genesis", "john", "exodus", "leviticus", "deuteronomy", "ruth"]);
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
    if (DEFERRED_EMPTY_SCRIPTS.has(book.slug) || book.textOnly) {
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
    const foundDivine = [...speakers].filter((s) => allowedDivine.has(s) || /lord|jesus/i.test(s));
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

  // Book timeline standard (docs/book-template-timeline.md). The "See the timeline" link is generic UI;
  // these fields are what it reads, so every enabled book (and every future one) must carry them.
  describe("book timeline fields", () => {
    const periodIds = new Set(timelinePeriods.map((p) => p.id));
    const withScenes = books.filter((b) => b.scenes.length > 0);

    it("covers every enabled book that has scenes (Luke has none yet and is exempt)", () => {
      expect(books.filter((b) => b.scenes.length === 0).map((b) => b.slug)).toEqual(["luke"]);
      expect(withScenes.length).toBeGreaterThan(0);
    });

    it.each(withScenes.map((b) => [b.slug, b] as const))("%s has timelineIds that resolve to periods.json", (_slug, book) => {
      expect(Array.isArray(book.timelineIds) && book.timelineIds.length > 0, `${book.slug} needs timelineIds`).toBe(true);
      for (const id of book.timelineIds) expect(periodIds.has(id), `${book.slug} timelineId ${id}`).toBe(true);
    });

    it.each(withScenes.map((b) => [b.slug, b] as const))("%s scenes all carry order and a matching timelineId, and no dates", (_slug, book) => {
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

    it("holds for registered books that are not enabled yet too (Numbers, Judges, Samuel, Kings): ready when switched on", () => {
      const ids = new Set(timelinePeriods.map((p) => p.id));
      for (const entry of OT_REGISTRY_ALL) {
        const idx = entry.index as { slug: string; timelineIds?: string[]; scenes?: { id: string; order?: number; timelineId?: string }[] };
        if (!idx.scenes?.length) continue;
        expect(idx.timelineIds?.length, `${idx.slug} timelineIds`).toBeGreaterThan(0);
        for (const id of idx.timelineIds!) expect(ids.has(id), `${idx.slug} ${id}`).toBe(true);
        for (const scene of idx.scenes) {
          expect(typeof scene.order, `${idx.slug} ${scene.id} order`).toBe("number");
          expect(idx.timelineIds, `${idx.slug} ${scene.id}`).toContain(scene.timelineId);
        }
      }
    });

    it("renders the Map-section link generically (no per-book code) and hides it with no scenes", () => {
      const map = src("src/components/book/JourneyOverviewMap.tsx");
      expect(map).toContain('data-testid="book-timeline-link"');
      expect(map).toContain("hasBookTimeline(scenes)");
      expect(map).not.toMatch(/deuteronomy|ruth|genesis|joshua/i);
      const lib = src("src/lib/bookTimeline.ts");
      expect(lib).not.toMatch(/["'](deuteronomy|ruth|genesis|joshua|judges)["']/);
    });

    it("scaffold-book.py writes timelineIds and a default Media timeline item", () => {
      const py = src("scripts/books/scaffold-book.py");
      expect(py).toContain('"timelineIds": timeline_ids');
      expect(py).toContain('"kind": "timeline"');
      expect(py).toContain('"timelineId": timeline');
      expect(py).toContain("periods.json");
    });
  });
});
