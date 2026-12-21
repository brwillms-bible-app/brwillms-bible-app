import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { BackButton } from "@/components/BackButton";
import type { BackTarget } from "@/lib/returnOrigin";
import { bibleTimeline } from "@/lib/bibleTimeline";
import { SectionHeader } from "@/components/SectionHeader";
import { BookTimelineView } from "@/components/timeline/BookTimelineView";
import { RecordViewedTimeline } from "@/components/book/RecordViewedTimeline";
import { bookTimelineHref, type BookTimeline } from "@/lib/bookTimeline";
import { TimelineExpandState } from "@/components/timeline/TimelineExpandState";
import "@/app/timeline-finding15.css";

/**
 * The whole-Bible timeline (every era from periods.json). Two optional book hooks:
 *  - `book` filters it down to one book's events in story order (the book-scoped timeline);
 *  - `hereSlug` keeps the full view but expands that book and marks it "You are here" (the zoom-out).
 */
export function BibleTimelineView({
  variant = "standalone",
  book,
  hereSlug,
  hereLabel,
  originBack,
}: {
  variant?: "standalone" | "embedded";
  book?: BookTimeline;
  hereSlug?: string;
  /** Back-button label for the zoom-out (the book timeline's heading). */
  hereLabel?: string;
  /** Origin back (?from=) from the back-navigation audit; overrides the default Home / book-timeline back. */
  originBack?: BackTarget;
}) {
  if (book) return <BookTimelineView timeline={book} originBack={originBack} />;
  const eras = bibleTimeline();
  const embedded = variant === "embedded";
  let anchored = false;
  return (
    <div
      className={`bible-timeline-page${embedded ? " is-embedded" : ""}`}
      data-testid="bible-timeline"
    >
      {hereSlug ? <RecordViewedTimeline slug={hereSlug} /> : null}
      <TimelineExpandState />
      {embedded ? (
        <>
          <h2 className="album-explore-heading" id="album-timeline-heading">
            Timeline
          </h2>
          <p className="muted">
            From creation to the early church. Eras are in story order; dates are approximate and left out on purpose.
          </p>
        </>
      ) : (
        <>
          {originBack ? (
            <BackButton href={originBack.href} label={originBack.label} />
          ) : hereSlug ? (
            <BackButton href={bookTimelineHref(hereSlug)} label={hereLabel ?? "Book timeline"} testId="timeline-whole-back" />
          ) : (
            <BackButton href="/" label="Home" />
          )}
          <SectionHeader title="Timeline">
            <p className="muted">
              From creation to the early church. Eras are in story order; dates are approximate and left out on purpose.
            </p>
            <p className="timeline-related-link" data-testid="timeline-album-row">
              <span className="timeline-related-lead">See this Timeline in My Album:</span>{" "}
              <Link href="/collection?tab=explore&view=timeline" className="hub-link" data-testid="timeline-album-link">
                My Album
              </Link>
            </p>
            <p className="timeline-related-link" data-testid="timeline-progress-row">
              <span className="timeline-related-lead">Track your reading:</span>{" "}
              <Link href="/progress" className="hub-link" data-testid="timeline-progress-link">
                Progress
              </Link>
            </p>
          </SectionHeader>
        </>
      )}
      <ol className="bible-timeline">
        {eras.map(({ period, books }, i) => (
          <li key={period.id} className={`bible-era${books.length ? "" : " is-empty"}`} data-testid={`era-${period.id}`}>
            <div className="bible-era-marker" aria-hidden="true">{i + 1}</div>
            <div className="bible-era-body">
              {embedded ? <h3>{period.label}</h3> : <h2>{period.label}</h2>}
              {period.caption ? <p className="bible-era-caption">{period.caption}</p> : null}
              {books.length === 0 ? (
                <p className="fineprint">Scenes for this era are coming.</p>
              ) : (
                books.map((book) => {
                  const isHere = book.slug === hereSlug;
                  const hereAnchor = isHere && !anchored;
                  if (hereAnchor) anchored = true;
                  // Books start collapsed; only the zoom-out opens the reader's own book.
                  const openProps = isHere ? { open: true } : {};
                  return (
                  <details key={book.slug} className="bible-era-book" id={hereAnchor ? "you-are-here" : undefined} data-here={isHere ? "true" : undefined} {...openProps} data-testid={`era-book-${period.id}-${book.slug}`}>
                    <summary className="bible-era-book-summary" aria-expanded={isHere ? "true" : "false"}>
                      <span className="bible-era-book-label">
                        <strong>{book.name}</strong> <span className="muted">· {book.scenes.length} scene{book.scenes.length === 1 ? "" : "s"}</span>
                        {isHere ? (
                          <span className="bible-era-here-row">
                            <span className="bible-era-here" data-testid="timeline-you-are-here">You are here</span>
                          </span>
                        ) : null}
                      </span>
                      <span className="bible-era-book-chevron bible-era-book-expand" aria-hidden="true">
                        <span className="bible-era-book-expand-closed">+</span>
                        <span className="bible-era-book-expand-open">−</span>
                      </span>
                    </summary>
                    <ul className="bible-era-scenes">
                      {book.scenes.map((s) => (
                        <li key={s.id}>
                          <Link href={`/scene/${s.id}`} className="bible-era-scene" data-testid={`timeline-scene-${s.id}`}>
                            {s.thumbnail ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={s.thumbnail} srcSet={artSrcSet(s.thumbnail)} sizes="160px" alt="" loading="lazy" decoding="async" />
                            ) : null}
                            <span>
                              <strong>{s.title}</strong>
                              <span className="muted">{s.reference}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/book/${book.slug}`} className="hub-link">
                      Open {book.name}
                    </Link>
                  </details>
                  );
                })
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
