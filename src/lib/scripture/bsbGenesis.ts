import genesis13 from "@/data/bsb-genesis-1-3.json";
import genesis410 from "@/data/bsb-genesis-4-10.json";
import genesis1125 from "@/data/bsb-genesis-11-25.json";
import genesis2636 from "@/data/bsb-genesis-26-36.json";
import genesis3739 from "@/data/bsb-genesis-37-39.json";
import genesis4050 from "@/data/bsb-genesis-40-50.json";
import johnBsb from "@/data/bsb-john.json";
import lukeBsb from "@/data/bsb-luke.json";
import { parseReference } from "@/lib/bible/reference";
import { OT_BSB_REGISTRY as OT_REGISTRY } from "@/lib/otBsbRegistry";

export const BSB_GENESIS_SOURCE_URL = "https://bereanbible.com/bsb.txt";

export const BSB_GENESIS_CHAPTER_COUNTS = {
  1: 31,
  2: 25,
  3: 24,
  4: 26,
  5: 32,
  6: 22,
  7: 24,
  8: 22,
  9: 29,
  10: 32,
  11: 32,
  12: 20,
  13: 18,
  14: 24,
  15: 21,
  16: 16,
  17: 27,
  18: 33,
  19: 38,
  20: 18,
  21: 34,
  22: 24,
  23: 20,
  24: 67,
  25: 34,
  26: 35,
  27: 46,
  28: 22,
  29: 35,
  30: 43,
  31: 55,
  32: 32,
  33: 20,
  34: 31,
  35: 29,
  36: 43,
  37: 36,
  38: 30,
  39: 23,
  40: 23,
  41: 57,
  42: 38,
  43: 34,
  44: 34,
  45: 28,
  46: 34,
  47: 31,
  48: 22,
  49: 33,
  50: 26,
} as const;

/** Bundled official BSB chapters: Genesis 1–50. */
export const BSB_GENESIS_LAST_CHAPTER = 50;

export type BsbGenesisChapterNumber = keyof typeof BSB_GENESIS_CHAPTER_COUNTS;

export interface BsbVerse {
  verse: number;
  text: string;
}

interface BsbChapterFile {
  chapter: number;
  verses: BsbVerse[];
}

const chapters: BsbChapterFile[] = [
  ...(genesis13 as { chapters: BsbChapterFile[] }).chapters,
  ...(genesis410 as { chapters: BsbChapterFile[] }).chapters,
  ...(genesis1125 as { chapters: BsbChapterFile[] }).chapters,
  ...(genesis2636 as { chapters: BsbChapterFile[] }).chapters,
  ...(genesis3739 as { chapters: BsbChapterFile[] }).chapters,
  ...(genesis4050 as { chapters: BsbChapterFile[] }).chapters,
];

export function isBsbGenesisChapter(chapter: number): chapter is BsbGenesisChapterNumber {
  return Number.isInteger(chapter) && chapter >= 1 && chapter <= BSB_GENESIS_LAST_CHAPTER;
}

/** Bundled official BSB chapters for John 1–21 (John 5:4 is an empty verse in the BSB). */
export const BSB_JOHN_CHAPTER_COUNTS = {
  1: 51, 2: 25, 3: 36, 4: 54, 5: 47, 6: 71, 7: 53, 8: 59, 9: 41, 10: 42, 11: 57,
  12: 50, 13: 38, 14: 31, 15: 27, 16: 33, 17: 26, 18: 40, 19: 42, 20: 31, 21: 25,
} as const;
export const BSB_JOHN_LAST_CHAPTER = 21;

const johnChapters: BsbChapterFile[] = (johnBsb as { chapters: BsbChapterFile[] }).chapters;

/** Bundled official BSB chapters for Luke 1–24. */
export const BSB_LUKE_CHAPTER_COUNTS = {
  1: 80, 2: 52, 3: 38, 4: 44, 5: 39, 6: 49, 7: 50, 8: 56, 9: 62, 10: 42, 11: 54, 12: 59,
  13: 35, 14: 35, 15: 32, 16: 31, 17: 37, 18: 43, 19: 48, 20: 47, 21: 38, 22: 71, 23: 56, 24: 53,
} as const;
export const BSB_LUKE_LAST_CHAPTER = 24;

