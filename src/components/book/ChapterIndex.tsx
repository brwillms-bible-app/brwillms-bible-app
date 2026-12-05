"use client";

import Link from "next/link";

/** Chapter list for a bundled book. A Listen label appears only when that chapter has a recording. */
export function ChapterIndex({
  bookSlug,
  bookName,
  lastChapter,
  listenThrough = 0,
}: {
  bookSlug: string;
  bookName: string;
  lastChapter: number;
  listenThrough?: number;
}) {
  const chapters = Array.from({ length: lastChapter }, (_, i) => i + 1);
  return (
    <section className="hub-chapter-index" aria-label={`${bookName} chapters`} data-testid="chapter-index">
      <h2>Chapters</h2>
      <ol className="hub-chapter-list">
        {chapters.map((n) => {
          const hasAudio = n <= listenThrough;
          return (
            <li key={n}>
              <Link href={`/book/${bookSlug}/${n}`} className="hub-chapter-link" data-testid={`chapter-link-${n}`}>
                <span>
                  {bookName} {n}
                </span>
                {hasAudio ? <span className="hub-chapter-listen">Listen</span> : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
