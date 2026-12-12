"use client";

import Link from "next/link";

/**
 * Ultra-wide only: chapters as a wrapped grid of number buttons instead of a long list.
 * Teal = finished, gold ring = where you left off. The verse count rides in the label and tooltip.
 */
export function LandingChapterChips({
  slug,
  bookName,
  chapters,
  doneKeys,
  savedChapter,
}: {
  slug: string;
  bookName: string;
  chapters: { n: number; verses: number }[];
  doneKeys: readonly string[];
  savedChapter?: number;
}) {
  const done = new Set(doneKeys);
  return (
    <ol className="landing-chapter-chips" data-testid="landing-chapter-chips">
      {chapters.map((c) => {
        const finished = done.has(`${slug}:${c.n}`);
        const here = savedChapter === c.n;
        return (
          <li key={c.n}>
            <Link
              href={`/book/${slug}/${c.n}`}
              className={`landing-chip${finished ? " is-done" : ""}${here ? " is-here" : ""}`}
              aria-label={`${bookName} ${c.n}, ${c.verses} verses${finished ? ", finished" : ""}${here ? ", where you left off" : ""}`}
              title={`${bookName} ${c.n} · ${c.verses} verses`}
              data-testid={`landing-chapter-${c.n}`}
            >
              {c.n}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
