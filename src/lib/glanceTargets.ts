import { getRawBookIndex, type BookSceneEntry, type CastPerson } from "@/lib/books";
import { cardsForBook, type CollectionCard } from "@/lib/cards";
import lukeIntroCards from "@/data/cards/luke.json";
import { maps, type MapInfo, type MapPlace } from "@/lib/content";
import { normalizePlaceName, scenesForPlaceFromList, type PlaceSceneLink } from "@/lib/placeScenes";

export type GlanceSceneLink = PlaceSceneLink;

export type GlanceWhoTarget =
  | { kind: "card"; name: string; card: CollectionCard; cards: CollectionCard[] }
  | { kind: "scene"; name: string; description: string; scene: GlanceSceneLink; href: string }
  | { kind: "chapter"; name: string; description: string; href: string; chapter: number }
  | { kind: "text"; name: string; description?: string };

export type GlanceWhereTarget =
  | {
      kind: "map";
      name: string;
      mapId: string;
      mapTitle: string;
      placeName: string;
      /** Named pins to fit when a glance label mentions more than one place. */
      placeNames?: string[];
      lng: number;
      lat: number;
      note?: string;
      scenes: GlanceSceneLink[];
    }
  | { kind: "scenes"; name: string; scenes: GlanceSceneLink[] };

const PERSON_ALIASES: Record<string, string[]> = {
  abraham: ["abram", "abraham"],
  abram: ["abram", "abraham"],
  sarah: ["sarai", "sarah"],
  sarai: ["sarai", "sarah"],
  israel: ["jacob", "israel"],
  jacob: ["jacob", "israel"],
  peter: ["peter", "simon peter"],
  "simon peter": ["peter", "simon peter"],
  "the samaritan woman": ["the samaritan woman", "the woman at the well", "samaritan woman"],
  "the woman at the well": ["the samaritan woman", "the woman at the well", "samaritan woman"],
  "john the baptist": ["john the baptist", "john baptist"],
  "the disciple whom jesus loved": ["the disciple jesus loved", "beloved disciple"],
  "the disciple jesus loved": ["the disciple whom jesus loved", "beloved disciple"],
  "beloved disciple": ["the disciple jesus loved", "the disciple whom jesus loved"],
  pharaoh: ["pharaoh", "pharaoh of the exodus", "pharaoh of joseph"],
};

/** When a glance place has no `scene.places` keys, match scenes by title or id. */
const PLACE_SCENE_ALIASES: Record<string, string[]> = {
  eden: ["eden", "garden"],
  ararat: ["ararat", "the-flood", "flood", "dove-and-altar", "rainbow"],
  moab: ["moab"],
  bethlehem: ["bethlehem"],
  "boaz's field": ["gleans", "kindness", "field"],
  "boazs field": ["gleans", "kindness", "field"],
  "threshing floor": ["threshing"],
  "town gate": ["town-gate", "town gate", "gate"],
};

export function normalizeGlanceLabel(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripParens(value: string): string {
  return value.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
}

function withoutLeadingThe(value: string): string {
  return value.replace(/^the\s+/, "");
}

/** Full label, text outside parentheses, and each comma/and-separated part. */
export function labelParts(name: string): string[] {
  const raw = normalizeGlanceLabel(name);
  const parts = new Set<string>([raw, stripParens(raw), withoutLeadingThe(raw), withoutLeadingThe(stripParens(raw))]);
  const inner = raw.match(/\(([^)]+)\)/g) ?? [];
  for (const chunk of inner) {
    for (const piece of chunk.slice(1, -1).split(/,| and /i)) {
      const trimmed = normalizeGlanceLabel(piece);
      if (trimmed) parts.add(trimmed);
    }
  }
  for (const piece of stripParens(raw).split(/\s*(?:,|;|&|\/| and )\s*/i)) {
    const trimmed = normalizeGlanceLabel(piece);
    if (trimmed) parts.add(trimmed);
  }
  return [...parts].filter(Boolean);
}

function expandPersonNeedles(value: string): string[] {
  const key = normalizeGlanceLabel(value);
  const aliases = PERSON_ALIASES[key] ?? PERSON_ALIASES[withoutLeadingThe(key)] ?? [];
  return [...new Set([key, withoutLeadingThe(key), stripParens(key), ...aliases])].filter(Boolean);
}


