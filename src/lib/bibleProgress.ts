/**
 * Whole-Bible reading progress, kept on this device only.
 *
 * COUNTING RULE: progress is counted in CHAPTERS out of the 1,189 chapters in the 66 books.
 * A chapter is "read" when either
 *   1. the chapter reader recorded it as finished ("slug:chapter" in completedChapterKeys,
 *      pba.collection.v1, written by RecordChapterFinished), or
 *   2. the scenes the reader has completed together cover every verse of that chapter
 *      (a scene on "Genesis 1:1-2:3" plus one on "Genesis 2:4-25" make Genesis 1 and 2 read).
 * Chapters are the unit because that is what the app already records and what the book pages count
 * ("3 of 4 chapters finished"); verses would reward long chapters and scenes would not compare across books.
 * Books that are not open yet stay in the list and in the denominator (the bar is the whole Bible),
 * and a separate "open now" figure says how much of the Bible can be read today.
 *
 * Pure functions only (no storage, no server imports) so the client and the tests share them.
 */
import { BOOKS } from "@/lib/bible/books";
import { sectionForBookNumber } from "@/lib/bookSections";

export type Testament = "Old Testament" | "New Testament";

export interface ProgressBook {
  number: number;
  slug: string;
  name: string;
  chapters: number;
  testament: Testament;
  section: string;
  /** True when /book/<slug> opens today. */
  available: boolean;
}

/** One passage a scene covers, as 1-based chapter:verse positions inside a canonical book number. */
export interface SceneRange {
  book: number;
  sc: number;
  sv: number;
  ec: number;
  ev: number;
}

export interface ProgressStructure {
  books: ProgressBook[];
  /** Scene id -> the passages it covers (only scenes of books that are open). */
  sceneRanges: Record<string, SceneRange[]>;
}

export interface ProgressInput {
  completedChapterKeys: readonly string[];
  completedSceneIds: readonly string[];
}

export interface Tally {
  /** Chapters read. */
  read: number;
  /** Chapters in this group, open or not. */
  total: number;
  /** Chapters in books that can be read today. */
  open: number;
  /** Books in this group. */
  books: number;
  /** Books that can be read today. */
  openBooks: number;
}

export interface BookProgress extends Tally {
  book: ProgressBook;
}

export interface SectionProgress extends Tally {
  key: string;
  testament: Testament;
  section: string;
  /** Display title, e.g. "Law" or "History". */
  title: string;
  items: BookProgress[];
}

export interface TestamentProgress extends Tally {
  testament: Testament;
  sections: SectionProgress[];
}

export interface BibleProgress {
  overall: Tally;
  testaments: TestamentProgress[];
  /** Every book, canonical order. */
  books: BookProgress[];
}

export const TOTAL_BOOKS = BOOKS.length;
export const TOTAL_CHAPTERS = BOOKS.reduce((sum, b) => sum + b.chapterVerses.length, 0);

export function chapterKey(slug: string, chapter: number): string {
  return slug + ":" + chapter;
}

/** Chapters (1-based) of each book that a set of passages covers verse for verse. */
export function chaptersFullyCovered(ranges: readonly SceneRange[]): Map<number, Set<number>> {
  const seen = new Map<number, Map<number, Set<number>>>();
  for (const r of ranges) {
    const info = BOOKS.find((b) => b.number === r.book);
    if (!info) continue;
    if (r.sc < 1 || r.ec > info.chapterVerses.length || r.sc > r.ec) continue;
    for (let c = r.sc; c <= r.ec; c++) {
      const last = info.chapterVerses[c - 1];
      const from = c === r.sc ? Math.max(1, r.sv) : 1;
      const to = c === r.ec ? Math.min(last, r.ev) : last;
      if (to < from) continue;
      let chapters = seen.get(r.book);
      if (!chapters) seen.set(r.book, (chapters = new Map()));
      let verses = chapters.get(c);
      if (!verses) chapters.set(c, (verses = new Set()));
      for (let v = from; v <= to; v++) verses.add(v);
    }
  }
  const out = new Map<number, Set<number>>();
  for (const [book, chapters] of seen) {
    const info = BOOKS.find((b) => b.number === book)!;
    const whole = new Set<number>();
    for (const [c, verses] of chapters) if (verses.size >= info.chapterVerses[c - 1]) whole.add(c);
    if (whole.size) out.set(book, whole);
  }
  return out;
}

