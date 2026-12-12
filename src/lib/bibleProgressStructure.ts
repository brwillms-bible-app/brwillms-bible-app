import { BOOKS } from "@/lib/bible/books";
import { parseReference } from "@/lib/bible/reference";
import { getBookIndex } from "@/lib/books";
import { sectionForBookNumber } from "@/lib/bookSections";
import { builtBookSlugs, switcherBookList } from "@/lib/bookSwitcher";
import type { ProgressBook, ProgressStructure, SceneRange } from "@/lib/bibleProgress";

/** A scene reference such as "Joshua 18:11-19:51" (or several joined by ";") as verse ranges. */
export function sceneRangesForReference(reference: string): SceneRange[] {
  const out: SceneRange[] = [];
  for (const part of reference.split(";")) {
    const parsed = parseReference(part.trim());
    if (!parsed.ok) continue;
    const p = parsed.passage;
    out.push({ book: p.book.number, sc: p.startChapter, sv: p.startVerse, ec: p.endChapter, ev: p.endVerse });
  }
  return out;
}

/**
 * Everything the progress bar needs that only the server knows: the 66 books (canonical order, with
 * which ones open today, from the same registry the book switcher uses) and which verses each scene covers.
 * Names, numbers and references only; never Scripture text.
 */
export function buildProgressStructure(): ProgressStructure {
  const open = new Set(builtBookSlugs());
  const books: ProgressBook[] = switcherBookList().map((b) => {
    const info = BOOKS.find((x) => x.number === b.number)!;
    const { testament, section } = sectionForBookNumber(b.number);
    return {
      number: b.number,
      slug: b.slug,
      name: b.name,
      chapters: info.chapterVerses.length,
      testament,
      section,
      available: open.has(b.slug),
    };
  });
  const sceneRanges: Record<string, SceneRange[]> = {};
  for (const book of books) {
    if (!book.available) continue;
    const index = getBookIndex(book.slug);
    for (const scene of index?.scenes ?? []) {
      if (scene.status !== "built" || !scene.reference) continue;
      const ranges = sceneRangesForReference(scene.reference);
      if (ranges.length) sceneRanges[scene.id] = ranges;
    }
  }
  return { books, sceneRanges };
}
