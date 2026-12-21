import { BOOKS } from "@/lib/bible/books";
import { OT_META_REGISTRY } from "@/lib/otMetaRegistry";

/** Bundled official BSB chapters: Genesis 1–50. */
export const BSB_GENESIS_CHAPTER_COUNTS = {
  1: 31, 2: 25, 3: 24, 4: 26, 5: 32, 6: 22, 7: 24, 8: 22, 9: 29, 10: 32,
  11: 32, 12: 20, 13: 18, 14: 24, 15: 21, 16: 16, 17: 27, 18: 33, 19: 38, 20: 18,
  21: 34, 22: 24, 23: 20, 24: 67, 25: 34, 26: 35, 27: 46, 28: 22, 29: 35, 30: 43,
  31: 55, 32: 32, 33: 20, 34: 31, 35: 29, 36: 43, 37: 36, 38: 30, 39: 23, 40: 23,
  41: 57, 42: 38, 43: 34, 44: 34, 45: 28, 46: 34, 47: 31, 48: 22, 49: 33, 50: 26,
} as const;

export const BSB_GENESIS_LAST_CHAPTER = 50;
export type BsbGenesisChapterNumber = keyof typeof BSB_GENESIS_CHAPTER_COUNTS;

export const BSB_JOHN_CHAPTER_COUNTS = {
  1: 51, 2: 25, 3: 36, 4: 54, 5: 47, 6: 71, 7: 53, 8: 59, 9: 41, 10: 42, 11: 57,
  12: 50, 13: 38, 14: 31, 15: 27, 16: 33, 17: 26, 18: 40, 19: 42, 20: 31, 21: 25,
} as const;
export const BSB_JOHN_LAST_CHAPTER = 21;

export const BSB_LUKE_CHAPTER_COUNTS = {
  1: 80, 2: 52, 3: 38, 4: 44, 5: 39, 6: 49, 7: 50, 8: 56, 9: 62, 10: 42, 11: 54, 12: 59,
  13: 35, 14: 35, 15: 32, 16: 31, 17: 37, 18: 43, 19: 48, 20: 47, 21: 38, 22: 71, 23: 56, 24: 53,
} as const;
export const BSB_LUKE_LAST_CHAPTER = 24;

/**
 * The canonical verse-count table names the Psalter "Psalm"; the Psalms book index (and the app slug
 * "psalms") calls it "Psalms". Match either so Psalms is never dropped from the bundled book list.
 */
function countsFromBookInfo(name: string): { lastChapter: number; counts: Record<number, number> } | undefined {
  const canonical = name === "Psalms" ? "Psalm" : name;
  const info = BOOKS.find((b) => b.name === canonical);
  if (!info) return undefined;
  return {
    lastChapter: info.chapterVerses.length,
    counts: Object.fromEntries(info.chapterVerses.map((n, i) => [i + 1, n])),
  };
}

/**
 * Books with bundled official BSB text, and chapter verse counts, with zero verse-text JSON imported.
 * Every enabled OT registry book bundles all of its BSB chapters.
 */
export const BUNDLED_BSB_BOOKS: Record<string, { slug: string; lastChapter: number; counts: Record<number, number> }> = {
  Genesis: { slug: "genesis", lastChapter: BSB_GENESIS_LAST_CHAPTER, counts: BSB_GENESIS_CHAPTER_COUNTS },
  John: { slug: "john", lastChapter: BSB_JOHN_LAST_CHAPTER, counts: BSB_JOHN_CHAPTER_COUNTS },
  Luke: { slug: "luke", lastChapter: BSB_LUKE_LAST_CHAPTER, counts: BSB_LUKE_CHAPTER_COUNTS },
  ...Object.fromEntries(
    OT_META_REGISTRY.flatMap((b) => {
      const name = (b.index as { name?: string }).name;
      if (!name) return [];
      const meta = countsFromBookInfo(name);
      return meta ? [[name, { slug: b.slug, ...meta }]] : [];
    }),
  ),
};

export function bundledBookBySlug(
  slug: string,
): { name: string; slug: string; lastChapter: number; counts: Record<number, number> } | undefined {
  const name = Object.keys(BUNDLED_BSB_BOOKS).find((key) => BUNDLED_BSB_BOOKS[key].slug === slug);
  return name ? { name, ...BUNDLED_BSB_BOOKS[name] } : undefined;
}
