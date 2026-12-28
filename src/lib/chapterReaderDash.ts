import { isGodOrLordPerson } from "@/lib/divinePeople";
import { getBookIndex, type CastPerson } from "@/lib/books";
import { bundledBookBySlug } from "@/lib/scripture/bundledBooksMeta";
import { cardForCastPerson, cardFrontVisual, characterCardsForJourney, getCollectionCard } from "@/lib/cards";
import { getScene, maps, routes, type MapInfo } from "@/lib/content";
import { MAX_LABELED_MAP_POINTS, preferredPlacesForScene, selectMapPlaces } from "@/lib/mapPoints";
import { placeKeyFromName } from "@/lib/placeScenes";
import { scenesForChapter } from "@/lib/resumeChapter";

/** Character ids that must never be shown as a person. God appears only as light, cloud, or voice. */
export const LIGHT_ONLY_CAST_IDS = new Set(["the_lord", "god", "yhwh", "the-lord"]);

export type DashScene = {
  id: string;
  title: string;
  reference: string;
  image: string;
  from: number;
  to: number;
  places: string[];
  mapId?: string;
  mapRouteId?: string;
  castIds: string[];
};

export type DashPerson = {
  id: string;
  name: string;
  role: string;
  /** Set only for people we may show with a portrait. Never set for the LORD. */
  portrait?: { src: string; objectPosition: string };
  asLight?: boolean;
};

export type DashMapPlace = {
  name: string;
  lng: number;
  lat: number;
  note?: string;
  scenes: { id: string; title: string }[];
};

export type DashMap = {
  mapId: string;
  title: string;
  context?: string;
  center: [number, number];
  zoom: number;
  places: DashMapPlace[];
  routePath?: [number, number][];
};

export type ChapterReaderDashData = {
  bookSlug: string;
  bookName: string;
  chapter: number;
  lastChapter: number;
  scenes: DashScene[];
  people: DashPerson[];
  map?: DashMap;
};

function portraitForPerson(
  person: Pick<CastPerson, "id" | "cardId">,
  bookSlug: string,
): { src: string; objectPosition: string } | undefined {
  const id = person.id;
  if (LIGHT_ONLY_CAST_IDS.has(id)) return undefined;
  // Honor an explicit cast cardId first (cross-book reuse, or a card whose id differs from char-<castId>,
  // e.g. Genesis Manasseh -> char-manasseh-genesis, since char-manasseh is King Manasseh of Judah).
  const linked = cardForCastPerson(person, characterCardsForJourney(bookSlug));
  if (linked) {
    const visual = cardFrontVisual(linked);
    // A linked card is authoritative: never fall through to a different person's card with a similar id.
    return visual.kind === "photo" ? { src: visual.src, objectPosition: visual.objectPosition } : undefined;
  }
  const candidates = [
    `char-${id}`,
    `char-${id.replace(/_/g, "-")}`,
    `char-${id.replace(/-/g, "_")}`,
    id,
  ];
  for (const key of candidates) {
    const card = getCollectionCard(key);
    if (!card) continue;
    const visual = cardFrontVisual(card);
    if (visual.kind !== "photo") continue;
    return { src: visual.src, objectPosition: visual.objectPosition };
  }
  return undefined;
}

function personFromCast(person: CastPerson, bookSlug: string): DashPerson {
  const asLight = LIGHT_ONLY_CAST_IDS.has(person.id);
  return {
    id: person.id,
    name: person.name,
    role: person.role,
    portrait: asLight ? undefined : portraitForPerson(person, bookSlug),
    asLight: asLight || undefined,
  };
}

