import { albumMapsByBook, type AlbumMapEntry } from "@/lib/albumMedia";
import { sectionForBookNumber } from "@/lib/bookSections";
import { switcherBookList } from "@/lib/bookSwitcher";
import { maps, routes } from "@/lib/content";
import nationsData from "@/data/genesis-10-nations.json";

/**
 * Maps page grouped like the Bible book list (book switcher / "at a glance"):
 * Old Testament · Law, History, Poetry and Wisdom, Major Prophets, Minor Prophets;
 * New Testament · Gospels, History, Paul's Letters, General Letters, Prophecy.
 * Every one of the 66 books appears, so books and sections without maps yet show as
 * subtle "Maps coming soon" placeholders. Names only; never Scripture text.
 */

export type MapsSectionBook = {
  slug: string;
  name: string;
  number: number;
  maps: AlbumMapEntry[];
};

export type MapsBibleSection = {
  /** Stable id, e.g. "old-testament-law". */
  id: string;
  testament: "Old Testament" | "New Testament";
  section: string;
  /** "Old Testament · Law" (same label the book picker uses). */
  label: string;
  books: MapsSectionBook[];
  mapCount: number;
};

export const DEFAULT_EXPANDED_BOOK = "genesis";

function slugId(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** All 66 books in canonical order, grouped into Emmaus's Bible sections. */
export function mapsByBibleSection(byBook: ReturnType<typeof albumMapsByBook> = albumMapsByBook()): MapsBibleSection[] {
  const mapsFor = new Map(byBook.map((b) => [b.slug, b.maps]));
  const sections: MapsBibleSection[] = [];
  for (const book of switcherBookList()) {
    const { testament, section } = sectionForBookNumber(book.number);
    const label = `${testament} · ${section}`;
    let current = sections[sections.length - 1];
    if (!current || current.label !== label) {
      current = { id: slugId(label), testament, section, label, books: [], mapCount: 0 };
      sections.push(current);
    }
    const bookMaps = mapsFor.get(book.slug) ?? [];
    current.books.push({ slug: book.slug, name: book.name, number: book.number, maps: bookMaps });
    current.mapCount += bookMaps.length;
  }
  return sections;
}

const nationsPlaces: string[] = (() => {
  const out = new Set<string>();
  const data = nationsData as unknown as { regions?: { son?: string; peoples?: ({ name?: string } | string)[] }[] };
  for (const region of data.regions ?? []) {
    if (region.son) out.add(region.son);
    for (const people of region.peoples ?? []) {
      const name = typeof people === "string" ? people : people.name;
      if (name) out.add(name);
    }
  }
  return [...out];
})();

/** Place names shown on a map: pins, focus places, region labels, and stops of routes drawn for it. */
export function placeNamesForMap(entry: Pick<AlbumMapEntry, "mapId" | "routeIds">): string[] {
  const out = new Set<string>();
  if (entry.mapId === "table-of-nations") for (const n of nationsPlaces) out.add(n);
  const map = maps[entry.mapId];
  if (map) {
    for (const p of map.places ?? []) if (p.name) out.add(p.name);
    for (const p of map.focusPlaces ?? []) if (p) out.add(p);
    for (const r of map.regions ?? []) if (r.name) out.add(r.name);
  }
  for (const id of entry.routeIds ?? []) {
    for (const stop of routes[id]?.stops ?? []) if (stop.name) out.add(stop.name);
  }
  return [...out];
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "")
    .trim();
}

export type FilteredMapsBook = MapsSectionBook & {
  /** Maps to show for this book under the query (all of them when the book name matches). */
  visibleMaps: AlbumMapEntry[];
  comingSoonMatch: boolean;
};

export type FilteredMapsSection = Omit<MapsBibleSection, "books"> & { books: FilteredMapsBook[] };

/**
 * Filter sections by a query across map titles, book names, and place names.
 * An empty query returns every section unchanged (coming-soon books included).
 */