/** A single-word name may appear inside "and Lazarus", but not inside a longer identifying phrase. */
function nameContainOk(haystack: string, name: string): boolean {
  if (!haystack.includes(name)) return false;
  if (name.split(" ").length > 1) return true;
  const leftovers = haystack.split(/\s+/).filter((token) => token !== name && !/^(and|or|the|a|an|&)$/.test(token));
  return leftovers.length === 0;
}

function personScore(candidate: string, needles: string[]): number {
  const n = normalizeGlanceLabel(candidate);
  const np = withoutLeadingThe(stripParens(n));
  let best = 0;
  for (const needle of needles) {
    for (const x of expandPersonNeedles(needle)) {
      const y = withoutLeadingThe(stripParens(x));
      if (!y) continue;
      if (n === x || np === y) best = Math.max(best, 1000 + y.length);
      else if (np.startsWith(`${y} `) || y.startsWith(`${np} `)) best = Math.max(best, 800 + Math.min(y.length, np.length));
      else if (np.includes(y) || (y.includes(np) && nameContainOk(y, np))) best = Math.max(best, 600 + Math.min(y.length, np.length));
    }
  }
  return best;
}

function characterCardsForBook(bookSlug: string): CollectionCard[] {
  const cards = cardsForBook(bookSlug).filter((card) => card.type === "character");
  if (bookSlug !== "luke") return cards;
  const extras = (lukeIntroCards as { cards: CollectionCard[] }).cards.filter((card) => card.type === "character");
  const seen = new Set(cards.map((card) => card.id));
  return [...cards, ...extras.filter((card) => !seen.has(card.id))];
}

function peopleInOrder(name: string): string[] {
  const core = stripParens(normalizeGlanceLabel(name));
  return core
    .split(/\s*(?:,|;|&| and )\s*/i)
    .map((part) => part.replace(/^(?:and|&)\s+/i, "").trim())
    .filter((part) => part && part !== "the" && part !== "and");
}

function bestCardForNeedles(cards: CollectionCard[], needles: string[]): CollectionCard | undefined {
  let best: { card: CollectionCard; score: number } | undefined;
  for (const card of cards) {
    const idLabel = card.id.replace(/^char-/, "").replace(/_/g, " ").replace(/-/g, " ");
    const score = Math.max(personScore(card.title, needles), personScore(idLabel, needles));
    if (score < 600) continue;
    if (!best || score > best.score) best = { card, score };
  }
  return best?.card;
}

function firstBuiltScene(book: { scenes: BookSceneEntry[] }, sceneIds: string[]): BookSceneEntry | undefined {
  for (const id of sceneIds) {
    const scene = book.scenes.find((entry) => entry.id === id && entry.status === "built");
    if (scene) return scene;
  }
  return undefined;
}

function matchCast(people: CastPerson[], name: string): CastPerson | undefined {
  const needles = labelParts(name);
  let best: { person: CastPerson; score: number } | undefined;
  for (const person of people) {
    const also = person.alsoCalled ?? [];
    const score = Math.max(personScore(person.name, needles), ...also.map((alias) => personScore(alias, needles)), personScore(person.id.replace(/_/g, " ").replace(/-/g, " "), needles));
    if (score < 600) continue;
    if (!best || score > best.score) best = { person, score };
  }
  return best?.person;
}

function lukeChapterHref(person: CastPerson | undefined): { href: string; chapter: number } | undefined {
  const ref = person?.firstAppearance ?? "";
  const match = ref.match(/luke\s+(\d+)/i);
  if (!match) return undefined;
  const chapter = Number(match[1]);
  if (!Number.isFinite(chapter) || chapter < 1) return undefined;
  return { href: `/book/luke/${chapter}`, chapter };
}

function isCombinedCardTitle(title: string): boolean {
  return /\band\b/i.test(stripParens(title));
}

function contextualNeedles(parts: string[], part: string): string[] {
  const set = new Set(parts.map((entry) => normalizeGlanceLabel(entry)));
  const needles = expandPersonNeedles(part);
  const key = normalizeGlanceLabel(part);
  if (key === "mary" && (set.has("martha") || set.has("lazarus"))) {
    needles.push("mary of bethany", "mary bethany");
  }
  return [...new Set(needles.filter(Boolean))];
}