const lukeChapters: BsbChapterFile[] = (lukeBsb as { chapters: BsbChapterFile[] }).chapters;

export function isBsbLukeChapter(chapter: number): boolean {
  return Number.isInteger(chapter) && chapter >= 1 && chapter <= BSB_LUKE_LAST_CHAPTER;
}

export function bsbLukeChapter(chapter: number): BsbVerse[] | undefined {
  if (!isBsbLukeChapter(chapter)) return undefined;
  return lukeChapters.find((c) => c.chapter === chapter)?.verses;
}

export function isBsbJohnChapter(chapter: number): boolean {
  return Number.isInteger(chapter) && chapter >= 1 && chapter <= BSB_JOHN_LAST_CHAPTER;
}

export function bsbJohnChapter(chapter: number): BsbVerse[] | undefined {
  if (!isBsbJohnChapter(chapter)) return undefined;
  return johnChapters.find((c) => c.chapter === chapter)?.verses;
}

/** OT registry BSB packs (same shape as bsb-john.json). A pack counts as bundled once it has chapters. */
interface BsbPack {
  book: string;
  chapters: BsbChapterFile[];
  notes?: BsbTextNote[];
}
const otPacks: { slug: string; pack: BsbPack }[] = OT_REGISTRY.map((b) => ({ slug: b.slug, pack: b.bsb as BsbPack })).filter(
  (p) => p.pack.chapters.length > 0,
);
const otChapters: Record<string, BsbChapterFile[]> = Object.fromEntries(otPacks.map((p) => [p.pack.book, p.pack.chapters]));

/** Books with bundled official BSB text, and the last bundled chapter of each. */
export const BUNDLED_BSB_BOOKS: Record<string, { slug: string; lastChapter: number; counts: Record<number, number> }> = {
  Genesis: { slug: "genesis", lastChapter: BSB_GENESIS_LAST_CHAPTER, counts: BSB_GENESIS_CHAPTER_COUNTS },
  John: { slug: "john", lastChapter: BSB_JOHN_LAST_CHAPTER, counts: BSB_JOHN_CHAPTER_COUNTS },
  Luke: { slug: "luke", lastChapter: BSB_LUKE_LAST_CHAPTER, counts: BSB_LUKE_CHAPTER_COUNTS },
  ...Object.fromEntries(
    otPacks.map(({ slug, pack }) => [
      pack.book,
      {
        slug,
        lastChapter: Math.max(...pack.chapters.map((c) => c.chapter)),
        counts: Object.fromEntries(pack.chapters.map((c) => [c.chapter, c.verses.length])),
      },
    ]),
  ),
};

export function bundledBookBySlug(slug: string): { name: string; slug: string; lastChapter: number; counts: Record<number, number> } | undefined {
  const name = Object.keys(BUNDLED_BSB_BOOKS).find((key) => BUNDLED_BSB_BOOKS[key].slug === slug);
  return name ? { name, ...BUNDLED_BSB_BOOKS[name] } : undefined;
}

/** Official BSB verses for a bundled chapter of any bundled book. */
export function bsbBookChapter(book: string, chapter: number): BsbVerse[] | undefined {
  if (book === "Genesis") return bsbGenesisChapter(chapter);
  if (book === "John") return bsbJohnChapter(chapter);
  if (book === "Luke") return bsbLukeChapter(chapter);
  const key = otChapters[book] ? book : book === "Psalm" ? "Psalms" : book;
  return otChapters[key]?.find((c) => c.chapter === chapter)?.verses;
}

export function bsbBookRange(book: string, chapter: number, startVerse: number, endVerse: number): BsbVerse[] | undefined {
  const verses = bsbBookChapter(book, chapter);
  if (!verses) return undefined;
  if (startVerse < 1 || endVerse > verses.length || startVerse > endVerse) return undefined;
  return verses.filter((v) => v.verse >= startVerse && v.verse <= endVerse);
}

export function bsbGenesisChapter(chapter: number): BsbVerse[] | undefined {
  if (!isBsbGenesisChapter(chapter)) return undefined;
  const found = chapters.find((c) => c.chapter === chapter);
  return found?.verses;
}

