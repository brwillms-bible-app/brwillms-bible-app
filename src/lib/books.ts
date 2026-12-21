import genesisIndex from "@/data/books/genesis.json";
import genesisCast from "@/data/cast/genesis.json";
import johnIndex from "@/data/books/john.json";
import johnCast from "@/data/cast/john.json";
import lukeIndex from "@/data/books/luke.json";
import lukeCast from "@/data/cast/luke.json";
import periodsData from "@/data/timeline/periods.json";
import { bookIntros, getScene, scenes, type BookIntro, type Scene } from "@/lib/content";
import { isHiddenSceneId, withoutHiddenScenes } from "@/lib/hiddenScenes";
import { applyV1ScopeToBook } from "@/lib/v1Scope";
import type { AppPalette } from "@/lib/palette";
import { OT_META_REGISTRY as OT_REGISTRY } from "@/lib/otMetaRegistry";

export type BookSceneStatus = "built" | "coming-soon";

export interface BookSceneEntry {
  id: string;
  title: string;
  reference: string;
  canonicalRef?: string;
  order: number;
  era: string;
  palette: AppPalette;
  timelineId: string;
  castIds: string[];
  mapRouteId?: string;
  mapId?: string;
  /** Canonical place keys used to link map pins to this scene. */
  places?: string[];
  /** Empty for text-only scenes whose painting has not been made yet. */
  thumbnail: string;
  status: BookSceneStatus;
  objectiveId?: string;
}

export interface DiscussionPrompt {
  id: string;
  draft: boolean;
  prompt: string;
  sceneId?: string;
  scope?: "book";
}

export interface CastPerson {
  id: string;
  name: string;
  alsoCalled?: string[];
  role: string;
  firstAppearance: string;
  firstAppearanceNote?: string;
  sceneIds: string[];
  /** Shared album card to show for this person (same card id everywhere; never a per-book copy). */
  cardId?: string;
  /** Note documenting why this cast entry reuses a portrait card from another book (same biblical person). */
  reuseNote?: string;
  /** Unnamed or group minor role (kept for audio/speaker alignment; excluded from People portrait grids). */
  minorRole?: boolean;
}

export interface TimelinePeriod {
  id: string;
  label: string;
  order: number;
  caption?: string;
  /** Short lowercase phrase for the book timeline card ("in the life of Jesus"). */
  phrase?: string;
}

/** One hand-picked event on a book's timeline card (title, BSB reference, optional scene to open). */
export interface BookTimelineEventDef {
  id: string;
  title: string;
  /** Short dot label (about 14 characters). Defaults to the title. */
  label?: string;
  reference: string;
  sceneId?: string;
}

/** One main section of a longer book: starts at `fromSceneId` and runs to the next section's start. */
export interface BookTimelineSectionDef {
  id: string;
  label: string;
  fromSceneId: string;
}

/** Book-at-a-glance intro card (5 W's). Written in our own words; keyVerse.text is exact BSB. */
export interface BookGlance {
  title: string;
  tagline: string;
  why: string;
  who: string[];
  what: string;
  where: string[];
  when: string;
  keyVerse: { ref: string; text: string };
  journey: string;
}

export type BookMediaKind = "map" | "timeline" | "diagram";

/** One entry in a book's Media section (below the scenes). */
export interface BookMediaItem {
  id: string;
  kind: BookMediaKind;
  title: string;
  blurb: string;
  /** maps.json key for kind "map". */
  mapId?: string;
  /** Optional routes (maps.json "routes" keys) drawn as journey cards under the map. */
  routeIds?: string[];
}

export interface BookIndex {
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  introKey: string;
  timelineIds: string[];
  /** Book timeline card: era phrase shown in the card head (the peek replaces it). Falls back to the period's phrase. */
  timelinePhrase?: string;
  /** Book timeline card: hand-picked events (up to 12). Without it, built scenes are the events. */
  timelineEvents?: BookTimelineEventDef[];
  /** Book timeline card: 5 to 10 main sections for books with more than 12 events. Without it, scenes are split by chapter. */
  timelineSections?: BookTimelineSectionDef[];
  /** Book timeline page: "eras" shows the authored sections as era rows. Set only where the sections really are eras. */
  timelineGrouping?: "eras";
  mapId?: string;
  overviewRouteIds: string[];
  /** Close-up and region maps offered on the book hub switcher. */
  overviewMapIds?: string[];
  featuredSceneId?: string;
  defaultPalette?: AppPalette;
  scenes: BookSceneEntry[];
  discussions: DiscussionPrompt[];
  glance?: BookGlance;
  media?: BookMediaItem[];
  /** OT registry books: hidden until true. Genesis and John omit it. */
  enabled?: boolean;
  /** Text-only book: no narration audio yet; scenes show the coded "Art coming" slot until art exists. */
  textOnly?: boolean;
  intro: BookIntro;
  cast: CastPerson[];
  periods: TimelinePeriod[];
}

