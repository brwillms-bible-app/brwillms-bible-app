import { getRawBookIndex, type BookSceneEntry } from "@/lib/books";

export interface PlaceSceneLink {
  id: string;
  title: string;
}

/** Aliases from a displayed pin or stop name down to a canonical place key. */
const NAME_ALIASES: Record<string, string> = {
  ur: "ur",
  haran: "haran",
  canaan: "canaan",
  "egypt (memphis)": "memphis",
  memphis: "memphis",
  bethel: "bethel",
  hebron: "hebron",
  "hebron / mamre": "hebron",
  beersheba: "beersheba",
  peniel: "peniel",
  "peniel / jabbok": "peniel",
  "mizpah (gilead)": "mizpah",
  mizpah: "mizpah",
  dothan: "dothan",
  shechem: "shechem",
  "shechem (canaan)": "shechem",
  ai: "ai",
  "salem / moriah": "salem-moriah",
  moriah: "salem-moriah",
  "the land of moriah": "salem-moriah",
  "bethlehem / ephrath": "bethlehem",
  bethlehem: "bethlehem",
  adullam: "adullam",
  "dead sea": "dead-sea",
  gerar: "gerar",
  sodom: "sodom",
  "beer-lahai-roi": "beer-lahai-roi",
  zoar: "zoar",
  on: "on",
  "the nile": "nile",
  nile: "nile",
  goshen: "goshen",
  rameses: "goshen",
  "goshen / rameses": "goshen",
  // John
  jerusalem: "jerusalem",
  "temple courts": "temple",
  "pool of bethesda": "bethesda",
  "pool of siloam": "siloam",
  bethany: "bethany",
  "bethany beyond the jordan": "bethany-beyond-jordan",
  cana: "cana",
  capernaum: "capernaum",
  sychar: "sychar",
  "sychar and jacob's well": "sychar",
  "sychar in samaria": "sychar",
  "sychar (samaria)": "sychar",
  samaria: "sychar",
  "sea of galilee": "sea-of-galilee",
  "hillside where the crowd ate": "galilee-hillside",
  tiberias: "tiberias",
  "jordan river": "jordan",
  "kidron valley": "kidron",
  "garden across the kidron": "garden",
  "mount of olives": "olives",
  praetorium: "praetorium",
  golgotha: "golgotha",
  "garden tomb": "tomb",
};

/** Strip traditional/approximate site labels and keep the leading place name. */
export function normalizePlaceName(name: string): string {
  return name
    .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
    .replace(/,\s*(?:traditional|approximate|possible) site/gi, "")
    .replace(/\s*\((?:traditional site|approximate site|possible site)\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function placeKeyFromName(name: string): string | undefined {
  const normalized = normalizePlaceName(name);
  const candidates = [normalized];
  // "On (Heliopolis)" or "Goshen / Rameses" — also try the leading name.
  const withoutParens = normalized.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  if (withoutParens) candidates.push(withoutParens);
  for (const value of candidates) {
    if (NAME_ALIASES[value]) return NAME_ALIASES[value];
    const first = value.split(" / ")[0]?.trim();
    if (first && NAME_ALIASES[first]) return NAME_ALIASES[first];
  }
  return undefined;
}

function builtScenesForBook(bookSlug: string): BookSceneEntry[] {
  const book = getRawBookIndex(bookSlug);
  if (!book) return [];
  return book.scenes.filter((scene) => scene.status === "built");
}

/** Scenes in story order whose `places` list includes this pin or stop. */
export function scenesForPlaceName(name: string, bookSlug: string): PlaceSceneLink[] {
  const key = placeKeyFromName(name);
  if (!key) return [];
  return builtScenesForBook(bookSlug)
    .filter((scene) => scene.places?.includes(key))
    .map((scene) => ({ id: scene.id, title: scene.title }));
}

export function markersWithScenes<T extends { name: string }>(
  markers: T[],
  bookSlug: string,
): (T & { scenes: PlaceSceneLink[] })[] {
  return markers.map((marker) => ({ ...marker, scenes: scenesForPlaceName(marker.name, bookSlug) }));
}

/** Like scenesForPlaceName, but using an already-loaded book scene list (hub). */
export function scenesForPlaceFromList(name: string, scenes: BookSceneEntry[]): PlaceSceneLink[] {
  const key = placeKeyFromName(name);
  if (!key) return [];
  return scenes
    .filter((scene) => scene.status === "built" && scene.places?.includes(key))
    .map((scene) => ({ id: scene.id, title: scene.title }));
}

export function isGenesisOverviewMapId(mapId?: string): boolean {
  return mapId === "ancient-near-east" || mapId === "canaan" || mapId === "egypt" || mapId === "table-of-nations" || mapId === "primeval-near-east";
}
