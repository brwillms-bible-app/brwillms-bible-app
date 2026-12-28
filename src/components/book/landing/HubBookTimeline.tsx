import Link from "next/link";
import { getRawBookIndex, timelinePeriods } from "@/lib/books";
import { bookTimeline, bookTimelineWholeHref, type TimelineEvent } from "@/lib/bookTimeline";
import { BookTimelineEras } from "@/components/timeline/BookTimelineEras";

function Chip({ event, n }: { event: TimelineEvent; n: number }) {
  const body = (
    <>
      <span className="hub-timeline-num" aria-hidden="true">{n}</span>
      <span className="hub-timeline-txt">
        <span className="hub-timeline-label">{event.label}</span>
        {event.reference ? <span className="hub-timeline-ref">{event.reference}</span> : null}
      </span>
    </>
  );
  const title = event.reference ? `${event.title} · ${event.reference}` : event.title;
  return (
    <li className="hub-timeline-li">
      {event.sceneId ? (
        <Link href={`/scene/${event.sceneId}`} className="hub-timeline-chip" title={title} data-testid={`hub-timeline-chip-${event.id}`}>
          {body}
        </Link>
      ) : (
        <span className="hub-timeline-chip is-static" title={title} data-testid={`hub-timeline-chip-${event.id}`}>
          {body}
        </span>
      )}
    </li>
  );
}

/**
 * The book's own timeline, shown in place inside the book hub's "Timeline" group
 * (8-reviewer council plan, approved Dec 28, 2026; replaces the standalone /timeline?book=<slug> page).
 * One "where this book fits" line, the book's events / sections / Genesis era rows as compact chips that
 * wrap across the group's width, and one link to the whole-Bible Timeline with this book marked "You are here".
 * No repeated "Timeline" headings, no dates.
 */
export function HubBookTimeline({ slug }: { slug: string }) {
  const timeline = bookTimeline(slug);
  if (!timeline) return null;
  const periods = (getRawBookIndex(slug)?.timelineIds ?? [])
    .map((id) => timelinePeriods.find((p) => p.id === id))
    .filter((p): p is (typeof timelinePeriods)[number] => Boolean(p))
    .sort((a, b) => a.order - b.order);
  const where = periods.map((p) => (p.caption ? `${p.label} · ${p.caption.replace(/\.$/, "")}` : p.label)).join("; ");
  const sections = timeline.mode === "sections" ? timeline.sections ?? [] : [];
  let n = 0;

  return (
    <div
      className="hub-book-timeline"
      data-testid="hub-book-timeline"
      data-book={slug}
      data-mode={timeline.grouping === "eras" ? "eras" : timeline.mode}
    >
      <p className="hub-timeline-where" data-testid="hub-timeline-where">
        <span className="hub-timeline-where-kicker">Where this book fits in the Bible story</span>
        {where ? <span className="hub-timeline-where-text">{where}</span> : null}
      </p>

      {timeline.grouping === "eras" ? (
        <BookTimelineEras timeline={timeline} />
      ) : sections.length > 0 ? (
        <div className="hub-timeline-sections" data-testid="hub-timeline-sections">
          {sections.map((s, i) => (
            <section key={s.id} className="hub-timeline-section" aria-labelledby={`hub-timeline-h-${slug}-${s.id}`} data-testid={`hub-timeline-section-${s.id}`}>
              <h3 className="hub-timeline-section-head" id={`hub-timeline-h-${slug}-${s.id}`}>
                <span className="hub-timeline-section-num" aria-hidden="true">{i + 1}</span>
                <span>{s.label}</span>
                {s.reference ? <span className="hub-timeline-ref">{s.reference}</span> : null}
              </h3>
              <ol className="hub-timeline-chips is-compact">
                {s.events.map((e) => {
                  n += 1;
                  return <Chip key={e.id} event={e} n={n} />;
                })}
              </ol>
            </section>
          ))}
        </div>
      ) : (
        <ol className="hub-timeline-chips" data-testid="hub-timeline-events">
          {timeline.events.map((e, i) => (
            <Chip key={e.id} event={e} n={i + 1} />
          ))}
        </ol>
      )}

      <p className="landing-timeline-link hub-timeline-whole">
        <Link href={bookTimelineWholeHref(slug)} className="hub-link" data-testid="whole-bible-timeline-link">
          See where this book fits in the whole Bible story →
        </Link>
      </p>
    </div>
  );
}
