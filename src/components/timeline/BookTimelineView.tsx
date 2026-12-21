import Link from "next/link";
import { BackButton } from "@/components/BackButton";
import type { BackTarget } from "@/lib/returnOrigin";
import { SectionHeader } from "@/components/SectionHeader";
import { BookTimelineEras } from "@/components/timeline/BookTimelineEras";
import { BookTimelineCard } from "@/components/timeline/BookTimelineCard";
import { bookMapHref, bookTimelineHref, bookTimelineWholeHref, type BookTimeline, type BookTimelineNeighbor } from "@/lib/bookTimeline";
import { RecordViewedTimeline } from "@/components/book/RecordViewedTimeline";

function Neighbor({ side, other }: { side: "before" | "after"; other: BookTimelineNeighbor }) {
  const kicker = side === "before" ? "Previous book" : "Next book";
  const body = (
    <>
      <span className="kicker">{kicker}</span>
      <strong>{other.name}</strong>
      {other.open ? null : <span className="book-timeline-soon">Not open yet</span>}
    </>
  );
  const cls = `book-timeline-neighbor is-${side}`;
  return other.open ? (
    <Link href={bookTimelineHref(other.slug)} className={cls} data-testid={`book-timeline-${side}`}>
      {body}
    </Link>
  ) : (
    <span className={`${cls} is-soon`} data-testid={`book-timeline-${side}`}>
      {body}
    </span>
  );
}

/**
 * One book's timeline: the generated heading, the compact event card, the zoom-out, and the books
 * on either side. Reached from the Map section's "See the timeline" link. No dates anywhere.
 */
export function BookTimelineView({ timeline, originBack }: { timeline: BookTimeline; originBack?: BackTarget }) {
  const { slug, name, heading, blurb, before, after } = timeline;
  return (
    <div className={`bible-timeline-page book-timeline-page${timeline.grouping === "eras" ? " is-eras" : ""}`} data-testid="book-timeline" data-book={slug}>
      <RecordViewedTimeline slug={slug} />
      {originBack ? <BackButton href={originBack.href} label={originBack.label} testId="book-timeline-back" /> : <BackButton href={bookMapHref(slug)} label={name} testId="book-timeline-back" />}
      <SectionHeader title={heading} testId="book-timeline-header">
        {blurb ? <p className="muted book-timeline-blurb">{blurb}</p> : null}
      </SectionHeader>
      {timeline.grouping === "eras" ? <BookTimelineEras timeline={timeline} /> : <BookTimelineCard timeline={timeline} />}
      <Link href={bookTimelineWholeHref(slug)} className="book-timeline-zoom" data-testid="book-timeline-zoom-out">
        See the whole story
      </Link>
      {before || after ? (
        <nav
          className={`book-timeline-neighbors${before && after ? "" : " is-single"}`}
          aria-label={`Books next to ${name}`}
        >
          {before ? <Neighbor side="before" other={before} /> : null}
          {after ? <Neighbor side="after" other={after} /> : null}
        </nav>
      ) : null}
    </div>
  );
}
