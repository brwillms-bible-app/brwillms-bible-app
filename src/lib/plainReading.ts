import { getBookIndex } from "@/lib/books";
import { bundledBookBySlug } from "@/lib/scripture/bundledBooksMeta";
import { BOOKS } from "@/lib/bible/books";
import { bookSlug } from "@/lib/readingPlans/catalog";
import { chapterStudyScenes } from "@/lib/inlineSceneHeadings";

export const ILLUSTRATED_SCENES_COMING_NOTE =
  "Read along in the text today; illustrated scenes for this book are coming.";

/**
 * True when any built, non-hidden scene covers this chapter (including multi-chapter scenes
 * that started in an earlier chapter and continue into this one).
 */
export function chapterHasBuiltScene(slug: string, chapter: number): boolean {
  return chapterStudyScenes(slug, chapter).length > 0;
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
