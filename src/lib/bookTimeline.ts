import { getBookIndex, scenesInStoryOrder, type BookIndex, type BookSceneEntry, type TimelinePeriod } from "@/lib/books";
import { builtBookSlugs, switcherBookList } from "@/lib/bookSwitcher";

/**
 * Book-scoped timeline: one book's events in story order, under its era(s) from periods.json.
 * Generic on purpose: every book that has built scenes gets it from its index data alone
 * (timelineIds on the book, order and timelineId on each scene). No per-book code, and no dates.
 */

export interface BookTimelineScene {
  id: string;
  title: string;
  reference: string;
  thumbnail?: string;
  /** 1-based position in the book's story order (the number shown on the row). */
  position: number;
}

export interface BookTimelineEra {
  period: TimelinePeriod;
  scenes: BookTimelineScene[];
}

export interface BookTimelineNeighbor {
  slug: string;
  name: string;
  /** Only enabled books open; the rest say "Not open yet". */
  open: boolean;
}

export interface BookTimeline {
  slug: string;
  name: string;
  /** Media timeline title, or "{Book} in order" when the book has none. */
  heading: string;
  /** Media timeline blurb, or glance.when / the era caption when the book has none. */
  blurb: string;
  eras: BookTimelineEra[];
  sceneCount: number;
  before?: BookTimelineNeighbor;
  after?: BookTimelineNeighbor;
}

/** The "See the timeline" link is shown only when a book has at least one built scene. */
export function hasBookTimeline(scenes: readonly Pick<BookSceneEntry, "status">[]): boolean {
  return scenes.some((s) => s.status === "built");
}

export function bookTimelineHref(slug: string): string {
  return `/timeline?book=${encodeURIComponent(slug)}`;
}

export function bookTimelineWholeHref(slug: string): string {
  return `/timeline?book=${encodeURIComponent(slug)}&view=whole#you-are-here`;
}

export function bookMapHref(slug: string): string {
  return `/book/${slug}#hub-map`;
}

export function bookHeading(book: Pick<BookIndex, "name" | "media">): { heading: string; blurb?: string } {
  const item = book.media?.find((m) => m.kind === "timeline");
  const title = item?.title?.trim();
  return title ? { heading: title, blurb: item?.blurb?.trim() || undefined } : { heading: `${book.name} in order` };
}

function neighborFor(slug: string, offset: -1 | 1, open: Set<string>): BookTimelineNeighbor | undefined {
  const list = switcherBookList();
  const at = list.findIndex((b) => b.slug === slug);
  const other = at < 0 ? undefined : list[at + offset];
  return other ? { slug: other.slug, name: other.name, open: open.has(other.slug) } : undefined;
}

/** Null when the slug is unknown or the book has no built scenes yet (the link is hidden then too). */
export function bookTimeline(slug: string | undefined | null): BookTimeline | null {
  if (!slug) return null;
  const book = getBookIndex(slug);
  if (!book) return null;
  const built = scenesInStoryOrder(book).filter((s) => s.status === "built");
  if (built.length === 0) return null;

  const periods = [...book.periods].sort((a, b) => a.order - b.order);
  const position = new Map(built.map((s, i) => [s.id, i + 1]));
  const eras = periods
    .map((period) => ({
      period,
      scenes: built
        .filter((s) => s.timelineId === period.id)
        .map((s) => ({ id: s.id, title: s.title, reference: s.reference, thumbnail: s.thumbnail || undefined, position: position.get(s.id)! })),
    }))
    .filter((era) => era.scenes.length > 0);

  const { heading, blurb } = bookHeading(book);
  const open = new Set(builtBookSlugs());
  return {
    slug: book.slug,
    name: book.name,
    heading,
    blurb: blurb ?? book.glance?.when ?? eras[0]?.period.caption ?? "",
    eras,
    sceneCount: built.length,
    before: neighborFor(book.slug, -1, open),
    after: neighborFor(book.slug, 1, open),
  };
}
