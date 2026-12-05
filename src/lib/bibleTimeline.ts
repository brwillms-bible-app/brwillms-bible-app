import { getBookIndex, listBookSlugs, scenesInStoryOrder, timelinePeriods, type TimelinePeriod } from "@/lib/books";
import { bookNumberForSlug } from "@/lib/bookSections";

export interface TimelineBookScenes {
  slug: string;
  name: string;
  scenes: { id: string; title: string; reference: string; thumbnail?: string }[];
}

export interface BibleTimelineEra {
  period: TimelinePeriod;
  books: TimelineBookScenes[];
}

/** One timeline for the whole Bible: every era in order, with each book's built scenes in that era. */
export function bibleTimeline(): BibleTimelineEra[] {
  const books = listBookSlugs()
    .map((slug) => getBookIndex(slug))
    .filter((b): b is NonNullable<typeof b> => Boolean(b))
    .sort((a, b) => (bookNumberForSlug(a.slug) ?? 999) - (bookNumberForSlug(b.slug) ?? 999));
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