const indexes: Record<string, { raw: Omit<BookIndex, "intro" | "cast" | "periods">; cast: CastPerson[] }> = {
  genesis: {
    raw: genesisIndex as Omit<BookIndex, "intro" | "cast" | "periods">,
    cast: (genesisCast as { people: CastPerson[] }).people,
  },
  john: {
    raw: johnIndex as Omit<BookIndex, "intro" | "cast" | "periods">,
    cast: (johnCast as { people: CastPerson[] }).people,
  },
  luke: {
    raw: lukeIndex as Omit<BookIndex, "intro" | "cast" | "periods">,
    cast: (lukeCast as { people: CastPerson[] }).people,
  },
};

// Old Testament books from the shared registry (one file set per book; see src/lib/otRegistry.ts).
const otIntros: Record<string, BookIntro> = {};
for (const entry of OT_REGISTRY) {
  const raw = entry.index as Omit<BookIndex, "intro" | "cast" | "periods"> & { intro?: BookIntro };
  indexes[entry.slug] = { raw, cast: (entry.cast as { people: CastPerson[] }).people };
  if (raw.intro) otIntros[raw.introKey] = raw.intro;
}

export const timelinePeriods: TimelinePeriod[] = (periodsData as { periods: TimelinePeriod[] }).periods;

export function listBookSlugs(): string[] {
  return Object.keys(indexes);
}

export function getRawBookIndex(slug: string): BookIndex | undefined {
  const found = indexes[slug];
  if (!found) return undefined;
  const intro = bookIntros[found.raw.introKey] ?? otIntros[found.raw.introKey];
  if (!intro) return undefined;
  const periods = found.raw.timelineIds
    .map((id) => timelinePeriods.find((p) => p.id === id))
    .filter((p): p is TimelinePeriod => Boolean(p));
  // Hidden duplicate scenes (hiddenScenes.ts) never appear in any book's scene list, raw or scoped.
  return { ...found.raw, intro, cast: found.cast, periods, scenes: withoutHiddenScenes(found.raw.scenes) };
}

/** Book hub and v1 navigation see the scoped view. Use getRawBookIndex to read paused later content. */
export function getBookIndex(slug: string): BookIndex | undefined {
  const raw = getRawBookIndex(slug);
  if (!raw) return undefined;
  return applyV1ScopeToBook(raw);
}

export function bookIndexByName(name: string): BookIndex | undefined {
  return Object.keys(indexes)
    .map(getBookIndex)
    .find((b) => b && b.name === name);
}

export function scenesInStoryOrder(book: BookIndex): BookSceneEntry[] {
  return [...book.scenes].sort((a, b) => a.order - b.order);
}

export function builtScenesInStoryOrder(book: BookIndex): BookSceneEntry[] {
  return scenesInStoryOrder(book).filter((s) => s.status === "built");
}

export interface SceneNav {
  hub?: { slug: string; name: string };
  prev?: BookSceneEntry;
  next?: BookSceneEntry;
}

export function findBookScene(id: string): { book: BookIndex; entry: BookSceneEntry } | undefined {
  for (const slug of Object.keys(indexes)) {
    const book = getRawBookIndex(slug);
    if (!book) continue;
    const entry = book.scenes.find((s) => s.id === id);
    if (entry) return { book, entry };
  }
  return undefined;
}

/** Prev/next among built scenes in book story order. Coming-soon ids are skipped as neighbors, but a coming-soon page still gets a hub and built neighbors. */
function navFromBook(book: BookIndex, sceneId: string): SceneNav | undefined {
  const ordered = scenesInStoryOrder(book);
  const current = ordered.find((s) => s.id === sceneId);
  if (!current) return undefined;
  const built = builtScenesInStoryOrder(book);
  const prev = [...built].reverse().find((s) => s.order < current.order);
  const next = built.find((s) => s.order > current.order);
  return {
    hub: { slug: book.slug, name: book.name },
    prev,
    next,
  };
}

