import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { albumMapsByBook } from "@/lib/albumMedia";
import {
  DEFAULT_EXPANDED_BOOK,
  countVisibleMaps,
  filterMapsSections,
  mapsByBibleSection,
  placeNamesForMap,
} from "@/lib/mapsSections";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Maps page grouped by Bible sections", () => {
  const sections = mapsByBibleSection();

  it("uses the same Bible sections and order as Emmaus's book list", () => {
    expect(sections.map((s) => s.label)).toEqual([
      "Old Testament · Law",
      "Old Testament · History",
      "Old Testament · Poetry and Wisdom",
      "Old Testament · Major Prophets",
      "Old Testament · Minor Prophets",
      "New Testament · Gospels",
      "New Testament · History",
      "New Testament · Paul's Letters",
      "New Testament · General Letters",
      "New Testament · Prophecy",
    ]);
    const allBooks = sections.flatMap((s) => s.books);
    expect(allBooks).toHaveLength(66);
    expect(allBooks[0].name).toBe("Genesis");
    expect(allBooks[65].name).toBe("Revelation");
  });

  it("places every existing map under its own book, losing none", () => {
    const byBook = albumMapsByBook();
    const expected = byBook.reduce((n, b) => n + b.maps.length, 0);
    expect(sections.reduce((n, s) => n + s.mapCount, 0)).toBe(expected);
    const law = sections.find((s) => s.label === "Old Testament · Law")!;
    expect(law.books.map((b) => b.slug)).toEqual(["genesis", "exodus", "leviticus", "numbers", "deuteronomy"]);
    for (const b of byBook) {
      const placed = sections.flatMap((s) => s.books).find((x) => x.slug === b.slug)!;
      expect(placed.maps.map((m) => m.id)).toEqual(b.maps.map((m) => m.id));
    }
    const history = sections.find((s) => s.label === "Old Testament · History")!;
    expect(history.books.map((b) => b.slug).slice(0, 3)).toEqual(["joshua", "judges", "ruth"]);
    const gospels = sections.find((s) => s.label === "New Testament · Gospels")!;
    expect(gospels.books.map((b) => b.slug)).toEqual(["matthew", "mark", "luke", "john"]);
  });

  it("marks books and sections without maps as coming soon", () => {
    const books = sections.flatMap((s) => s.books);
    const numbers = books.find((b) => b.slug === "numbers")!;
    const withMaps = new Set(albumMapsByBook().map((b) => b.slug));
    expect(numbers.maps.length === 0).toBe(!withMaps.has("numbers"));
    const poetry = sections.find((s) => s.label === "Old Testament · Poetry and Wisdom")!;
    expect(poetry.mapCount).toBe(poetry.books.reduce((n, b) => n + b.maps.length, 0));
    const empty = sections.filter((s) => s.mapCount === 0);
    expect(empty.length).toBeGreaterThan(0);
    for (const s of empty) for (const b of s.books) expect(b.maps).toHaveLength(0);
  });

  it("serves the grouped page on /maps and keeps the single-map popup", () => {
    const page = read("src/app/maps/page.tsx");
    expect(page).toContain("<MapsSectionsPage />");
    const comp = read("src/components/maps/MapsSectionsPage.tsx");
    expect(comp).toContain("<AlbumMapPopup entry={open} onClose={closeMap} />");
    expect(comp).toContain('aria-haspopup="dialog"');
    expect(comp).toContain('params.get("map")');
    expect(comp).toContain("aria-expanded={isOpen}");
    expect(comp).toContain('data-testid="maps-search"');
    expect(DEFAULT_EXPANDED_BOOK).toBe("genesis");
    expect(comp).toContain("new Set([DEFAULT_EXPANDED_BOOK])");
  });
});

describe("Maps search filtering", () => {
  const sections = mapsByBibleSection();

  it("returns everything for an empty query", () => {
    const all = filterMapsSections(sections, "   ");
    expect(all).toHaveLength(sections.length);
    expect(countVisibleMaps(all)).toBe(sections.reduce((n, s) => n + s.mapCount, 0));
  });

  it("matches place names such as Galilee, Sinai, and Egypt", () => {
    for (const q of ["Galilee", "Sinai", "Egypt"]) {
      const res = filterMapsSections(sections, q);
      expect(countVisibleMaps(res)).toBeGreaterThan(0);
      for (const s of res) for (const b of s.books) for (const m of b.visibleMaps) {
        const hay = [m.title, b.name, ...placeNamesForMap(m)].join(" ").toLowerCase();
        expect(hay).toContain(q.toLowerCase());
      }
    }
    const galilee = filterMapsSections(sections, "galilee");
    const slugs = galilee.flatMap((s) => s.books).map((b) => b.slug);
    expect(slugs).toContain("luke");
    expect(slugs).toContain("john");
  });

  it("matches a book name and shows all of that book's maps", () => {
    const res = filterMapsSections(sections, "Luke");
    const books = res.flatMap((s) => s.books);
    expect(books.map((b) => b.slug)).toEqual(["luke"]);
    const luke = albumMapsByBook().find((b) => b.slug === "luke")!;
    expect(books[0].visibleMaps).toHaveLength(luke.maps.length);
  });

  it("matches map titles", () => {
    const res = filterMapsSections(sections, "table of nations");
    const mapsFound = res.flatMap((s) => s.books).flatMap((b) => b.visibleMaps);
    expect(mapsFound.some((m) => m.mapId === "table-of-nations")).toBe(true);
  });

  it("shows a coming-soon book when its name is searched, and nothing for nonsense", () => {
    const res = filterMapsSections(sections, "Revelation");
    expect(res.flatMap((s) => s.books).map((b) => b.slug)).toEqual(["revelation"]);
    expect(filterMapsSections(sections, "zzzz-no-match")).toHaveLength(0);
  });

  it("knows the places of the Table of Nations", () => {
    const ton = albumMapsByBook().flatMap((b) => b.maps).find((m) => m.mapId === "table-of-nations");
    if (ton) expect(placeNamesForMap(ton)).toContain("Javan");
  });
});
