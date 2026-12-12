"use client";

import { useEffect, useState, type ReactNode } from "react";
import { dashboardStats, hasDashboardProgress, minutesLabel } from "@/lib/dashboard";
import { readingProgressCounts } from "@/lib/readingPlans";
import { useReadingPlan } from "@/components/plans/useReadingPlan";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgress";
import { useListeningSummary } from "./useListeningSummary";
import { AddToHomeScreen } from "@/components/pwa/AddToHomeScreen";
import { BibleProgressCard } from "@/components/progress/BibleProgressCard";

function StatTile({
  label,
  value,
  of,
  detail,
  testId,
}: {
  label: string;
  value: number | string;
  of?: number;
  detail?: string;
  testId: string;
}) {
  const numeric = typeof value === "number" && typeof of === "number" && of > 0;
  const pct = numeric ? Math.round(((value as number) / (of as number)) * 100) : 0;
  return (
    <li className="dash-stat" data-testid={testId}>
      <span className="dash-stat-label">{label}</span>
      <span className="dash-stat-value">
        {value}
        {typeof of === "number" ? <span className="dash-stat-of"> of {of}</span> : null}
      </span>
      {numeric ? (
        <span
          className="dash-meter"
          role="progressbar"
          aria-label={`${label}: ${value} of ${of}`}
          aria-valuemin={0}
          aria-valuemax={of}
          aria-valuenow={value as number}
        >
          <span className="dash-meter-fill" style={{ width: `${pct}%` }} />
        </span>
      ) : null}
      {detail ? <span className="dash-stat-detail">{detail}</span> : null}
    </li>
  );
}

/**
 * Home progress, lower on the page: what the reader has done so far (only once there is something
 * to show), and the add-to-home-screen hint. The next step is the Continue card above, the places
 * to go are the quiet link row, and text size, narration and Night mode live in Settings.
 */
export function HomeDashboard({
  children,
}: {
  children?: ReactNode;
}) {
  const listening = useListeningSummary();
  const [completedSceneIds, setCompletedSceneIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setCompletedSceneIds(readCollectionProgress().completedSceneIds);
    sync();
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const plan = useReadingPlan();
  const planCounts = plan.ready ? readingProgressCounts(plan.state) : undefined;
  const stats = dashboardStats({ completedSceneIds, listening, plan: planCounts });
  const showProgress = hasDashboardProgress(stats);

  return (
    <section className="dash" data-testid="home-dashboard" data-has-progress={showProgress ? "true" : "false"}>
      {children ? <div className="dash-next">{children}</div> : null}

      {showProgress ? (
        <div className="dash-panels">
          <section className="dash-panel dash-panel-progress" aria-labelledby="dash-progress-title" data-testid="dash-progress">
            <h2 id="dash-progress-title" className="dash-panel-title">
              Your progress
            </h2>
            <ul className="dash-stats" data-testid="dash-stats">
              {stats.planActive ? (
                <StatTile testId="dash-stat-plan-days" label="Plan days" value={stats.planDaysDone} of={stats.planDaysTotal} />
              ) : null}
              <StatTile testId="dash-stat-chapters" label="Chapters read" value={stats.chaptersRead} />
              <StatTile testId="dash-stat-scenes" label="Scenes finished" value={stats.scenesDone} of={stats.scenesTotal} />
              <StatTile
                testId="dash-stat-audio"
                label="Audio listened"
                value={minutesLabel(stats)}
                detail={
                  stats.scenesHeard === 0
                    ? "Tap Listen in a scene"
                    : `${stats.scenesHeard} of ${stats.scenesTotal} scenes heard`
                }
              />
              <StatTile testId="dash-stat-cards" label="Cards earned" value={stats.cardsEarned} of={stats.cardsTotal} />
            </ul>
          </section>
        </div>
      ) : null}

      <BibleProgressCard />

      <AddToHomeScreen placement="home" />
    </section>
  );
}