export function sceneNavigation(sceneId: string): SceneNav {
  for (const slug of Object.keys(indexes)) {
    const scoped = getBookIndex(slug);
    if (scoped) {
      const fromScoped = navFromBook(scoped, sceneId);
      if (fromScoped) return fromScoped;
    }
  }
  // Paused later-book scenes keep a hub link but are hidden from v1 entry points.
  for (const slug of Object.keys(indexes)) {
    const raw = getRawBookIndex(slug);
    if (!raw) continue;
    const fromRaw = navFromBook(raw, sceneId);
    if (fromRaw) return fromRaw;
  }
  // Scenes that live only in scenes.json (the old hidden-nav Gospel scenes "word-was-god" and
  // "shepherds-angels") are placed by verse inside their own book. They stay out of the book's scene
  // list and sequences, but get their book's hub and in-book Previous/Next.
  const standalone = scenes.find((s) => s.id === sceneId);
  if (standalone) {
    const fromOwnBook = navForStandaloneScene(standalone);
    if (fromOwnBook) return fromOwnBook;
  }
  // Last resort: global scenes.json neighbors, but never across a book boundary.
  const idx = scenes.findIndex((s) => s.id === sceneId);
  if (idx < 0) return {};
  const ownBook = scenes[idx].book;
  // Skip hidden scenes so no other scene's Previous/Next can land on them (walk on to the next
  // same-book neighbor), and never across a book boundary.
  const neighbor = (step: -1 | 1): Scene | undefined => {
    for (let i = idx + step; i >= 0 && i < scenes.length; i += step) {
      if (scenes[i].book !== ownBook) return undefined;
      if (!isHiddenSceneId(scenes[i].id)) return scenes[i];
    }
    return undefined;
  };
  const prevSameBook = neighbor(-1);
  const nextSameBook = neighbor(1);
  const asEntry = (s?: Scene): BookSceneEntry | undefined =>
    s
      ? {
          id: s.id,
          title: s.title,
          reference: s.passage,
          order: idx,
          era: "",
          palette: (s as Scene & { palette?: AppPalette }).palette ?? "clay",
          timelineId: "",
          castIds: [],
          thumbnail: s.image ?? "",
          status: "built",
        }
      : undefined;
  return { prev: asEntry(prevSameBook), next: asEntry(nextSameBook) };
}

/** Start chapter and verse of a passage label such as "Luke 2:8-14" or "John 1:1-18". */
function startOfReference(ref: string): [number, number] | undefined {
  const m = /(\d+):(\d+)/.exec(ref ?? "");
  return m ? [Number(m[1]), Number(m[2])] : undefined;
}

function compareStart(a: [number, number], b: [number, number]): number {
  return a[0] - b[0] || a[1] - b[1];
}

/**
 * Navigation for a scene that is in scenes.json but in no book index. Previous is the last built scene
 * of the same book that starts before it; Next is the first built scene of the same book that starts at
 * or after it (so a scene whose verses sit inside a listed scene leads on to that listed scene).
 * Returns undefined when the scene's book has no index, so the caller can fall back.
 */
function navForStandaloneScene(scene: Scene): SceneNav | undefined {
  const slug = Object.keys(indexes).find((key) => getRawBookIndex(key)?.name === scene.book);
  if (!slug) return undefined;
  const book = getBookIndex(slug) ?? getRawBookIndex(slug);
  if (!book) return undefined;
  const hub = { slug: book.slug, name: book.name };
  const start = startOfReference(scene.passage);
  if (!start) return { hub };
  const built = builtScenesInStoryOrder(book).filter((entry) => entry.id !== scene.id);
  let prev: BookSceneEntry | undefined;
  let next: BookSceneEntry | undefined;
  for (const entry of built) {
    const entryStart = startOfReference(entry.reference);
    if (!entryStart) continue;
    const c = compareStart(entryStart, start);
    if (c < 0) {
      if (!prev || compareStart(entryStart, startOfReference(prev.reference) ?? entryStart) >= 0) prev = entry;
    } else {
      // Compare candidate starts with each other (never their distances from this scene).
      const nextStart = next ? startOfReference(next.reference) : undefined;
      if (!next || !nextStart || compareStart(entryStart, nextStart) < 0) next = entry;
    }
  }
  return { hub, prev, next };
}

export function hubHrefForBook(name: string): string | undefined {
  const book = bookIndexByName(name);
  return book ? `/book/${book.slug}` : undefined;
}


export { walkingThroughTitle } from "@/lib/walkingThrough";

export { getScene };
