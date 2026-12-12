"use client";

import Image from "next/image";
import Link from "next/link";
import type { ChapterArt } from "@/lib/chapterArt";

export interface ChapterCardData {
  n: number;
  verses: number;
  art?: ChapterArt;
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false">
      <path d="M3 8.5l3 3 7-7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Ultra-wide only: chapters as small cards. A chapter with a painted scene shows a small thumbnail of its first scene with the
 * chapter number as a badge; a chapter without one is a parchment card with a large serif number. Teal = finished, gold ring = where you left off.
 */
export function LandingChapterCards({
  slug,
  bookName,
  chapters,
  doneKeys,
  savedChapter,
}: {
  slug: string;
  bookName: string;
  chapters: ChapterCardData[];
  doneKeys: readonly string[];
  savedChapter?: number;
}) {
  const done = new Set(doneKeys);
  return (
    <ol className="landing-chapter-cards" data-testid="landing-chapter-cards">
      {chapters.map((c) => {
        const finished = done.has(`${slug}:${c.n}`);
        const here = savedChapter === c.n;
        return (
          <li key={c.n}>
            <Link
              href={`/book/${slug}/${c.n}`}
              className={`lcc${c.art ? " has-art" : " no-art"}${finished ? " is-done" : ""}${here ? " is-here" : ""}`}
              aria-label={`${bookName} ${c.n}, ${c.verses} verses${finished ? ", finished" : ""}${here ? ", where you left off" : ""}`}
              title={`${bookName} ${c.n} · ${c.verses} verses${c.art ? ` · ${c.art.title}` : ""}`}
              data-testid={`landing-chapter-${c.n}`}
            >
              {c.art ? <Image src={c.art.thumbnail} alt="" fill sizes="132px" quality={50} className="lcc-art" /> : null}
              <span className="lcc-badge">
                {c.n}
                {finished ? <Check /> : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** Ultra-wide Chapters header: a small progress ring and a Continue link. Saved place first, then the first unfinished chapter. */
export function ChaptersHeadExtra({
  slug,
  bookName,
  total,
  finished,
  nextChapter,
  started,
}: {
  slug: string;
  bookName: string;
  total: number;
  finished: number;
  nextChapter: number;
  started: boolean;
}) {
  const R = 16;
  const C = 2 * Math.PI * R;
  const pct = total > 0 ? finished / total : 0;
  return (
    <span className="landing-head-extra" data-testid="landing-chapters-head-extra">
      <span className="lhe-ring">
        <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false">
          <circle cx="20" cy="20" r={R} fill="none" stroke="var(--line)" strokeWidth="5" />
          <circle cx="20" cy="20" r={R} fill="none" stroke="var(--accent2)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${C * pct} ${C}`} transform="rotate(-90 20 20)" />
        </svg>
        <span className="lhe-ring-text">{finished} of {total} finished</span>
      </span>
      <Link href={`/book/${slug}/${nextChapter}`} className="lhe-continue" data-testid="landing-chapters-continue">
        {started ? "Continue" : "Start"}: {bookName} {nextChapter}
      </Link>
    </span>
  );
}
