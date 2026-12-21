import { BOOKS, type BookInfo } from "@/lib/bible/books";
import type { ReadingDay, ReadingPassage } from "./types";

export const BIBLE_IN_A_YEAR_BLEND_ID = "bible-in-a-year-blend";

interface ChapterRef {
  book: string;
  chapter: number;
  verses: number;
}

function formatPassageLabel(book: string, chapter: number, startVerse?: number, endVerse?: number): string {
  const base = `${book} ${chapter}`;
  if (startVerse != null && endVerse != null) {
    return `${base}:${startVerse}–${endVerse}`;
  }
  return base;
}

function chaptersForBooks(books: readonly BookInfo[]): ChapterRef[] {
  const out: ChapterRef[] = [];
  for (const book of books) {
    for (let chapter = 1; chapter <= book.chapterVerses.length; chapter += 1) {
      out.push({ book: book.name, chapter, verses: book.chapterVerses[chapter - 1] });
    }
  }
  return out;
}

/**
 * Distribute `items` across `bucketCount` consecutive days evenly, preserving canonical order.
 * Every item appears in exactly one day.
 */
function distributeEvenly<T>(items: readonly T[], bucketCount: number): T[][] {
  const groups: T[][] = [];
  let cursor = 0;
  for (let i = 0; i < bucketCount; i += 1) {
    const remainingItems = items.length - cursor;
    const remainingBuckets = bucketCount - i;
    const size = Math.ceil(remainingItems / remainingBuckets);
    groups.push(items.slice(cursor, cursor + size));
    cursor += size;
  }
  return groups;
}

/**
 * Build 365 daily NT readings covering all 260 canonical NT chapters in order.
 * The 105 longest NT chapters (by verse count) are gently split into two halves
 * so every single day has a balanced NT reading and zero 70-verse spikes.
 */
function buildNtTrack(ntBooks: readonly BookInfo[]): ReadingPassage[] {
  const all = chaptersForBooks(ntBooks);
  const extraSplits = 365 - all.length; // 105

  // Pick the 105 longest chapters (tie-break deterministically by canonical order).
  const rankedIndices = all
    .map((item, idx) => ({ idx, verses: item.verses }))
    .sort((a, b) => b.verses - a.verses || a.idx - b.idx)
    .slice(0, extraSplits)
    .map((entry) => entry.idx);
  const splitSet = new Set<number>(rankedIndices);

  const out: ReadingPassage[] = [];
  for (let i = 0; i < all.length; i += 1) {
    const item = all[i];
    if (splitSet.has(i)) {
      const mid = Math.ceil(item.verses / 2);
      out.push({
        book: item.book,
        chapter: item.chapter,
        startVerse: 1,
        endVerse: mid,
        label: formatPassageLabel(item.book, item.chapter, 1, mid),
        track: "nt",
      });
      out.push({
        book: item.book,
        chapter: item.chapter,
        startVerse: mid + 1,
        endVerse: item.verses,
        label: formatPassageLabel(item.book, item.chapter, mid + 1, item.verses),
        track: "nt",
      });
    } else {
      out.push({
        book: item.book,
        chapter: item.chapter,
        label: formatPassageLabel(item.book, item.chapter),
        track: "nt",
      });
    }
  }
  return out;
}

/**
 * Build one full pass through Psalms 1–150 totaling `targetDays` daily readings
 * by splitting Psalm 119 into stanza portions and the longest other psalms in half.
 */