function bestCardForPerson(
  cards: CollectionCard[],
  part: string,
  usedIds: Set<string>,
  allParts: string[],
): CollectionCard | undefined {
  const needles = contextualNeedles(allParts, part);
  let best: { card: CollectionCard; score: number } | undefined;
  for (const card of cards) {
    if (usedIds.has(card.id)) continue;
    const idLabel = card.id.replace(/^char-/, "").replace(/_/g, " ").replace(/-/g, " ");
    let score = Math.max(personScore(card.title, needles), personScore(idLabel, needles));
    if (score < 600) continue;
    if (isCombinedCardTitle(card.title)) score -= 250;
    const titleCore = withoutLeadingThe(stripParens(normalizeGlanceLabel(card.title)));
    for (const needle of needles) {
      const y = withoutLeadingThe(stripParens(normalizeGlanceLabel(needle)));
      if (!y) continue;
      if (titleCore === y || titleCore.startsWith(`${y} of `)) score += 400;
    }
    if (!best || score > best.score) best = { card, score };
  }
  return best?.card;
}

function cardTarget(name: string, cards: CollectionCard[]): GlanceWhoTarget {
  return { kind: "card", name, card: cards[0]!, cards };
}

function cardsForWhoLabel(bookSlug: string, name: string): CollectionCard[] {
  const cards = characterCardsForBook(bookSlug);
  const parts = peopleInOrder(name);
  if (parts.length <= 1) {
    const exact = bestCardForNeedles(cards, [normalizeGlanceLabel(name), stripParens(normalizeGlanceLabel(name))]);
    if (exact && personScore(exact.title, [normalizeGlanceLabel(name)]) >= 800) return [exact];
    const person = parts[0] ? bestCardForPerson(cards, parts[0], new Set(), parts) : undefined;
    if (person) return [person];
    if (exact) return [exact];
    return [];
  }

  const matched: CollectionCard[] = [];
  const used = new Set<string>();
  for (const part of parts) {
    const card = bestCardForPerson(cards, part, used, parts);
    if (!card) continue;
    matched.push(card);
    used.add(card.id);
  }
  return matched;
}

export function whoTarget(bookSlug: string, name: string): GlanceWhoTarget {
  const matched = cardsForWhoLabel(bookSlug, name);
  if (matched.length > 0) return cardTarget(name, matched);

  const book = getRawBookIndex(bookSlug);
  const person = book ? matchCast(book.cast, name) : undefined;
  const description = person?.role;
  const scene = person && book ? firstBuiltScene(book, person.sceneIds) : undefined;
  if (scene) {
    return {
      kind: "scene",
      name,
      description: description ?? "",
      scene: { id: scene.id, title: scene.title },
      href: `/scene/${scene.id}`,
    };
  }
  if (bookSlug === "luke") {
    const chapter = lukeChapterHref(person);
    if (chapter) {
      return { kind: "chapter", name, description: description ?? "", href: chapter.href, chapter: chapter.chapter };
    }
  }
  return { kind: "text", name, description };
}

export function mapsForBook(bookSlug: string): { id: string; map: MapInfo }[] {
  const book = getRawBookIndex(bookSlug);
  const ids: string[] = [];
  const add = (id?: string) => {
    if (id && maps[id] && !ids.includes(id)) ids.push(id);
  };
  if (book) {
    for (const id of book.overviewMapIds ?? []) add(id);
    add(book.mapId);
    for (const item of book.media ?? []) {
      if (item.kind === "map") add(item.mapId);
    }
  }
  for (const id of Object.keys(maps)) {
    if (id === bookSlug || id.startsWith(`${bookSlug}-`)) add(id);
  }
  return ids.map((id) => ({ id, map: maps[id]! }));
}

export function normalizePlaceLabel(name: string): string {
  return withoutLeadingThe(normalizePlaceName(name));
}

export function placeMatchScore(pinName: string, glanceName: string): number {
  const pin = normalizePlaceLabel(pinName);
  const pinCore = withoutLeadingThe(stripParens(pin));
  const parts = labelParts(glanceName).map(normalizePlaceLabel);
  let best = 0;
  for (const part of parts) {
    const core = withoutLeadingThe(stripParens(part));
    if (!core) continue;
    if (pin === part || pinCore === core) best = Math.max(best, 1000 + core.length);
    else if (pinCore.startsWith(core) || core.startsWith(pinCore)) best = Math.max(best, 800 + Math.min(core.length, pinCore.length));
    else if (core.length >= 4 && (pinCore.includes(core) || core.includes(pinCore))) best = Math.max(best, 600 + Math.min(core.length, pinCore.length));
  }
  return best;
}

