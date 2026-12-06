import type { Metadata } from "next";
import { BibleTimelineView } from "@/components/timeline/BibleTimelineView";
import { bookTimeline } from "@/lib/bookTimeline";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const book = bookTimeline(first((await searchParams).book));
  return { title: book ? `${book.heading}, ${book.name} timeline` : "Bible timeline" };
}

/**
 * One whole-Bible timeline, reached from Home and also shown in My Album.
 *   /timeline                          the whole Bible
 *   /timeline?book=<slug>              that book's events in story order (era from periods.json)
 *   /timeline?book=<slug>&view=whole   the whole Bible, that book expanded and marked "You are here"
 * An unknown book, or one with no built scenes yet, just shows the whole Bible.
 */
export default async function TimelinePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const book = bookTimeline(first(params.book));
  if (!book) return <BibleTimelineView />;
  if (first(params.view) === "whole") return <BibleTimelineView hereSlug={book.slug} hereLabel={book.heading} />;
  return <BibleTimelineView book={book} />;
}
