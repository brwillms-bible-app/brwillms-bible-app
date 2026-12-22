"use client";

import { useEffect, useState, type ReactNode } from "react";
import { dashboardStats, hasDashboardProgress } from "@/lib/dashboard";
import { readingProgressCounts } from "@/lib/readingPlans";
import { useReadingPlan } from "@/components/plans/useReadingPlan";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgressStore";
import { useListeningSummary } from "./useListeningSummary";
import { AddToHomeScreen } from "@/components/pwa/AddToHomeScreen";
import { BibleProgressCard } from "@/components/progress/BibleProgressCard";

/**
 * Home progress, lower on the page: ONE Progress card (H1, council review Dec 21, 2026) that uses the
 * Progress page's chapter count and the album's card count, plus the add-to-home-screen hint.
 * The older stats panel (reading-plan chapters, Genesis-only scenes) is gone so Home never shows two
 * Progress cards or misleading zeros.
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

      <BibleProgressCard
        cards={{ earned: stats.cardsEarned, total: stats.cardsTotal }}
        audio={listening.totalSeconds > 0 ? { minutesLabel: stats.listenedUnderAMinute ? "<1 min" : `${stats.minutesListened} min` } : null}
        planDays={stats.planActive && stats.planDaysTotal > 0 ? { done: stats.planDaysDone, total: stats.planDaysTotal } : null}
        fallbackVisible={showProgress}
      />

      <AddToHomeScreen placement="home" />
    </section>
  );
}
