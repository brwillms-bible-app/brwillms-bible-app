"use client";

import { useEffect, useState } from "react";
import {
  READING_PLAN_EVENT,
  localDateStamp,
  readReadingPlan,
  resolveTodayReading,
  type ReadingPlanState,
  type TodayReading,
} from "@/lib/readingPlans";

export function useReadingPlan() {
  const [state, setState] = useState<ReadingPlanState>(() => readReadingPlan());
  const [ready, setReady] = useState(false);
  const [today] = useState(() => localDateStamp());

  useEffect(() => {
    const sync = () => {
      setState(readReadingPlan());
      setReady(true);
    };
    sync();
    window.addEventListener(READING_PLAN_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(READING_PLAN_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const todayReading: TodayReading = resolveTodayReading(state, today);
  return { ready, state, today, todayReading };
}