/** The set of chapters read in one book (1-based chapter numbers). */
export function readChaptersFor(
  book: ProgressBook,
  input: ProgressInput,
  fromScenes: Map<number, Set<number>>,
): Set<number> {
  const read = new Set<number>();
  const keys = new Set(input.completedChapterKeys);
  for (let n = 1; n <= book.chapters; n++) if (keys.has(chapterKey(book.slug, n))) read.add(n);
  for (const n of fromScenes.get(book.number) ?? []) if (n >= 1 && n <= book.chapters) read.add(n);
  return read;
}

function emptyTally(): Tally {
  return { read: 0, total: 0, open: 0, books: 0, openBooks: 0 };
}

function addTally(into: Tally, from: Tally): void {
  into.read += from.read;
  into.total += from.total;
  into.open += from.open;
  into.books += from.books;
  into.openBooks += from.openBooks;
}

export function computeBibleProgress(structure: ProgressStructure, input: ProgressInput): BibleProgress {
  const ranges: SceneRange[] = [];
  for (const id of new Set(input.completedSceneIds)) ranges.push(...(structure.sceneRanges[id] ?? []));
  const fromScenes = chaptersFullyCovered(ranges);

  const books: BookProgress[] = [...structure.books]
    .sort((a, b) => a.number - b.number)
    .map((book) => ({
      book,
      read: readChaptersFor(book, input, fromScenes).size,
      total: book.chapters,
      open: book.available ? book.chapters : 0,
      books: 1,
      openBooks: book.available ? 1 : 0,
    }));

  const overall = emptyTally();
  const testaments: TestamentProgress[] = [];
  for (const item of books) {
    addTally(overall, item);
    const { testament, section } = item.book;
    let t = testaments.find((x) => x.testament === testament);
    if (!t) testaments.push((t = { testament, sections: [], ...emptyTally() }));
    addTally(t, item);
    const key = testament === "Old Testament" ? "ot-" : "nt-";
    const sectionKey = key + section.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
    let s = t.sections.find((x) => x.key === sectionKey);
    if (!s) t.sections.push((s = { key: sectionKey, testament, section, title: section, items: [], ...emptyTally() }));
    addTally(s, item);
    s.items.push(item);
  }
  return { overall, testaments, books };
}

/** Whole-number percent that never claims 0% once something is read or 100% before it is finished. */
export function percentOf(read: number, total: number): number {
  if (total <= 0 || read <= 0) return 0;
  if (read >= total) return 100;
  return Math.min(99, Math.max(1, Math.floor((read / total) * 100)));
}

export function percentLabel(read: number, total: number): string {
  return percentOf(read, total) + "%";
}

export function chaptersLabel(read: number, total: number): string {
  return read.toLocaleString("en-US") + " of " + total.toLocaleString("en-US");
}

/** Plain-language state of one book row. */
export function bookStatus(item: BookProgress): "coming-soon" | "not-started" | "reading" | "finished" {
  if (!item.book.available && item.read === 0) return "coming-soon";
  if (item.read >= item.total) return "finished";
  return item.read > 0 ? "reading" : "not-started";
}

export function hasAnyProgress(progress: BibleProgress): boolean {
  return progress.overall.read > 0;
}

/** Sections in the order they appear in the Bible, built from the same table the book picker uses. */
export function sectionTitleFor(bookNumber: number): string {
  return sectionForBookNumber(bookNumber).section;
}
