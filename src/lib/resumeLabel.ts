import { findBookScene, getBookIndex } from "@/lib/books";
import { BOOKS } from "@/lib/bible/books";
import { chapterHrefForScene } from "@/lib/resumeChapter";

/**
 * The one resume button (audit finding 8, Dec 12, 2026). "Continue" means only this: a button that
 * resumes where the reader left off, labelled "Continue <Book> <n>". The Home card, the book hub
 * button and the ultra-wide chapters link are instances of it. With no saved position it never
 * says "Continue": Home shows "Start reading" and a book hub shows "Read <Book>".
 */
export const RESUME_START_LABEL = "Start reading";

/** "Continue Genesis 5" */
export function continueLabel(bookName: string, chapter: number): string {
  return `Continue ${bookName} ${chapter}`;
}

function nameForSlug(slug: string): string {
  const indexed = getBookIndex(slug)?.name;
  if (indexed) return indexed;
  const official = BOOKS.find((entry) => {
    const s = entry.name.toLowerCase().replace(/\s+/g, "-");
    return s === slug || entry.aliases?.includes(slug) || (entry.name === "Psalm" && (slug === "psalms" || slug === "psalm"));
  });
  if (official) return official.name === "Psalm" ? "Psalms" : official.name;
  const words = slug.replace(/[-_]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Book and chapter a resume href lands on, following an older /scene/<id> position to its chapter. */
export function resumePlace(href: string | null | undefined, sceneId?: string | null): { bookName: string; chapter: number } | null {
  let path = (href ?? "").split("#")[0].split("?")[0];
  const scene = path.match(/^\/scene\/([A-Za-z0-9-]+)$/);
  if (scene) path = (chapterHrefForScene(scene[1]) ?? "").split("#")[0];
  if (!path && sceneId) path = (chapterHrefForScene(sceneId) ?? "").split("#")[0];
  const m = path.match(/^\/(?:book|read)\/([A-Za-z0-9_-]+)\/(\d+)$/);
  if (m) return { bookName: nameForSlug(m[1]), chapter: Number(m[2]) };
  if (sceneId) {
    const found = findBookScene(sceneId);
    const span = found?.entry.reference?.match(/(\d+):\d+/);
    if (found && span) return { bookName: found.book.name, chapter: Number(span[1]) };
  }
  return null;
}

/** Label for a resume button that points at href: "Continue <Book> <n>", or "Continue reading" if the place is unknown. */
export function resumeContinueLabel(href: string | null | undefined, sceneId?: string | null): string {
  const place = resumePlace(href, sceneId);
  return place ? continueLabel(place.bookName, place.chapter) : "Continue reading";
}
