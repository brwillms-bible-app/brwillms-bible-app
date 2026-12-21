import { getBookIndex, getRawBookIndex } from "@/lib/books";
import { bundledBookBySlug } from "@/lib/scripture/bundledBooksMeta";
import { BOOKS } from "@/lib/bible/books";
import { bookSlug } from "@/lib/readingPlans/catalog";

export const ILLUSTRATED_SCENES_COMING_NOTE =
  "Read along in the text today; illustrated scenes for this book are coming.";

function parseChapterFromReference(reference: string): number | undefined {
  const canonical = /^[A-Z0-9]+\.(\d+)\./.exec(reference);
  if (canonical) return Number(canonical[1]);
  const named = /\s+(\d+)/.exec(reference);
  if (named) return Number(named[1]);
  return undefined;
}

export function chapterHasBuiltScene(slug: string, chapter: number): boolean {
  const book = getRawBookIndex(slug) ?? getBookIndex(slug);
  if (!book) return false;
  return book.scenes.some((scene) => {
    if (scene.status !== "built") return false;
    const ref = scene.canonicalRef ?? scene.reference ?? "";
    return parseChapterFromReference(ref) === chapter;
  });
}

/** True when /book/<slug> (the book page) exists, i.e. the book has scenes and book data. */
export function hasBookPage(slug: string): boolean {
  return Boolean(getBookIndex(slug));
}

/** Prefer a bundled illustrated chapter page; otherwise the official BSB /read page. */
export function readableTextHref(slug: string, chapter: number): string | undefined {
  const bundled = bundledBookBySlug(slug);
  if (bundled && chapter >= 1 && chapter <= bundled.lastChapter) {
    return `/book/${slug}/${chapter}`;
  }
  const official = BOOKS.find((entry) => bookSlug(entry.name) === slug || entry.aliases.includes(slug));
  if (official && chapter >= 1 && chapter <= official.chapterVerses.length) {
    return `/read/${slug}/${chapter}`;
  }
  return undefined;
}

export function readableTextHrefForBook(bookName: string, chapter: number): string | undefined {
  const slug = bookSlug(bookName);
  return readableTextHref(slug === "psalm" ? "psalms" : slug, chapter);
}
