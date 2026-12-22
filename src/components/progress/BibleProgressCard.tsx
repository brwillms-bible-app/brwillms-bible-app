"use client";

import "@/app/bible-progress.css";
import Link from "next/link";
import { TOTAL_BOOKS, chaptersLabel, hasAnyProgress, percentLabel } from "@/lib/bibleProgress";
import { BibleProgressMeter } from "./BibleProgressMeter";
import { useBibleProgress } from "./useBibleProgress";

/**
 * The small Home version: ONE Progress card (H1, council review Dec 21, 2026) with the Progress page's
 * chapter count, the album's card count, and audio minutes only once something was heard.
 * It appears once there is something to show, like the other progress on Home.
 */
export function BibleProgressCard({
  cards,
  audio,
  planDays,
  fallbackVisible = false,
}: {
  cards?: { earned: number; total: number } | null;
  audio?: { minutesLabel: string } | null;
  planDays?: { done: number; total: number } | null;
  /** Show the card (with album cards / audio) while chapter progress is still loading or is zero. */
  fallbackVisible?: boolean;
} = {}) {
  const progress = useBibleProgress();
  const chapters = progress && hasAnyProgress(progress) ? progress.overall : null;
  const hasCards = Boolean(cards && cards.earned > 0);
  if (!chapters && !hasCards && !audio && !planDays) return null;
  if (!progress && !fallbackVisible) return null;
  return (
    <section className="bp-card" aria-labelledby="bp-card-title" data-testid="bible-progress-card">
      <div className="bp-card-head">
        <h2 id="bp-card-title" className="bp-card-title">
          Progress
        </h2>
        {chapters ? (
          <p className="bp-card-figure" data-testid="bible-progress-card-figure">
            <strong>{chaptersLabel(chapters.read, chapters.total)}</strong> chapters · {percentLabel(chapters.read, chapters.total)}
          </p>
        ) : null}
      </div>
      {chapters ? <BibleProgressMeter tally={chapters} label="Whole Bible" size="lg" testId="bible-progress-card-meter" /> : null}
      {cards || audio || planDays ? (
        <ul className="bp-card-stats" data-testid="bible-progress-card-stats">
          {planDays ? (
            <li className="bp-card-stat" data-testid="bp-card-plan-days">
              <span className="bp-card-stat-label">Plan days</span>
              <span className="bp-card-stat-value">
                {planDays.done}
                <span className="bp-card-stat-of"> of {planDays.total}</span>
              </span>
            </li>
          ) : null}
          {cards ? (
            <li className="bp-card-stat" data-testid="bp-card-cards">
              <span className="bp-card-stat-label">Cards earned</span>
              <span className="bp-card-stat-value">
                {cards.earned}
                <span className="bp-card-stat-of"> of {cards.total}</span>
              </span>
            </li>
          ) : null}
          {audio ? (
            <li className="bp-card-stat" data-testid="bp-card-audio">
              <span className="bp-card-stat-label">Audio listened</span>
              <span className="bp-card-stat-value">{audio.minutesLabel}</span>
            </li>
          ) : null}
        </ul>
      ) : null}
      {chapters ? (
        <p className="bp-card-note">
          {chapters.openBooks} of {TOTAL_BOOKS} books are open to read today.
        </p>
      ) : null}
      <Link href="/progress" className="bp-link" data-testid="bible-progress-link">
        Progress
      </Link>
    </section>
  );
}
