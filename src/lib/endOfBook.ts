/**
 * End-of-book card data (UX navigation audit finding 3).
 * Derived from the app's own registries, so every book gets the card automatically:
 *  - book order and the set of open books come from the Home / book switcher list (bookSwitcher.ts);
 *  - a book's last scene is its last built scene in story order (books.ts);
 *  - a book's quiz comes from the trivia registry (trivia.ts); books without one link the /quizzes hub.
 * Names and links only; never Scripture text.
 */
import { BOOKS, findBook } from "@/lib/bible/books";
import { builtBookSlugs, switcherBookList } from "@/lib/bookSwitcher";
import { builtScenesInStoryOrder, findBookScene, getBookIndex, getRawBookIndex, scenesInStoryOrder } from "@/lib/books";
import { hasTrivia, triviaHref } from "@/lib/trivia";

export interface EndOfBookLink {
  href: string;
  label: string;
}

export interface EndOfBookCardData {
  slug: string;
  bookName: string;
  title: string;
  /** Omitted when no later book is open in the app. */
  nextBook?: EndOfBookLink;
  quiz: EndOfBookLink & { ownQuiz: boolean };
  album: EndOfBookLink;
  home: EndOfBookLink;
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

/** Position of a book in the canonical 66, accepting switcher slugs and /read slugs (e.g. "psalm", "song-of-solomon"). */
function canonicalIndex(slug: string): number {
  const list = switcherBookList();
  const bySwitcher = list.findIndex((b) => b.slug === slug);
  if (bySwitcher >= 0) return bySwitcher;
  return BOOKS.findIndex((b) => slugify(b.name) === slug);
}

/** Books open in the app, in the Home / book switcher order. */
export function endOfBookOrder(): { slug: string; name: string }[] {
  const open = new Set(builtBookSlugs());
  return switcherBookList()
    .filter((b) => open.has(b.slug))
    .map((b) => ({ slug: b.slug, name: b.name }));
}

export function nextOpenBook(slug: string): EndOfBookLink | undefined {
  const at = canonicalIndex(slug);
  if (at < 0) return undefined;
  const open = new Set(builtBookSlugs());
  const next = switcherBookList().find((b) => b.number > at + 1 && open.has(b.slug));
  return next ? { href: `/book/${next.slug}`, label: `Next book: ${next.name}` } : undefined;
}

function bookNameFor(slug: string): string {
  return (
    getRawBookIndex(slug)?.name ??
    switcherBookList().find((b) => b.slug === slug)?.name ??
    findBook(slug.replace(/-/g, " "))?.name ??
    slug
  );
}

export function endOfBookCardData(slug: string, bookName: string = bookNameFor(slug)): EndOfBookCardData {
  const ownQuiz = hasTrivia(slug);
  return {
    slug,
    bookName,
    title: `You finished ${bookName}`,
    nextBook: nextOpenBook(slug),
    quiz: ownQuiz
      ? { href: triviaHref(slug), label: `${bookName} quiz`, ownQuiz }
      : { href: "/quizzes", label: "Quizzes", ownQuiz },
    album: { href: "/collection", label: "My Album" },
    home: { href: "/", label: "Home" },
  };
}

/** The card for a scene page, only when this scene is the last built scene of its book. */
export function endOfBookForScene(sceneId: string): EndOfBookCardData | undefined {
  const found = findBookScene(sceneId);
  if (!found) return undefined;
  // Only books open in the app (their scoped index exists).
  const book = getBookIndex(found.book.slug);
  if (!book) return undefined;
  const ordered = scenesInStoryOrder(book);
  const built = builtScenesInStoryOrder(book);
  const lastBuilt = built[built.length - 1];
  if (!lastBuilt) return undefined;
  const current = ordered.find((s) => s.id === sceneId);
  if (!current) return undefined;
  // The last built scene, or a later coming-soon scene that also has no Next.
  if (current.order < lastBuilt.order) return undefined;
  return endOfBookCardData(book.slug, book.name);
}

/** The card for a chapter reader (/book/<slug>/<n> or /read/<slug>/<n>), only on the book's last chapter. */
export function endOfBookForChapter(slug: string, chapter: number, lastChapter: number, bookName?: string): EndOfBookCardData | undefined {
  if (!Number.isInteger(chapter) || chapter !== lastChapter) return undefined;
  return endOfBookCardData(slug, bookName ?? bookNameFor(slug));
}
