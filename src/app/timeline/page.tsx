import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BibleTimelineView } from "@/components/timeline/BibleTimelineView";
import { bookTimeline } from "@/lib/bookTimeline";
import { resolveReturnOrigin } from "@/lib/returnOrigin";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const book = bookTimeline(first((await searchParams).book));
  return { title: book ? book.heading : "Timeline" };
}

/**
 * One whole-Bible timeline, reached from Home and also shown in My Album.
 *   /timeline                          the whole Bible
 *   /timeline?book=<slug>              retired standalone per-book page: redirects to /book/<slug>#timeline
 *                                      (the book hub's Timeline group), keeping any ?from= / ?via= trail
 *   /timeline?book=<slug>&view=whole   the whole Bible, that book expanded and marked "You are here"
 * An unknown book just shows the whole Bible.
 */
export default async function TimelinePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const book = bookTimeline(first(params.book));
  const resolved = resolveReturnOrigin(params.from, params.via);
  const originBack = resolved && !resolved.href.startsWith("/timeline") ? resolved : undefined;
  if (!book) return <BibleTimelineView originBack={originBack} />;
  if (first(params.view) === "whole") return <BibleTimelineView hereSlug={book.slug} hereLabel={book.name} originBack={originBack} />;
  const keep = new URLSearchParams();
  for (const key of ["from", "via"] as const) {
    const v = first(params[key]);
    if (v) keep.set(key, v);
  }
  const qs = keep.toString();
  redirect(`/book/${book.slug}${qs ? `?${qs}` : ""}#timeline`);
}
