import { getBookIndex, listBookSlugs, scenesInStoryOrder, timelinePeriods, type TimelinePeriod } from "@/lib/books";
import { bookNumberForSlug } from "@/lib/bookSections";
import bookChronology from "@/data/timeline/book-chronology.json";

export interface TimelineBookScenes {
  slug: string;
  name: string;
  scenes: { id: string; title: string; reference: string; thumbnail?: string }[];
}

export interface BibleTimelineEra {
  period: TimelinePeriod;
  books: TimelineBookScenes[];
}

const chronologyRanks: Record<string, number> = bookChronology.ranks;

/**
 * Sort key for a book inside a whole-Bible timeline era: its approximate traditional
 * chronological rank (src/data/timeline/book-chronology.json). Unknown slugs fall back to
 * their canonical Bible number placed after every known book.
 */
export function chronologyRankForSlug(slug: string): number {
  const rank = chronologyRanks[slug];
  if (typeof rank === "number") return rank;
  return 100000 + (bookNumberForSlug(slug) ?? 999);
}

/** Chronological order; ties and unknown slugs fall back to canonical Bible order. */
export function compareBooksChronologically(a: string, b: string): number {
  const diff = chronologyRankForSlug(a) - chronologyRankForSlug(b);
  if (diff !== 0) return diff;
  return (bookNumberForSlug(a) ?? 999) - (bookNumberForSlug(b) ?? 999);
}

/** One timeline for the whole Bible: every era in story order, with each book's built scenes in that era, books in chronological order. */
export function bibleTimeline(): BibleTimelineEra[] {
  const books = listBookSlugs()
    .map((slug) => getBookIndex(slug))
    .filter((b): b is NonNullable<typeof b> => Boolean(b))
    .sort((a, b) => compareBooksChronologically(a.slug, b.slug));
  return [...timelinePeriods]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((period) => ({
      period,
      books: books
        .map((book) => ({
          slug: book.slug,
          name: book.name,
          scenes: scenesInStoryOrder(book)
            .filter((s) => s.status === "built" && s.timelineId === period.id)
            .map((s) => ({ id: s.id, title: s.title, reference: s.reference, thumbnail: s.thumbnail })),
        }))
        .filter((b) => b.scenes.length > 0),
    }));
}
