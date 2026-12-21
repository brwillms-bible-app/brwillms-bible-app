import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex, getBookIndex, type BookIndex } from "@/lib/books";
import { maps, routes } from "@/lib/content";
import { versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import { OT_REGISTRY, OT_REGISTRY_ALL } from "@/lib/otRegistry";
import { findBook } from "@/lib/bible/books";

const root = path.resolve(__dirname, "..");

const OT_SLUGS = ["exodus", "leviticus", "numbers", "deuteronomy", "joshua", "judges", "ruth", "1-samuel", "2-samuel", "1-kings", "mark"];

function booksWithGlance(): BookIndex[] {
  const slugs = ["genesis", "john", "luke", ...OT_REGISTRY.map((b) => b.slug)];
  return slugs.map((s) => getRawBookIndex(s)).filter((b): b is BookIndex => Boolean(b));
}

describe("Book at a Glance (5 W's)", () => {
  it("Genesis, John, Ruth, and Luke have a complete glance card", () => {
    expect(getRawBookIndex("genesis")?.glance?.title).toBe("Genesis, the Book of Beginnings");
    expect(getRawBookIndex("genesis")?.glance?.tagline).toBe("Where every road in the story starts.");
    expect(getRawBookIndex("john")?.glance?.keyVerse.ref).toBe("John 20:31");
    const ruth = getRawBookIndex("ruth")?.glance;
    expect(ruth?.title).toBe("Ruth, a Story of Kindness");
    expect(ruth?.tagline).toBe("Where loyal love finds a home.");
    expect(ruth?.keyVerse.ref).toBe("Ruth 1:16");
    expect(ruth?.why.length).toBeGreaterThan(0);
    expect(ruth?.who.length).toBeGreaterThanOrEqual(4);
    expect(ruth?.what.length).toBeGreaterThan(0);
    expect(ruth?.where.length).toBeGreaterThanOrEqual(3);
    expect(ruth?.when.length).toBeGreaterThan(0);
    expect(ruth?.journey.length).toBeGreaterThan(0);
    const luke = getRawBookIndex("luke")?.glance;
    expect(luke?.title).toBe("Luke, a Careful Account for Everyone");
    expect(luke?.tagline).toBe("Where the Savior comes for everyone.");
    expect(luke?.keyVerse.ref).toBe("Luke 2:11");
    expect(luke?.why.split(/\s+/).length).toBeLessThanOrEqual(25);
    expect(luke?.why.length).toBeGreaterThan(0);
    expect(luke?.who.length).toBeGreaterThanOrEqual(4);
    expect(luke?.what.length).toBeGreaterThan(0);
    expect(luke?.where.length).toBeGreaterThanOrEqual(3);
    expect(luke?.when.length).toBeGreaterThan(0);
    expect(luke?.journey.length).toBeGreaterThan(0);
  });

  it.each(booksWithGlance().filter((b) => b.glance).map((b) => [b.slug, b] as const))("%s glance follows the template", (_slug, book) => {
    const g = book.glance!;
    expect(g.title.startsWith(`${book.name}, `)).toBe(true);
    expect(g.tagline.length).toBeGreaterThan(0);
    expect(g.why.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(g.who.length).toBeGreaterThanOrEqual(4);
    expect(g.who.length).toBeLessThanOrEqual(8);
    expect(g.where.length).toBeGreaterThanOrEqual(3);
    expect(g.where.length).toBeLessThanOrEqual(6);
    expect(g.what.length).toBeGreaterThan(0);
    expect(g.when.length).toBeGreaterThan(0);
    expect(g.journey.length).toBeGreaterThan(0);
  });

  it.each(booksWithGlance().filter((b) => b.glance).map((b) => [b.slug, b] as const))("%s key verse is exact bundled BSB", (_slug, book) => {
    const g = book.glance!;
    const verses = versesForPassageLabel(g.keyVerse.ref);
    expect(verses, `bundled BSB for ${g.keyVerse.ref}`).toBeDefined();
    expect(verses!.map((v) => v.text).join(" ")).toBe(g.keyVerse.text);
  });
});

describe("Book Media section", () => {
  it.each(booksWithGlance().map((b) => [b.slug, b] as const))("%s media items point at real maps and routes", (_slug, book) => {
    const ids = new Set<string>();
    for (const item of book.media ?? []) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(["map", "timeline", "diagram"]).toContain(item.kind);
      expect(item.title.length).toBeGreaterThan(0);
      if (item.kind === "map") {
        expect(item.mapId && maps[item.mapId], `${item.id} mapId`).toBeTruthy();
        for (const r of item.routeIds ?? []) expect(routes[r], `${item.id} route ${r}`).toBeTruthy();
      }
    }
  });

  it("Genesis and John carry their existing maps in Media", () => {
    expect(getBookIndex("genesis")?.media?.some((m) => m.mapId === "ancient-near-east")).toBe(true);
    expect(getBookIndex("john")?.media?.map((m) => m.mapId)).toEqual(["john-land", "john-galilee", "john-samaria", "john-jerusalem"]);
  });

  it("the book page renders the glance above the scenes and Media below them", () => {
    const page = fs.readFileSync(path.join(root, "src/app/book/[slug]/page.tsx"), "utf8");
    const glance = page.indexOf("<BookGlance");
    const hub = page.indexOf("<BookHubClient");
    const media = page.indexOf("<MediaSection");
    expect(glance).toBeGreaterThan(-1);
    expect(glance).toBeLessThan(page.indexOf("<BookIntroCard"));
    expect(media).toBeGreaterThan(hub);
  });
});

describe("OT book registry scaffolding", () => {
  it("registers every book besides Genesis, John, and Luke with its own file set", () => {
    // The shared registry now holds every book besides Genesis, John, and Luke: 63 books, all live since Dec 20, 2026.
    expect(OT_REGISTRY_ALL.map((b) => b.slug).length).toBe(63);
    expect(OT_REGISTRY.map((b) => b.slug).length).toBe(63);
    expect(OT_REGISTRY.map((b) => b.slug)).toContain("matthew");
    for (const slug of OT_SLUGS) {
      for (const rel of [
        `src/data/books/${slug}.json`,
        `src/data/cast/${slug}.json`,
        `src/data/cards/${slug}.json`,
        `src/data/bsb-${slug}.json`,
        `src/data/ot-scenes/${slug}.json`,
        `src/data/maps/${slug}.json`,
        `src/data/narration-scripts/${slug}.json`,
      ]) {
        expect(fs.existsSync(path.join(root, rel)), rel).toBe(true);
      }
    }
  });

  it("disabled books stay hidden", () => {
    const enabled = new Set(OT_REGISTRY.map((b) => b.slug));
    for (const slug of OT_SLUGS) {
      if (!enabled.has(slug)) expect(getBookIndex(slug)).toBeUndefined();
    }
  });

  it.each(OT_REGISTRY.map((b) => [b.slug, b] as const))("%s BSB pack has full chapters with official verse counts", (_slug, entry) => {
    const pack = entry.bsb as { book: string; chapters: { chapter: number; verses: { verse: number; text: string }[] }[] };
    const info = findBook(pack.book);
    expect(info, pack.book).toBeDefined();
    for (const ch of pack.chapters) {
      expect(ch.verses.length, `${pack.book} ${ch.chapter}`).toBe(info!.chapterVerses[ch.chapter - 1]);
      ch.verses.forEach((v, i) => expect(v.verse).toBe(i + 1));
    }
  });

  it.each(OT_REGISTRY.map((b) => [b.slug, b] as const))("%s built scenes have a playable row and a thumbnail on disk", (_slug, entry) => {
    const index = entry.index as { scenes: { id: string; status: string; thumbnail: string }[] };
    const rows = new Set((entry.scenes as { scenes: { id: string }[] }).scenes.map((s) => s.id));
    for (const s of index.scenes.filter((x) => x.status === "built")) {
      expect(rows.has(s.id), s.id).toBe(true);
      expect(fs.existsSync(path.join(root, "public", s.thumbnail)), s.thumbnail).toBe(true);
    }
  });
});