export function filterMapsSections(
  sections: MapsBibleSection[],
  query: string,
  placesOf: (entry: AlbumMapEntry) => string[] = placeNamesForMap,
): FilteredMapsSection[] {
  const q = norm(query);
  const out: FilteredMapsSection[] = [];
  for (const section of sections) {
    const books: FilteredMapsBook[] = [];
    for (const book of section.books) {
      if (!q) {
        books.push({ ...book, visibleMaps: book.maps, comingSoonMatch: book.maps.length === 0 });
        continue;
      }
      const bookHit = norm(book.name).includes(q);
      if (book.maps.length === 0) {
        if (bookHit) books.push({ ...book, visibleMaps: [], comingSoonMatch: true });
        continue;
      }
      const visibleMaps = bookHit
        ? book.maps
        : book.maps.filter(
            (m) => norm(m.title).includes(q) || placesOf(m).some((p) => norm(p).includes(q)),
          );
      if (visibleMaps.length > 0) books.push({ ...book, visibleMaps, comingSoonMatch: false });
    }
    if (books.length > 0) out.push({ ...section, books });
  }
  return out;
}

export function countVisibleMaps(sections: FilteredMapsSection[]): number {
  return sections.reduce((n, s) => n + s.books.reduce((m, b) => m + b.visibleMaps.length, 0), 0);
}

export type Testament = "Old Testament" | "New Testament";
/** The All | Old Testament | New Testament switcher on /maps. */
export type TestamentFilter = "all" | Testament;

export const TESTAMENT_FILTERS: { id: TestamentFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "Old Testament", label: "Old Testament" },
  { id: "New Testament", label: "New Testament" },
];

/** Keep only the sections of one testament ("all" keeps everything). */
export function sectionsForTestament<T extends { testament: Testament }>(sections: T[], filter: TestamentFilter): T[] {
  return filter === "all" ? sections : sections.filter((s) => s.testament === filter);
}

/** Map counts per testament, for the switcher labels. */
export function mapCountsByTestament(sections: MapsBibleSection[]): Record<TestamentFilter, number> {
  const counts: Record<TestamentFilter, number> = { all: 0, "Old Testament": 0, "New Testament": 0 };
  for (const s of sections) {
    counts[s.testament] += s.mapCount;
    counts.all += s.mapCount;
  }
  return counts;
}

export function testamentOfBook(sections: MapsBibleSection[], slug: string): Testament | undefined {
  for (const s of sections) if (s.books.some((b) => b.slug === slug)) return s.testament;
  return undefined;
}

/** First book in a testament that has maps (Genesis for the OT, Luke for the NT today). */
export function firstBookWithMaps(sections: MapsBibleSection[], testament: Testament): string | undefined {
  for (const s of sections) {
    if (s.testament !== testament) continue;
    const book = s.books.find((b) => b.maps.length > 0);
    if (book) return book.slug;
  }
  return undefined;
}

/**
 * Deep link rule: if the chosen testament filter hides the linked map's book,
 * switch to that map's own testament so the list behind the popup matches.
 */
export function testamentFilterForDeepLink(
  sections: MapsBibleSection[],
  filter: TestamentFilter,
  bookSlug: string,
): TestamentFilter {
  if (filter === "all") return filter;
  const t = testamentOfBook(sections, bookSlug);
  return t && t !== filter ? t : filter;
}

/**
 * Empty-state search suggestions, per testament filter. Each term is verified by
 * tests/maps-sections.test.ts to return at least one map within that testament.
 */
export const MAP_SEARCH_HINTS: Record<TestamentFilter, string[]> = {
  all: ["Galilee", "Sinai", "Egypt"],
  "Old Testament": ["Sinai", "Egypt", "Canaan"],
  "New Testament": ["Galilee", "Jerusalem", "Bethlehem", "Capernaum"],
};

/** "Galilee, Jerusalem, Bethlehem, or Capernaum" */
export function mapSearchHintText(filter: TestamentFilter): string {
  const hints = MAP_SEARCH_HINTS[filter];
  if (hints.length <= 1) return hints.join("");
  return `${hints.slice(0, -1).join(", ")}, or ${hints[hints.length - 1]}`;
}
