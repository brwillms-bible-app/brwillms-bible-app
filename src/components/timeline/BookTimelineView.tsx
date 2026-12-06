import Link from "next/link";
import { BackButton } from "@/components/BackButton";
import { SectionHeader } from "@/components/SectionHeader";
import { bookMapHref, bookTimelineWholeHref, type BookTimeline, type BookTimelineNeighbor } from "@/lib/bookTimeline";
import { RecordViewedTimeline } from "@/components/book/RecordViewedTimeline";

function Neighbor({ side, other }: { side: "before" | "after"; other?: BookTimelineNeighbor }) {
  if (!other) return <span className="book-timeline-neighbor is-none" aria-hidden="true" />;
  const kicker = side === "before" ? "Before" : "After";
  const body = (
    <>
      <span className="kicker">{kicker}</span>
      <strong>{other.name}</strong>
      <span className="muted">{other.open ? "Open the book" : "Not open yet"}</span>
    </>
  );
  const cls = `book-timeline-neighbor is-${side}`;
  return other.open ? (
    <Link href={`/book/${other.slug}`} className={cls} data-testid={`book-timeline-${side}`}>
      {body}
    </Link>
  ) : (
    <span className={`${cls} is-soon`} data-testid={`book-timeline-${side}`}>
      {body}
    </span>
  );
}

/**
 * One book's events in story order, under its era title (periods.json). Reached from the Map section's
 * "See the timeline" link. Same list rows as the whole-Bible timeline; no dates anywhere.
 */
export function BookTimelineView({ timeline }: { timeline: BookTimeline }) {
  const { slug, name, heading, blurb, eras, before, after } = timeline;
  return (
    <div className="bible-timeline-page book-timeline-page" data-testid="book-timeline" data-book={slug}>
      <RecordViewedTimeline slug={slug} />
      <BackButton href={bookMapHref(slug)} label={name} testId="book-timeline-back" />
      <SectionHeader title={heading} testId="book-timeline-header">
        {blurb ? <p className="muted book-timeline-blurb">{blurb}</p> : null}
      </SectionHeader>
      {eras.length === 1 ? (
        <p className="book-timeline-era-pill" data-testid={`book-timeline-era-pill-${eras[0]!.period.id}`}>
          <span className="sr-only">Era: </span>
          {eras[0]!.period.label}
        </p>
      ) : null}
      <Link href={bookTimelineWholeHref(slug)} className="book-timeline-zoom" data-testid="book-timeline-zoom-out">
        See the whole story
      </Link>
      <nav className="book-timeline-neighbors" aria-label={`Books next to ${name}`}>
        <Neighbor side="before" other={before} />
        <span className="book-timeline-neighbor is-here" aria-current="page" data-testid="book-timeline-here">
          <span className="kicker">Here</span>
          <strong>{name}</strong>
        </span>
        <Neighbor side="after" other={after} />
      </nav>
      {eras.map(({ period, scenes }) => (
        <section key={period.id} className="book-timeline-era" data-testid={`book-timeline-era-${period.id}`}>
          {eras.length > 1 ? (
            <>
              <h2 className="book-timeline-era-title">{period.label}</h2>
              {period.caption ? <p className="muted book-timeline-era-caption">{period.caption}</p> : null}
            </>
          ) : null}
          <ol className="book-timeline-scenes" start={scenes[0]?.position}>
            {scenes.map((s) => (
              <li key={s.id}>
                <Link href={`/scene/${s.id}`} className="bible-era-scene" data-testid={`book-timeline-scene-${s.id}`}>
                  {s.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.thumbnail} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="bible-era-scene-ph" aria-hidden="true" />
                  )}
                  <span>
                    <strong>
                      {s.position}. {s.title}
                    </strong>
                    <span className="muted">{s.reference}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