export function bsbGenesisRange(chapter: number, startVerse: number, endVerse: number): BsbVerse[] | undefined {
  const verses = bsbGenesisChapter(chapter);
  if (!verses) return undefined;
  if (startVerse < 1 || endVerse > verses.length || startVerse > endVerse) return undefined;
  return verses.filter((v) => v.verse >= startVerse && v.verse <= endVerse);
}

/** Map a passage label such as "Genesis 1:1-5" or "Genesis 3" to its first chapter number. */
export function chapterNumberFromPassage(passage: string): number | undefined {
  const trimmed = passage.trim();
  const match = trimmed.match(/^(?:Genesis|John|Luke)\s+(\d+)/i);
  if (match) return Number(match[1]);
  // OT registry books, including numbered names such as "1 Samuel 3:1-21".
  const name = Object.keys(otChapters).find((b) => trimmed.toLowerCase().startsWith(`${b.toLowerCase()} `));
  if (!name) return undefined;
  const rest = trimmed.slice(name.length).match(/^\s+(\d+)/);
  return rest ? Number(rest[1]) : undefined;
}

/** Resolve a passage label such as "Genesis 1:1-5" or "Genesis 3" to official BSB verses. */
export function versesForPassageLabel(passage: string): BsbVerse[] | undefined {
  const parsed = parseReference(passage);
  if (!parsed.ok) return undefined;
  const book = BUNDLED_BSB_BOOKS[parsed.passage.book.name] ? parsed.passage.book.name : parsed.passage.book.name === "Psalm" ? "Psalms" : parsed.passage.book.name;
  if (!BUNDLED_BSB_BOOKS[book]) return undefined;
  const range = parsed.passage;
  const collected: BsbVerse[] = [];
  for (let chapter = range.startChapter; chapter <= range.endChapter; chapter += 1) {
    const first = chapter === range.startChapter ? range.startVerse : 1;
    const last = chapter === range.endChapter ? range.endVerse : (bsbBookChapter(book, chapter)?.length ?? 0);
    const slice = bsbBookRange(book, chapter, first, last);
    if (!slice) return undefined;
    collected.push(...slice);
  }
  return collected;
}


export interface BsbTextNote {
  start: [number, number];
  end: [number, number];
  text: string;
  source: string;
}

// Luke 17:36 and 23:17 are blank in the BSB (the verse numbers stay, the text is never filled in or changed).
const LUKE_BLANK_VERSE_SOURCE = "BSB text (bereanbible.com/bsb.txt leaves this verse blank)";
const TEXT_NOTES: Record<string, BsbTextNote[]> = {
  Luke: [
    { start: [17, 36], end: [17, 36], text: "The BSB prints no text for Luke 17:36, because some early manuscripts do not include it.", source: LUKE_BLANK_VERSE_SOURCE },
    { start: [23, 17], end: [23, 17], text: "The BSB prints no text for Luke 23:17, because some early manuscripts do not include it.", source: LUKE_BLANK_VERSE_SOURCE },
  ],
  John: ((johnBsb as unknown as { notes?: BsbTextNote[] }).notes ?? []),
  ...Object.fromEntries(otPacks.map(({ pack }) => [pack.book, pack.notes ?? []])),
};

/**
 * The translation's own footnotes (e.g. BSB on John 7:53–8:11) that overlap a chapter or a verse
 * range. Shown beside the text; verse text itself is never changed.
 */
export function bsbTextNotes(
  book: string,
  from: [number, number],
  to: [number, number] = from,
): BsbTextNote[] {
  const key = (p: [number, number]) => p[0] * 1000 + p[1];
  return (TEXT_NOTES[book] ?? []).filter((note) => key(note.start) <= key(to) && key(note.end) >= key(from));
}

/** Notes for a passage label such as "John 7:53-8:11" or "John 8:12-30". */
export function bsbTextNotesForPassage(passage: string): BsbTextNote[] {
  const m = passage.match(/^((?:\d\s)?\w+)\s+(\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/);
  if (!m) return [];
  const startCh = Number(m[2]);
  const startV = Number(m[3]);
  const endCh = m[4] ? Number(m[4]) : startCh;
  const endV = m[5] ? Number(m[5]) : startV;
  return bsbTextNotes(m[1], [startCh, startV], [endCh, endV]);
}
