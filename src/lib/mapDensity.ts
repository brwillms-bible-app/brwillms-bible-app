/**
 * Option 4 for crowded maps (Barry, Dec 20, 2026): story-layer filter chips + quiet micro-dots +
 * tap spotlight. Pure helpers shared by the Table of Nations map and crowded book overview maps.
 */

/** Book overview maps with more places than this get the Option 4 treatment. */
export const DENSE_MAP_PLACE_LIMIT = 12;

export type MapLayer = {
  id: string;
  label: string;
  /** Place names in this layer (matched exactly against marker names). */
  places: string[];
};

export const ALL_LAYER_ID = "all";

export type NationsLineage = "Shem" | "Ham" | "Japheth";

/** The pin data tags each Table of Nations place with its family, e.g. "Javan (Japheth)". */
export function nationsLineage(name: string): NationsLineage | null {
  const match = /\((Japheth|Ham|Shem)\)\s*$/.exec(name);
  return match ? (match[1] as NationsLineage) : null;
}

/** All · Shem · Ham · Japheth, in the order of the approved mockup. */
export function nationsLayers(names: string[]): MapLayer[] {
  const order: NationsLineage[] = ["Shem", "Ham", "Japheth"];
  return [
    { id: ALL_LAYER_ID, label: "All", places: [...names] },
    ...order.map((son) => ({ id: son.toLowerCase(), label: son, places: names.filter((n) => nationsLineage(n) === son) })),
  ];
}

type EraDef = { id: string; label: string; from: number; to: number };

/** Hand-named story eras for books whose maps get crowded. Other books fall back to chapter segments. */
const BOOK_ERAS: Record<string, { book: string; eras: EraDef[] }> = {
  genesis: {
    book: "Genesis",
    eras: [
      { id: "beginnings", label: "Beginnings & Flood", from: 1, to: 11 },
      { id: "abraham", label: "Abraham", from: 12, to: 25 },
      { id: "isaac-jacob", label: "Isaac & Jacob", from: 24, to: 36 },
      { id: "joseph", label: "Joseph", from: 37, to: 50 },
    ],
  },
};

const BOOK_NAMES: Record<string, string> = {
  genesis: "Genesis",
  exodus: "Exodus",
  numbers: "Numbers",
  joshua: "Joshua",
  canaan: "Genesis",
  "ancient-near-east": "Genesis",
};

/**
 * Chapter numbers cited in a place note, e.g. "(Genesis 12:6-7, 33:18)" -> [12, 33],
 * "(Genesis 28:10-19, 35:1-7)" -> [28, 35], "(Joshua 7-8)" -> [7, 8].
 * A bare number after a comma is a verse unless the reference has no verses at all (a chapter range/list).
 */
export function citedChapters(note: string | undefined, bookName: string): number[] {
  if (!note || !bookName) return [];
  const chapters = new Set<number>();
  const re = new RegExp(`${bookName}\\s+([\\d\\s:,;–-]+)`, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(note))) {
    const ref = m[1];
    const hasVerses = ref.includes(":");
    const parts = ref.split(/([,;–-])/);
    let prevSep = "";
    for (const raw of parts) {
      const t = raw.trim();
      if (/^[,;–-]$/.test(t)) {
        prevSep = t;
        continue;
      }
      if (!t) continue;
      const withVerse = /^(\d+):/.exec(t);
      if (withVerse) {
        chapters.add(Number(withVerse[1]));
      } else if (/^\d+/.test(t)) {
        const n = Number(/^\d+/.exec(t)![0]);
        // "Genesis 7-8" / "Joshua 9-10": no verses, so bare numbers are chapters.
        if (!hasVerses) chapters.add(n);
        // "Genesis 12:6-7, 33:18": a bare number that is followed by ":verse" is caught above;
        // a bare number after a range dash is a verse. Nothing else to add.
        void prevSep;
        void n;
      }
      prevSep = "";
    }
  }
  return [...chapters].sort((a, b) => a - b);
}

