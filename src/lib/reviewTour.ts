import { clearLastScene, writeLastPosition } from "@/lib/continueProgress";
import { saveListenResume } from "@/lib/listenResume";
import { markVotdShown } from "@/lib/verseOfTheDay";
import { OPEN_SETTINGS_EVENT } from "@/lib/dashboard";
import {
  EMPTY_READING_PLAN_STATE,
  START_WITH_JOHN_ID,
  localDateStamp,
  markPlanDay,
  writeReadingPlan,
} from "@/lib/readingPlans";

export const REVIEW_TOUR_VALUES = ["first-visit", "john-day1", "after-day1", "explore", "settings", "resume-v6", "resume-v6-legacy"] as const;
export type ReviewTourId = (typeof REVIEW_TOUR_VALUES)[number];

export function parseReviewTour(raw: string | null | undefined): ReviewTourId | null {
  return (REVIEW_TOUR_VALUES as readonly string[]).includes(raw ?? "") ? (raw as ReviewTourId) : null;
}

function startJohnPlan(today: string) {
  writeReadingPlan({
    ...EMPTY_READING_PLAN_STATE,
    path: "plan",
    planId: START_WITH_JOHN_ID,
    startedOn: today,
  });
}

/** Seed local preview state so a share link can open a specific first-time-user situation. */
export function applyReviewTour(tour: ReviewTourId, today: string = localDateStamp()): void {
  if (typeof window === "undefined") return;
  markVotdShown(today);
  if (tour === "first-visit") {
    writeReadingPlan({ ...EMPTY_READING_PLAN_STATE });
    clearLastScene();
    return;
  }
  if (tour === "resume-v6" || tour === "resume-v6-legacy") {
    // Preview helper for chapter-first resume: pretend the reader stopped at Genesis 1:6.
    // "resume-v6" is a position saved from the chapter reader; "resume-v6-legacy" is an older
    // scene-page position (Sky, Sea, and Land), which must also resume in the chapter.
    writeReadingPlan({ ...EMPTY_READING_PLAN_STATE, path: "explore" });
    if (tour === "resume-v6") {
      writeLastPosition({ href: "/book/genesis/1#v6", verse: 6 });
      saveListenResume({ href: "/book/genesis/1", label: "Genesis 1", time: 26 });
    } else {
      writeLastPosition({ sceneId: "creation-sky-sea-land", href: "/scene/creation-sky-sea-land#v6", verse: 6 });
      saveListenResume({ href: "/scene/creation-sky-sea-land", label: "Sky, Sea, and Land", time: 26 });
    }
    return;
  }
  if (tour === "explore" || tour === "settings") {
    writeReadingPlan({ ...EMPTY_READING_PLAN_STATE, path: "explore" });
    if (tour === "explore") clearLastScene();
    if (tour === "settings") {
      window.setTimeout(() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT)), 50);
    }
    return;
  }
  if (tour === "john-day1") {
    startJohnPlan(today);
    writeLastPosition({ sceneId: "the-word-became-flesh", href: "/scene/the-word-became-flesh" });
    return;
  }
  if (tour === "after-day1") {
    startJohnPlan(today);
    markPlanDay(START_WITH_JOHN_ID, 1, true);
    writeLastPosition({ href: "/book/john/1" });
  }
}
