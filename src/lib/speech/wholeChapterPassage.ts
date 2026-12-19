import type { ParsedPassage } from "@/lib/bible/reference";

/** True when a passage covers one whole chapter. Data-free (no audio.json), so client code can use it cheaply. */
export function isWholeChapterPassage(passage: ParsedPassage): boolean {
  if (passage.startChapter !== passage.endChapter) return false;
  if (passage.startVerse !== 1) return false;
  const last = passage.book.chapterVerses[passage.startChapter - 1];
  return !last || passage.endVerse === last;
}