function buildPsalmPass(psalmBook: BookInfo, targetDays: number, passTag: string): ReadingPassage[] {
  const all = chaptersForBooks([psalmBook]);
  const ps119Parts = targetDays === 182 ? 11 : 12; // 11 or 12 readings for 176 verses
  const remainingExtras = targetDays - all.length - (ps119Parts - 1); // 22 halves

  const rankedOther = all
    .map((item, idx) => ({ idx, chapter: item.chapter, verses: item.verses }))
    .filter((entry) => entry.chapter !== 119)
    .sort((a, b) => b.verses - a.verses || a.idx - b.idx)
    .slice(0, remainingExtras)
    .map((entry) => entry.idx);
  const splitSet = new Set<number>(rankedOther);

  const out: ReadingPassage[] = [];
  for (let i = 0; i < all.length; i += 1) {
    const item = all[i];
    if (item.chapter === 119) {
      let start = 1;
      for (let part = 0; part < ps119Parts; part += 1) {
        const remainingVerses = item.verses - start + 1;
        const remainingParts = ps119Parts - part;
        const span = Math.ceil(remainingVerses / remainingParts);
        const end = Math.min(item.verses, start + span - 1);
        out.push({
          book: item.book,
          chapter: item.chapter,
          startVerse: start,
          endVerse: end,
          label: formatPassageLabel(item.book, item.chapter, start, end),
          track: "psalm",
          slotKey: `${passTag}-119-${part + 1}`,
        });
        start = end + 1;
      }
    } else if (splitSet.has(i)) {
      const mid = Math.ceil(item.verses / 2);
      out.push({
        book: item.book,
        chapter: item.chapter,
        startVerse: 1,
        endVerse: mid,
        label: formatPassageLabel(item.book, item.chapter, 1, mid),
        track: "psalm",
        slotKey: `${passTag}-${item.chapter}a`,
      });
      out.push({
        book: item.book,
        chapter: item.chapter,
        startVerse: mid + 1,
        endVerse: item.verses,
        label: formatPassageLabel(item.book, item.chapter, mid + 1, item.verses),
        track: "psalm",
        slotKey: `${passTag}-${item.chapter}b`,
      });
    } else {
      out.push({
        book: item.book,
        chapter: item.chapter,
        label: formatPassageLabel(item.book, item.chapter),
        track: "psalm",
        slotKey: `${passTag}-${item.chapter}`,
      });
    }
  }
  return out;
}

function summarizeOtGroup(group: readonly ChapterRef[]): string {
  const first = group[0];
  const last = group[group.length - 1];
  if (!first || !last) return "";
  if (group.length === 1) return `${first.book} ${first.chapter}`;
  if (first.book === last.book) return `${first.book} ${first.chapter}–${last.chapter}`;
  return `${first.book} ${first.chapter}–${last.book} ${last.chapter}`;
}

/**
 * 365-day Bible in a Year (Everyday Blend):
 * - Old Testament (37 books excluding Psalms & Proverbs = 748 chapters): 2–3 chapters/day in canonical order
 * - New Testament (27 books = 260 chapters): 1 balanced reading/day in canonical order
 * - Psalms (150 chapters): 1 Psalm reading/day (two calm passes across the year)
 * - Proverbs (31 chapters): 1 Proverb/day cycling gently through Proverbs 1–31
 * Covers all 66 books and all 1,189 canonical chapters across Days 1–365 with zero gaps.
 */
export function buildBibleInAYearBlendDays(): ReadingDay[] {
  const otBooks = BOOKS.filter((b) => b.number <= 39 && b.name !== "Psalm" && b.name !== "Proverbs");
  const ntBooks = BOOKS.filter((b) => b.number >= 40);
  const psalmBook = BOOKS.find((b) => b.name === "Psalm")!;

  const otGroups = distributeEvenly(chaptersForBooks(otBooks), 365);
  const ntTrack = buildNtTrack(ntBooks);
  const psalmTrack = [
    ...buildPsalmPass(psalmBook, 182, "p1"),
    ...buildPsalmPass(psalmBook, 183, "p2"),
  ];

  const days: ReadingDay[] = [];
  for (let i = 0; i < 365; i += 1) {
    const day = i + 1;
    const otChapters = otGroups[i];
    const otPassages: ReadingPassage[] = otChapters.map((item) => ({
      book: item.book,
      chapter: item.chapter,
      label: formatPassageLabel(item.book, item.chapter),
      track: "ot",
    }));
    const ntPassage = ntTrack[i];
    const psalmPassage = psalmTrack[i];
    const proverbChapter = ((day - 1) % 31) + 1;
    const proverbPassage: ReadingPassage = {
      book: "Proverbs",
      chapter: proverbChapter,
      label: `Proverbs ${proverbChapter}`,
      track: "proverb",
      slotKey: `d${day}`,
    };

    const otLabel = summarizeOtGroup(otChapters);
    days.push({
      day,
      title: `${otLabel} · ${ntPassage.label} · ${psalmPassage.label} · ${proverbPassage.label}`,
      summary: "Old Testament · New Testament · Psalm · Proverb",
      passages: [...otPassages, ntPassage, psalmPassage, proverbPassage],
    });
  }
  return days;
}
