import { resumeContinueLabel } from "@/lib/resumeLabel";
import { bookIndexByName } from "@/lib/books";
import { readCollectionProgress } from "@/lib/collectionProgress";
import { readLastScene, resumeTargetHref, type SceneSummary } from "@/lib/continueProgress";
import { bookCarouselSlides, type CarouselSlide } from "@/lib/genesisCarousel";
import { OT_BOOKS } from "@/lib/otBooks";
import { NT_BOOKS } from "@/lib/ntBooks";
import { v1HomeScenesByBook } from "@/lib/v1Scope";
import { readableTextHref } from "@/lib/plainReading";
import { readRecentBooks } from "@/lib/recentBooks";

export const DEFAULT_ACTIVE_BOOK_SLUG = "genesis";
export const DEFAULT_ACTIVE_BOOK_NAME = "Genesis";

export interface BookCatalogEntry {
  slug: string;
  name: string;
  scenes: SceneSummary[];
}

export interface ActiveBook {
  slug: string;
  name: string;
  hubHref: string;
  startChapterHref: string;
  firstScene: SceneSummary | null;
  slides: CarouselSlide[];
  hasScenes: boolean;
  /** True when the book has bundled chapter pages (text, and listen when recorded). */
  hasChapterReader: boolean;
  ctaLabel: string;
  ctaHref: string;
}

export const FALLBACK_FIRST_SCENE: SceneSummary = {
  id: "creation-light",
  title: "Day One: Light Shines",
  image: "/art/creation-light.webp",
  passage: "Genesis 1:1-5",
};

function slugifyBookName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** In-scope books that have playable scenes, in story order. Inject a catalog in tests for later books. */
export function booksWithScenes(catalog?: BookCatalogEntry[]): BookCatalogEntry[] {
  if (catalog) return catalog;
  return v1HomeScenesByBook().map(({ book, scenes }) => {
    const index = bookIndexByName(book);
    return {
      slug: index?.slug ?? slugifyBookName(book),
      name: index?.name ?? book,
      scenes: scenes.map((scene) => ({
        id: scene.id,
        title: scene.title,
        image: scene.image ?? "",
        passage: scene.passage,
      })),
    };
  });
}

/** Scene-backed books plus every Old Testament book and listed New Testament book (so overviews can be focused before they have scenes). */
export function knownBooks(catalog?: BookCatalogEntry[]): BookCatalogEntry[] {
  const withScenes = booksWithScenes(catalog);
  if (catalog) return withScenes;
  const bySlug = new Map(withScenes.map((book) => [book.slug, book]));
  return [...OT_BOOKS, ...NT_BOOKS].map((book) => {
    const existing = bySlug.get(book.slug);
    return existing ?? { slug: book.slug, name: book.name, scenes: [] };
  });
}

export function bookNameForSlug(slug: string, catalog: BookCatalogEntry[] = knownBooks()): string {
  return catalog.find((book) => book.slug === slug)?.name ?? slug;
}

export function bookSlugForSceneId(sceneId: string, catalog: BookCatalogEntry[] = booksWithScenes()): string | undefined {
  return catalog.find((book) => book.scenes.some((scene) => scene.id === sceneId))?.slug;
}

function bookForSceneId(catalog: BookCatalogEntry[], sceneId: string | null | undefined): BookCatalogEntry | undefined {
  if (!sceneId) return undefined;
  return catalog.find((book) => book.scenes.some((scene) => scene.id === sceneId));
}

/** Older or alternate slugs that name the same book as a catalog entry. */
const HREF_SLUG_ALIASES: Record<string, string> = { psalm: "psalms" };

/**
 * The book named by a saved reading link: a chapter (/book/john/3, /read/ruth/1),
 * a book hub (/book/ruth), or a scene page (/scene/<id>).
 */
export function bookSlugFromHref(
  href: string | null | undefined,
  catalog: BookCatalogEntry[] = knownBooks(),
): string | undefined {
  if (!href || !href.startsWith("/") || href.startsWith("//")) return undefined;
  const path = href.split("#")[0].split("?")[0];
  const scene = /^\/scene\/([A-Za-z0-9-]+)\/?$/.exec(path);
  if (scene) return bookForSceneId(booksWithScenes(), scene[1])?.slug;
  const book = /^\/(?:book|read)\/([A-Za-z0-9_-]+)(?:\/\d+)?\/?$/.exec(path);
  if (!book) return undefined;
  const raw = book[1].toLowerCase();
  const slug = HREF_SLUG_ALIASES[raw] ?? raw;
  return catalog.find((entry) => entry.slug === slug)?.slug;
}

function bookFromProgress(catalog: BookCatalogEntry[], completedSceneIds: readonly string[]): BookCatalogEntry | undefined {
  const done = new Set(completedSceneIds);
  let found: BookCatalogEntry | undefined;
  for (const book of catalog) {
    for (const scene of book.scenes) {
      if (done.has(scene.id)) found = book;
    }
  }
  return found;
}