export function bookNameForMap(bookSlug: string | undefined, mapId: string | undefined): string | undefined {
  if (bookSlug && BOOK_NAMES[bookSlug]) return BOOK_NAMES[bookSlug];
  if (bookSlug) return bookSlug.charAt(0).toUpperCase() + bookSlug.slice(1).replace(/-/g, " ");
  return mapId ? BOOK_NAMES[mapId] : undefined;
}

/**
 * Story-era layers for a book overview map. Genesis uses its named eras; any other dense book map is
 * split into 3–4 chapter segments. Returns null when the map is not dense (and not Genesis) or when
 * the notes do not cite enough chapters to group places honestly.
 */
export function eraLayersForMap(
  bookSlug: string | undefined,
  mapId: string | undefined,
  places: { name: string; note?: string }[],
): MapLayer[] | null {
  const isGenesis = bookSlug === "genesis" || (!bookSlug && (mapId === "canaan" || mapId === "ancient-near-east"));
  if (!isGenesis && places.length <= DENSE_MAP_PLACE_LIMIT) return null;
  if (mapId === "table-of-nations") return null;
  const bookName = bookNameForMap(bookSlug, mapId) ?? "";
  const cited = places.map((p) => ({ name: p.name, chapters: citedChapters(p.note, bookName) }));
  const withChapters = cited.filter((c) => c.chapters.length > 0);
  if (withChapters.length < Math.ceil(places.length / 3)) return null;

  let eras: EraDef[];
  const named = bookSlug ? BOOK_ERAS[bookSlug] : isGenesis ? BOOK_ERAS.genesis : undefined;
  if (named) {
    // Ur and Haran are cited in Genesis 11:31, yet they open Abraham's story (Genesis 11:27-12:5).
    eras = named.eras.map((era) => ({ ...era }));
    if (isGenesis) {
      for (const c of cited) {
        const note = places.find((p) => p.name === c.name)?.note ?? "";
        const opensAbraham = /Genesis 11:\d+[^)]*12:\d/.test(note) || (/^Genesis 11:\d/.test(note.replace(/^.*?\(/, "")) && /^(Ur|Haran)$/.test(c.name));
        if (opensAbraham && !c.chapters.includes(12)) {
          c.chapters.push(12);
        }
      }
    }
  } else {
    const all = withChapters.flatMap((c) => c.chapters);
    const min = Math.min(...all);
    const max = Math.max(...all);
    const count = max - min + 1 >= 8 ? 4 : 3;
    const span = (max - min + 1) / count;
    eras = Array.from({ length: count }, (_, i) => {
      const from = Math.round(min + i * span);
      const to = i === count - 1 ? max : Math.round(min + (i + 1) * span) - 1;
      return { id: `chapters-${from}-${to}`, label: from === to ? `Chapter ${from}` : `Chapters ${from}–${to}`, from, to };
    });
  }
  const layers: MapLayer[] = [{ id: ALL_LAYER_ID, label: "All", places: places.map((p) => p.name) }];
  for (const era of eras) {
    const members = cited
      .filter((c) => c.chapters.some((ch) => ch >= era.from && ch <= era.to))
      .map((c) => c.name);
    if (members.length > 0) layers.push({ id: era.id, label: era.label, places: members });
  }
  return layers.length >= 3 ? layers : null;
}

/** Short story-era / lineage caption for the spotlight strip. */
export function layersForPlace(layers: MapLayer[] | null, name: string): string[] {
  if (!layers) return [];
  return layers.filter((l) => l.id !== ALL_LAYER_ID && l.places.includes(name)).map((l) => l.label);
}

export type PinDensityState = "quiet" | "layer" | "normal";

/**
 * How a pin looks in Option 4: the tapped place is handled separately (spotlight). With "All" active
 * every unselected pin is a quiet micro-dot; with a layer active, that layer's pins show in full color
 * and the other layers fade to micro-dots.
 */
export function pinDensityState(activeLayer: MapLayer | undefined, name: string): PinDensityState {
  if (!activeLayer || activeLayer.id === ALL_LAYER_ID) return "quiet";
  return activeLayer.places.includes(name) ? "layer" : "quiet";
}
