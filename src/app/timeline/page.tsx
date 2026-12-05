import Link from "next/link";
import type { Metadata } from "next";
import { BackButton } from "@/components/BackButton";
import { bibleTimeline } from "@/lib/bibleTimeline";
import { SectionHeader } from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Bible timeline" };

/** One whole-Bible timeline, reached from Home. Eras in order; each era lists its books' scenes. */
export default function TimelinePage() {
  const eras = bibleTimeline();
  return (
    <div className="bible-timeline-page" data-testid="bible-timeline">
      <BackButton href="/" label="Home" />
      <SectionHeader title="The whole Bible, in order">
        <p className="muted">From creation to the early church. Eras are in story order; dates are approximate and left out on purpose.</p>
      </SectionHeader>
      <ol className="bible-timeline">
        {eras.map(({ period, books }, i) => (
          <li key={period.id} className={`bible-era${books.length ? "" : " is-empty"}`} data-testid={`era-${period.id}`}>
            <div className="bible-era-marker" aria-hidden="true">{i + 1}</div>
            <div className="bible-era-body">
              <h2>{period.label}</h2>
              {period.caption ? <p className="bible-era-caption">{period.caption}</p> : null}
              {books.length === 0 ? (
                <p className="fineprint">Scenes for this era are coming.</p>
              ) : (
                books.map((book) => (
                  <details key={book.slug} className="bible-era-book" open={book.scenes.length <= 8} data-testid={`era-book-${period.id}-${book.slug}`}>
                    <summary className="bible-era-book-summary">
                      <span className="bible-era-book-label">
                        <strong>{book.name}</strong> <span className="muted">· {book.scenes.length} scene{book.scenes.length === 1 ? "" : "s"}</span>
                      </span>
                      <span className="bible-era-book-chevron" aria-hidden="true">›</span>
                    </summary>
                    <ul className="bible-era-scenes">
                      {book.scenes.map((s) => (
                        <li key={s.id}>
                          <Link href={`/scene/${s.id}`} className="bible-era-scene" data-testid={`timeline-scene-${s.id}`}>
                            {s.thumbnail ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={s.thumbnail} alt="" loading="lazy" decoding="async" />
                            ) : null}
                            <span>
                              <strong>{s.title}</strong>
                              <span className="muted">{s.reference}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/book/${book.slug}`} className="hub-link">Open {book.name}</Link>
                  </details>
                ))
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