function ctaForBook(
  book: BookCatalogEntry,
  lastSceneId: string | null | undefined,
  completedSceneIds: readonly string[],
  lastVerse?: number,
): Pick<ActiveBook, "ctaLabel" | "ctaHref"> {
  // Chapter pages stay available via startChapterHref. Home opens a scene or readable text, not audio.
  const firstScene = book.scenes[0];
  const textHref = readableTextHref(book.slug, 1);
  // Luke keeps its home CTA on the chapter reader (chapters 1-12 have chapter recordings) even now that it has scene pages.
  const startHref =
    book.slug === "luke"
      ? `/book/luke/1`
      : firstScene
        ? `/scene/${firstScene.id}`
        : (textHref ?? `/book/${book.slug}/1`);
  const startLabel =
    book.slug === "genesis"
      ? "Begin with Genesis"
      : firstScene && book.slug !== "luke"
        ? "Open the first scene"
        : `Begin with ${book.name}`;
  const ids = new Set(book.scenes.map((scene) => scene.id));
  if (lastSceneId && ids.has(lastSceneId)) {
    // Saved position in this book: the one resume label, "Continue <Book> <n>" (audit finding 8).
    const href = resumeTargetHref(lastSceneId, lastVerse);
    return { ctaLabel: resumeContinueLabel(href, lastSceneId), ctaHref: href };
  }
  const next = book.scenes.find((scene) => !completedSceneIds.includes(scene.id));
  const earnedInBook = book.scenes.some((scene) => completedSceneIds.includes(scene.id));
  if (next && earnedInBook) {
    // Progress but no saved position: never say "Continue" (audit finding 8).
    return { ctaLabel: `Read ${book.name}`, ctaHref: `/scene/${next.id}` };
  }
  return { ctaLabel: startLabel, ctaHref: startHref };
}

const CHAPTER_READER_SLUGS = new Set(["genesis", "john", "luke"]);

function toActiveBook(
  book: BookCatalogEntry,
  lastSceneId?: string | null,
  completedSceneIds: readonly string[] = [],
  lastVerse?: number,
): ActiveBook {
  const first = book.scenes[0] ?? (book.slug === DEFAULT_ACTIVE_BOOK_SLUG ? FALLBACK_FIRST_SCENE : null);
  return {
    slug: book.slug,
    name: book.name,
    hubHref: `/book/${book.slug}`,
    startChapterHref: `/book/${book.slug}/1`,
    firstScene: first,
    slides: bookCarouselSlides(book.scenes),
    hasScenes: book.scenes.length > 0,
    hasChapterReader: CHAPTER_READER_SLUGS.has(book.slug),
    ...ctaForBook(book, lastSceneId, completedSceneIds, lastVerse),
  };
}

/**
 * The book currently in focus on the home page: an explicit focus (recent/OT pick)
 * first, then last-visited scene, then the book named by the saved reading link
 * (chapter pages such as /book/john/3 save an empty sceneId), then progress,
 * then the most recent book, then Genesis for a new visitor.
 */
export function resolveActiveBook(
  input: {
    lastSceneId?: string | null;
    lastHref?: string | null;
    lastVerse?: number;
    completedSceneIds?: readonly string[];
    focusedBookId?: string | null;
    recentBookIds?: readonly string[];
    catalog?: BookCatalogEntry[];
  } = {},
): ActiveBook {
  const catalog = knownBooks(input.catalog);
  const completedSceneIds = input.completedSceneIds ?? [];
  const lastVerse = input.lastVerse;
  const fallback =
    catalog.find((book) => book.slug === DEFAULT_ACTIVE_BOOK_SLUG) ??
    catalog[0] ?? {
      slug: DEFAULT_ACTIVE_BOOK_SLUG,
      name: DEFAULT_ACTIVE_BOOK_NAME,
      scenes: [FALLBACK_FIRST_SCENE],
    };

  const focused = input.focusedBookId
    ? catalog.find((book) => book.slug === input.focusedBookId)
    : undefined;
  if (focused) return toActiveBook(focused, input.lastSceneId, completedSceneIds, lastVerse);

  const fromLast = bookForSceneId(catalog, input.lastSceneId);
  if (fromLast) return toActiveBook(fromLast, input.lastSceneId, completedSceneIds, lastVerse);

  // A saved chapter link carries no scene id; the book is in the link itself.
  const hrefSlug = bookSlugFromHref(input.lastHref, catalog);
  const fromHref = hrefSlug ? catalog.find((book) => book.slug === hrefSlug) : undefined;
  if (fromHref) return toActiveBook(fromHref, input.lastSceneId, completedSceneIds, lastVerse);

  const fromProgress = bookFromProgress(catalog, completedSceneIds);
  if (fromProgress) return toActiveBook(fromProgress, input.lastSceneId, completedSceneIds, lastVerse);

  for (const id of input.recentBookIds ?? []) {
    const recent = catalog.find((book) => book.slug === id);
    if (recent) return toActiveBook(recent, input.lastSceneId, completedSceneIds, lastVerse);
  }

  return toActiveBook(fallback, input.lastSceneId, completedSceneIds, lastVerse);
}

/** Safe on the server: returns the Genesis fallback until storage can be read. */
export function readActiveBook(focusedBookId?: string | null): ActiveBook {
  if (typeof window === "undefined") return resolveActiveBook({ focusedBookId });
  const last = readLastScene();
  return resolveActiveBook({
    lastSceneId: last?.sceneId,
    lastHref: last?.href,
    lastVerse: last?.verse,
    completedSceneIds: readCollectionProgress().completedSceneIds,
    focusedBookId,
    recentBookIds: readRecentBooks().map((item) => item.id),
  });
}