function mapForChapter(
  book: NonNullable<ReturnType<typeof getBookIndex>>,
  scenes: DashScene[],
): DashMap | undefined {
  const mapId = scenes.find((scene) => scene.mapId)?.mapId ?? book.mapId;
  if (!mapId) return undefined;
  const map: MapInfo | undefined = maps[mapId];
  if (!map) return undefined;

  const preferred: string[] = [];
  const seen = new Set<string>();
  for (const scene of scenes) {
    const names = preferredPlacesForScene(scene.id) ?? scene.places;
    for (const name of names) {
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      preferred.push(name);
      if (preferred.length >= MAX_LABELED_MAP_POINTS) break;
    }
    if (preferred.length >= MAX_LABELED_MAP_POINTS) break;
  }

  const selected = selectMapPlaces(map.places, {
    preferred: preferred.length > 0 ? preferred : undefined,
    focus: map.focusPlaces,
  }).slice(0, MAX_LABELED_MAP_POINTS);

  if (selected.length === 0) return undefined;

  const places: DashMapPlace[] = selected.map((place) => ({
    name: place.name,
    lng: place.lng,
    lat: place.lat,
    note: place.note,
    scenes: scenes.filter((scene) => {
      // Scene places are stored as keys (e.g. "temple"); match them through the pin name's place key,
      // and keep the old display-name match as a fallback.
      const key = placeKeyFromName(place.name);
      return scene.places.some(
        (name) => (key !== undefined && name.toLowerCase() === key) || name.toLowerCase() === place.name.toLowerCase(),
      );
    })
      .map((scene) => ({ id: scene.id, title: scene.title })),
  }));

  const routeId = scenes.find((scene) => scene.mapRouteId)?.mapRouteId;
  const routePath = routeId && routes[routeId]?.path ? routes[routeId].path : undefined;

  return {
    mapId,
    title: map.title,
    context: map.context,
    center: map.center,
    zoom: map.zoom,
    places,
    routePath,
  };
}

/** Gather the side-panel data already on a chapter, or null when there is nothing calm to show. */
export function chapterReaderDashData(slug: string, chapter: number): ChapterReaderDashData | null {
  const book = getBookIndex(slug);
  if (!book) return null;
  const spans = scenesForChapter(slug, chapter);
  const entriesById = new Map(book.scenes.map((entry) => [entry.id, entry]));

  const scenes: DashScene[] = spans.map((span) => {
    const entry = entriesById.get(span.id);
    const content = getScene(span.id);
    return {
      id: span.id,
      title: span.title,
      reference: entry?.reference ?? `${book.name} ${chapter}`,
      image: content?.image ?? entry?.thumbnail ?? "",
      from: span.from,
      to: span.to,
      places: entry?.places ?? [],
      mapId: entry?.mapId,
      mapRouteId: entry?.mapRouteId,
      castIds: entry?.castIds ?? [],
    };
  });

  const wanted = new Set(scenes.flatMap((scene) => scene.castIds));
  const people: DashPerson[] = [];
  const seen = new Set<string>();
  // Keep book-cast order, but only people who appear in this chapter's scenes.
  for (const person of book.cast) {
    // The Narrator is only the audio narration voice, never listed among the chapter's people (Barry, Dec 20 2026).
    if (person.id === "narrator" || isGodOrLordPerson(person.id, person.name)) continue;
    if (!wanted.has(person.id) || seen.has(person.id)) continue;
    seen.add(person.id);
    people.push(personFromCast(person, book.slug));
  }

  const map = mapForChapter(book, scenes);
  if (scenes.length === 0 && people.length === 0 && !map) return null;

  return {
    bookSlug: book.slug,
    bookName: book.name,
    chapter,
    lastChapter: bundledBookBySlug(slug)?.lastChapter ?? 0,
    scenes,
    people,
    map,
  };
}

/** The scene covering this verse, or the first scene in the chapter. */
export function dashSceneForVerse(scenes: readonly DashScene[], verse: number): DashScene | undefined {
  if (scenes.length === 0) return undefined;
  if (!Number.isInteger(verse) || verse < 1) return scenes[0];
  return scenes.find((scene) => verse >= scene.from && verse <= scene.to) ?? scenes[0];
}