function sceneAliasNeedles(name: string): string[] {
  const parts = labelParts(name).map(normalizePlaceLabel);
  const needles = new Set<string>();
  for (const part of parts) {
    needles.add(part);
    for (const alias of PLACE_SCENE_ALIASES[part] ?? []) needles.add(alias);
  }
  return [...needles];
}

export function scenesForGlancePlace(name: string, bookSlug: string, scenes?: BookSceneEntry[]): GlanceSceneLink[] {
  const book = getRawBookIndex(bookSlug);
  const list = scenes ?? book?.scenes ?? [];
  const fromKeys = scenesForPlaceFromList(name, list);
  if (fromKeys.length > 0) return fromKeys;
  const needles = sceneAliasNeedles(name).filter((needle) => needle.length >= 4);
  const matched: GlanceSceneLink[] = [];
  for (const scene of list) {
    if (scene.status !== "built") continue;
    const hay = `${scene.id} ${scene.title}`.toLowerCase();
    if (needles.some((needle) => hay.includes(needle))) {
      matched.push({ id: scene.id, title: scene.title });
    }
  }
  return matched;
}

/** Prefer a book map whose id or title is the glance place (e.g. "Egypt" → the Egypt close-up). */
export function mapMatchScore(mapId: string, mapTitle: string, glanceName: string): number {
  const parts = labelParts(glanceName).map(normalizePlaceLabel);
  const idLabel = normalizePlaceLabel(mapId.replace(/-/g, " "));
  const title = normalizePlaceLabel(mapTitle);
  let best = 0;
  for (const part of parts) {
    const core = withoutLeadingThe(stripParens(part));
    if (!core || core.length < 4) continue;
    if (normalizePlaceLabel(mapId) === core || idLabel === core) best = Math.max(best, 1200 + core.length);
    else if (title === core || title.startsWith(`${core} `) || title.startsWith(`${core},`)) best = Math.max(best, 1100 + core.length);
    else if (core.length >= 5 && (title.includes(core) || idLabel.includes(core))) best = Math.max(best, 900 + core.length);
  }
  return best;
}

export function whereTarget(bookSlug: string, name: string, scenes?: BookSceneEntry[]): GlanceWhereTarget {
  let best:
    | {
        score: number;
        zoom: number;
        hits: number;
        mapId: string;
        map: MapInfo;
        places: { place: MapPlace; score: number }[];
      }
    | undefined;
  for (const entry of mapsForBook(bookSlug)) {
    const matched = entry.map.places
      .map((place) => ({ place, score: placeMatchScore(place.name, name) }))
      .filter((item) => item.score >= 600)
      .sort((a, b) => b.score - a.score);
    const titleScore = mapMatchScore(entry.id, entry.map.title, name);
    const placeScore = matched[0]?.score ?? 0;
    const score = Math.max(titleScore, placeScore);
    if (score < 600) continue;
    const zoom = entry.map.zoom ?? 0;
    const hits = matched.length || (titleScore >= 900 ? entry.map.places.length : 0);
    if (
      !best ||
      score > best.score ||
      (score === best.score && hits > best.hits) ||
      (score === best.score && hits === best.hits && zoom > best.zoom)
    ) {
      best = { score, zoom, hits, mapId: entry.id, map: entry.map, places: matched };
    }
  }
  const foundScenes = scenesForGlancePlace(name, bookSlug, scenes);
  if (best) {
    const focus = best.places.length > 0 ? best.places.map((item) => item.place) : best.map.places;
    const primary = focus[0]!;
    const placeNames = focus.map((place) => place.name);
    const displayName = placeNames.length > 1 ? name : primary.name;
    return {
      kind: "map",
      name,
      mapId: best.mapId,
      mapTitle: best.map.title,
      placeName: displayName,
      placeNames,
      lng: primary.lng,
      lat: primary.lat,
      note: focus.length === 1 ? primary.note : undefined,
      scenes: foundScenes,
    };
  }
  return { kind: "scenes", name, scenes: foundScenes };
}
