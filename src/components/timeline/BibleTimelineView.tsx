import { ExpandMark } from "@/components/ExpandMark";
import { TimelineListFinder } from "@/components/timeline/TimelineListFinder";
import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { BackButton } from "@/components/BackButton";
import type { BackTarget } from "@/lib/returnOrigin";
import { bibleTimeline } from "@/lib/bibleTimeline";
import { albumMapsByBook } from "@/lib/albumMedia";
import { inHistoryForBook } from "@/lib/inHistory";
import { SectionHeader } from "@/components/SectionHeader";
import { TimelineHereScroll } from "@/components/timeline/TimelineHereScroll";
import { RecordViewedTimeline } from "@/components/book/RecordViewedTimeline";
import type { BookTimeline } from "@/lib/bookTimeline";
import { TimelineExpandState } from "@/components/timeline/TimelineExpandState";
import { TimelineWorkspaceShell, type TimelineEraMeta } from "@/components/timeline/TimelineWorkspaceShell";
import "@/app/timeline-finding15.css";

/**
 * The whole-Bible timeline (every era from periods.json). Two optional book hooks:
 *  - `book` is legacy: the standalone per-book timeline was retired (Dec 28, 2026) and /timeline?book=<slug>
 *    now redirects to the book hub's Timeline group, so this view never renders it;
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
  /** Back-button label when there is no ?from= origin: the book's name (Back goes to its hub Timeline group). */
  hereLabel?: string;
  /** Explicit return target resolved from ?from=&via= when reached from another page. */
  originBack?: BackTarget;
}) {
  void book; // legacy prop, never rendered (see above)
  const eras = bibleTimeline();
  const embedded = variant === "embedded";
  const allMaps = albumMapsByBook();
  const mapsBySlug = new Map(allMaps.map((b) => [b.slug, b.maps]));
  let anchored = false;

  const eraMetas: TimelineEraMeta[] = eras.map(({ period, books }, i) => {
    const featuredArt: TimelineEraMeta["featuredArt"] = [];
    for (const b of books) {
      for (const s of b.scenes) {
        if (s.thumbnail && featuredArt.length < 4) {
          featuredArt.push({
            id: s.id,
            title: s.title,
            reference: s.reference,
            bookName: b.name,
            thumbnail: s.thumbnail,
          });
        }
        if (featuredArt.length >= 4) break;
      }
      if (featuredArt.length >= 4) break;
    }

    const historyNotes: TimelineEraMeta["historyNotes"] = [];
    for (const b of books) {
      const entries = inHistoryForBook(b.slug);
      for (const entry of entries) {
        if (historyNotes.length < 3) {
          historyNotes.push({
            bookName: b.name,
            title: entry.title,
            summary: entry.summary,
            source: entry.source + (entry.date ? " (" + entry.date + ")" : ""),
          });
        }
      }
      if (historyNotes.length >= 3) break;
    }

    const eraMaps: TimelineEraMeta["maps"] = [];
    for (const b of books) {
      const bMaps = mapsBySlug.get(b.slug) ?? [];
      for (const m of bMaps) {
        if (eraMaps.length < 4) {
          eraMaps.push({ id: m.id, bookName: b.name, title: m.title });
        }
      }
      if (eraMaps.length >= 4) break;
    }

    return {
      id: period.id,
      order: i + 1,
      label: period.label,
      caption: period.caption,
      bookCount: books.length,
      sceneCount: books.reduce((sum, b) => sum + b.scenes.length, 0),
      hasHere: Boolean(hereSlug && books.some((b) => b.slug === hereSlug)),
      featuredArt,
      historyNotes,
      maps: eraMaps,
    };
  });

  const eraPanels = eras.map(({ period, books }, i) => (
    <li key={period.id} className={`bible-era${books.length ? "" : " is-empty"}`} data-testid={`era-${period.id}`}>
      <div className="bible-era-marker" aria-hidden="true">{i + 1}</div>
      <div className="bible-era-body">
        <div className="sr-only">{embedded ? <h3>{period.label}</h3> : <h2>{period.label}</h2>}</div>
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
                  <ExpandMark />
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
  ));

  // Production timeline list (phone & narrow screens < 1200px): every era in story order, as on live production.
  let prodAnchored = false;
  const prodEraPanels = eras.map(({ period, books }, i) => (
    <li key={period.id} id={`timeline-era-${period.id}`} className={`bible-era${books.length ? "" : " is-empty"}`} data-testid={`era-${period.id}`}>
      <div className="bible-era-marker" aria-hidden="true">{i + 1}</div>
      <div className="bible-era-body">
        {embedded ? <h3>{period.label}</h3> : <h2>{period.label}</h2>}
        {period.caption ? <p className="bible-era-caption">{period.caption}</p> : null}
        {books.length === 0 ? (
          <p className="fineprint">Scenes for this era are coming.</p>
        ) : (
          books.map((book) => {
            const isHere = book.slug === hereSlug;
            const hereAnchor = isHere && !prodAnchored;
            if (hereAnchor) prodAnchored = true;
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
                  <ExpandMark />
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
  ));

  return (
    <div
      className={embedded ? "timeline-embedded" : "card prose timeline-page ws-page-wrap"}
      data-testid={embedded ? "album-explore-timeline" : "timeline-page"}
    >
      {hereSlug ? <RecordViewedTimeline slug={hereSlug} /> : null}
      {hereSlug && !embedded ? <TimelineHereScroll /> : null}
      <TimelineExpandState />
      {/* Phone & narrow screens (< 1200px): the calm production Timeline (Barry, Dec 21, 2026). */}
      <div
        className={"phone-prod-only timeline-phone-prod" + (embedded ? " bible-timeline-page is-embedded" : " bible-timeline-page")}
        data-testid={embedded ? "album-explore-timeline-phone" : "bible-timeline"}
      >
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
              <BackButton href={`/book/${hereSlug}#timeline`} label={hereLabel ?? "Book timeline"} testId="timeline-whole-back" />
            ) : (
              <BackButton href="/" label="Home" />
            )}
            <SectionHeader title="Timeline">
              <p className="muted">
                From creation to the early church. Eras are in story order; dates are approximate and left out on purpose.
              </p>
            </SectionHeader>
          </>
        )}
        <div className="timeline-list-finder pt-list-finder" data-testid="timeline-list-finder">
          <TimelineListFinder />
          <nav className="timeline-era-jump-pills" aria-label="Jump to an era" data-testid="timeline-era-jump">
            {eras.map(({ period }, i) => (
              <a key={period.id} href={`#timeline-era-${period.id}`} className="timeline-era-jump-pill">
                <span className="timeline-era-jump-num">{i + 1}</span> {period.label}
              </a>
            ))}
          </nav>
        </div>
        <ol className="bible-timeline">{prodEraPanels}</ol>
        {!embedded ? (
          <div className="timeline-related-after" data-testid="timeline-related-after">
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
          </div>
        ) : null}
      </div>
      {/* Wide & ultra-wide (>= 1200px): the live era-rail Timeline workspace. */}
      <div className="wide-dash-only timeline-wide-dash">
      {embedded ? (
        <>
          <h2 className="album-explore-heading" id="album-timeline-heading">Timeline</h2>
          <p className="muted timeline-intro">
          From creation to the early church, in story order. Dates are approximate and left out on purpose.
        </p>
        </>
      ) : (
        <>
          {originBack ? (
            <BackButton href={originBack.href} label={originBack.label} floating={false} />
          ) : hereSlug ? (
            <BackButton href={`/book/${hereSlug}#timeline`} label={hereLabel ?? "Book timeline"} testId="timeline-whole-back" floating={false} />
          ) : (
            <BackButton href="/" label="Home" floating={false} />
          )}
          <SectionHeader title="Timeline">
            <p className="muted">From creation to the early church, in story order.</p>
          </SectionHeader>
        </>
      )}
      <TimelineWorkspaceShell eras={eraMetas} panels={eraPanels} embedded={embedded} />
      {!embedded ? (
        <nav className="ws-timeline-foot" aria-label="Related views">
          <span className="timeline-related-link" data-testid="timeline-album-row">
            <span className="timeline-related-lead">See this Timeline in My Album:</span>{" "}
            <Link href="/collection?tab=explore&view=timeline" className="hub-link" data-testid="timeline-album-link">
              My Album
            </Link>
          </span>
          <span className="timeline-related-link" data-testid="timeline-progress-row">
            <span className="timeline-related-lead">Track your reading:</span>{" "}
            <Link href="/progress" className="hub-link" data-testid="timeline-progress-link">
              Progress
            </Link>
          </span>
        </nav>
      ) : null}
      </div>
    </div>
  );
}
