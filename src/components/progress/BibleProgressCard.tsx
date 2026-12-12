"use client";

import "@/app/bible-progress.css";
import Link from "next/link";
import { TOTAL_BOOKS, chaptersLabel, hasAnyProgress, percentLabel } from "@/lib/bibleProgress";
import { BibleProgressMeter } from "./BibleProgressMeter";
import { useBibleProgress } from "./useBibleProgress";

/**
 * The small Home version: one bar for the whole Bible and a link to the full page.
 * It appears once there is something to show, like the other progress on Home.
 */
export function BibleProgressCard() {
  const progress = useBibleProgress();
  if (!progress || !hasAnyProgress(progress)) return null;
  const { overall } = progress;
  return (
    <section className="bp-card" aria-labelledby="bp-card-title" data-testid="bible-progress-card">
      <div className="bp-card-head">
        <h2 id="bp-card-title" className="bp-card-title">
          Your Bible
        </h2>
        <p className="bp-card-figure" data-testid="bible-progress-card-figure">
          <strong>{chaptersLabel(overall.read, overall.total)}</strong> chapters · {percentLabel(overall.read, overall.total)}
        </p>
      </div>
      <BibleProgressMeter tally={overall} label="Whole Bible" size="lg" testId="bible-progress-card-meter" />
      <p className="bp-card-note">
        {overall.openBooks} of {TOTAL_BOOKS} books are open to read today.
      </p>
      <Link href="/progress" className="bp-link" data-testid="bible-progress-link">
        See every book
      </Link>
    </section>
  );
}
