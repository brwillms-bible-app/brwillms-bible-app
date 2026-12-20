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

import {
  firstBookWithMaps,
  mapCountsByTestament,
  sectionsForTestament,
  testamentFilterForDeepLink,
  testamentOfBook,
} from "@/lib/mapsSections";

describe("Maps testament switcher (All | Old Testament | New Testament)", () => {
  const sections = mapsByBibleSection();

  it("counts maps per testament for the switcher labels", () => {
    const counts = mapCountsByTestament(sections);
    const byBook = albumMapsByBook();
    expect(counts.all).toBe(byBook.reduce((n, b) => n + b.maps.length, 0));
    expect(counts["Old Testament"] + counts["New Testament"]).toBe(counts.all);
    expect(counts["New Testament"]).toBe(
      byBook.filter((b) => ["matthew", "mark", "luke", "john"].includes(b.slug)).reduce((n, b) => n + b.maps.length, 0),
    );
  });

  it("filters sections to one testament and keeps everything for All", () => {
    expect(sectionsForTestament(sections, "all")).toHaveLength(sections.length);
    const ot = sectionsForTestament(sections, "Old Testament");
    const nt = sectionsForTestament(sections, "New Testament");
    expect(ot.every((s) => s.testament === "Old Testament")).toBe(true);
    expect(nt.every((s) => s.testament === "New Testament")).toBe(true);
    expect(ot.length + nt.length).toBe(sections.length);
    expect(ot.flatMap((s) => s.books)).toHaveLength(39);
    expect(nt.flatMap((s) => s.books)).toHaveLength(27);
  });

  it("knows the first book with maps in each testament (Genesis, Luke)", () => {
    expect(firstBookWithMaps(sections, "Old Testament")).toBe("genesis");
    expect(firstBookWithMaps(sections, "New Testament")).toBe("luke");
    expect(testamentOfBook(sections, "john")).toBe("New Testament");
    expect(testamentOfBook(sections, "ruth")).toBe("Old Testament");
  });

  it("applies search within the chosen testament and can count matches elsewhere", () => {
    const searched = filterMapsSections(sections, "Bethlehem");
    const all = countVisibleMaps(searched);
    const ot = countVisibleMaps(sectionsForTestament(searched, "Old Testament"));
    const nt = countVisibleMaps(sectionsForTestament(searched, "New Testament"));
    expect(ot + nt).toBe(all);
    expect(nt).toBeGreaterThan(0);
    const galileeNt = sectionsForTestament(filterMapsSections(sections, "galilee"), "New Testament");
    expect(galileeNt.flatMap((s) => s.books).map((b) => b.slug)).toEqual(["luke", "john"]);
  });

  it("switches a deep-linked map's testament into view when it is filtered out", () => {
    expect(testamentFilterForDeepLink(sections, "Old Testament", "john")).toBe("New Testament");
    expect(testamentFilterForDeepLink(sections, "New Testament", "genesis")).toBe("Old Testament");
    expect(testamentFilterForDeepLink(sections, "New Testament", "john")).toBe("New Testament");
    expect(testamentFilterForDeepLink(sections, "all", "john")).toBe("all");
  });

  it("renders the accessible segmented control and wires the deep-link rule", () => {
    const comp = read("src/components/maps/MapsSectionsPage.tsx");
    expect(comp).toContain('role="radiogroup"');
    expect(comp).toContain('role="radio"');
    expect(comp).toContain("aria-checked={selected}");
    expect(comp).toContain('data-testid={`maps-testament-filter-${option.id === "all" ? "all" : option.id === "Old Testament" ? "ot" : "nt"}`}')
    expect(comp).toContain('useState<TestamentFilter>("all")');
    expect(comp).toContain("testamentFilterForDeepLink(sections, prev, found.bookSlug)");
    expect(comp).toContain('data-testid="maps-show-all-testaments"');
  });
});
