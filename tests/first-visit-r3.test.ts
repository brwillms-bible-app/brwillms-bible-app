import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { albumCardCounts, preferCollectionBook } from "@/lib/cards";
import { dashboardStats, hasDashboardProgress } from "@/lib/dashboard";
import { shouldShowVotd } from "@/lib/verseOfTheDay";
import {
  EMPTY_READING_PLAN_STATE,
  START_WITH_JOHN_ID,
  completedWholeChapters,
  getReadingPlan,
  hasChosenReadingPath,
  readingProgressCounts,
  resolveReadingHref,
} from "@/lib/readingPlans";
import { continueTabHref, resumeHref, isResumeHref } from "@/lib/continueProgress";
import { areA2hsStepsHidden, hideA2hsSteps, A2HS_STEPS_DISMISS_KEY } from "@/lib/addToHomeScreen";
import { applyReviewTour, parseReviewTour } from "@/lib/reviewTour";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const css = src("src/app/globals.css");
const emptyListening = { scenesHeard: 0, minutes: 0, totalSeconds: 0 };

describe("1. Verse of the Day stays off the first-visit choice", () => {
  it("does not show a VOTD modal before a path is chosen", () => {
    expect(shouldShowVotd({ enabled: true, lastShown: null, today: "2026-12-01", hasChosenPath: false })).toBe(false);
    expect(shouldShowVotd({ enabled: true, lastShown: null, today: "2026-12-01", hasChosenPath: true })).toBe(true);
    expect(hasChosenReadingPath(EMPTY_READING_PLAN_STATE)).toBe(false);
    expect(hasChosenReadingPath({ ...EMPTY_READING_PLAN_STATE, path: "explore" })).toBe(true);
    expect(src("src/components/VerseOfTheDay.tsx")).toContain("hasChosenReadingPath");
  });
});

describe("2. Start with John Day 1 opens the painting, then the chapter", () => {
  it("resolves Day 1 to The Word Became Flesh and keeps the item a whole chapter", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID)!;
    const day1 = plan.days[0];
    expect(day1.passages[0]).toMatchObject({ book: "John", chapter: 1 });
    expect(day1.passages[0].sceneId).toBeUndefined();
    expect(resolveReadingHref(day1.passages[0])).toMatchObject({
      href: "/scene/the-word-became-flesh",
      kind: "scene",
      sceneId: "the-word-became-flesh",
    });
    const end = src("src/components/plans/PlanReadingEnd.tsx");
    expect(end).toContain("chapterDay && locationRef.current.sceneId");
    expect(end).toContain("plan-continue-chapter");
    expect(end).toContain("readTheRestLabel");
    expect(end).toContain("is-sticky");
    expect(css).toMatch(/\.plan-reading-end\.is-sticky/);
  });
});

describe("3. End of John 1 has one primary action and no Journey copy", () => {
  it("shows Done, then next, and drops Back to Journey from chapter pages", () => {
    const end = src("src/components/plans/PlanReadingEnd.tsx");
    expect(end).toContain("keepReadingLabel");
    expect(end).not.toMatch(/plan-keep-reading[\s\S]*plan-done-with/);
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    expect(chapter).toContain("<BackButton href={hub} label={book.name} />");
    expect(chapter).not.toContain("Back to Journey");
    expect(chapter).not.toContain("hub-crumb");
    expect(css).toContain('.chapter-page:has([data-testid="plan-reading-end"]) .story-step-next');
    const ui = [
      src("src/app/book/[slug]/[chapter]/page.tsx"),
      src("src/components/book/HubStickyNav.tsx"),
      src("src/components/plans/PlanReadingEnd.tsx"),
      src("src/components/MainNav.tsx"),
    ].join("\n");
    expect(ui).not.toContain("Back to Journey");
    expect(src("src/components/book/HubStickyNav.tsx")).toContain('aria-label="Book sections"');
  });
});

describe("4. Home progress counts plan days and chapters read", () => {
  it("includes chapters and plan days so Day 1 is visible", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID)!;
    const state = {
      ...EMPTY_READING_PLAN_STATE,
      path: "plan" as const,
      planId: START_WITH_JOHN_ID,
      startedOn: "2026-12-01",
      completedByPlan: { [START_WITH_JOHN_ID]: [1] },
      completedChaptersByPlan: { [START_WITH_JOHN_ID]: ["John 1"] },
    };
    expect(completedWholeChapters(state, plan)).toEqual(["John 1"]);
    const counts = readingProgressCounts(state);
    expect(counts).toMatchObject({ planActive: true, planDaysDone: 1, chaptersRead: 1 });
    expect(counts.planDaysTotal).toBe(plan.days.length);
    const stats = dashboardStats({ completedSceneIds: [], listening: emptyListening, plan: counts });
    expect(stats.chaptersRead).toBe(1);
    expect(stats.planDaysDone).toBe(1);
    expect(hasDashboardProgress(stats)).toBe(true);
    expect(src("src/components/dashboard/HomeDashboard.tsx")).toContain("Chapters read");
    expect(src("src/components/dashboard/HomeDashboard.tsx")).toContain("Plan days");
  });
});

describe("5. Album numbers agree, and shelves prefer the current book", () => {
  it("uses one album count for Home and My Album, and can lead with John", () => {
    const none = albumCardCounts([]);
    const stats = dashboardStats({ completedSceneIds: [], listening: emptyListening });
    expect(stats.cardsTotal).toBe(none.total);
    expect(none.total).toBeGreaterThan(91);
    expect(src("src/components/collection/CollectionClient.tsx")).toContain("albumCardCounts");
    expect(src("src/lib/dashboard.ts")).toContain("albumCardCounts");
    const groups = preferCollectionBook(
      [{ slug: "genesis" }, { slug: "john" }, { slug: "exodus" }],
      "john",
    );
    expect(groups.map((g) => g.slug)).toEqual(["john", "genesis", "exodus"]);
    expect(src("src/components/collection/CollectionClient.tsx")).toContain("preferCollectionBook");
  });
});

describe("6. The painting grid sits behind Browse all scenes", () => {
  it("wraps the home catalog in a collapsed browse control", () => {
    const focus = src("src/components/HomeStoryFocus.tsx");
    expect(focus).toContain("BrowseAllScenes");
    expect(src("src/components/BrowseAllScenes.tsx")).toContain("Browse all scenes");
    expect(src("src/components/BrowseAllScenes.tsx")).toContain("browse-scenes");
    expect(src("src/components/dashboard/HomeDashboard.tsx")).toContain('href="#browse-scenes"');
    expect(src("src/components/dashboard/HomeDashboard.tsx")).toContain("openBrowseScenesList");
    expect(src("src/components/BrowseAllScenes.tsx")).toContain("pba:open-browse-scenes");
    expect(src("src/components/BrowseAllScenes.tsx")).toContain("popstate");
    expect(src("src/components/dashboard/HomeDashboard.tsx")).toContain('data-testid="dash-link-scenes"');
    expect(src("src/components/BrowseAllScenes.tsx")).toContain("hidden={!open}");
  });
});

describe("7. Continue resumes the last scene, chapter, or plan day", () => {
  it("prefers the last reading and falls back to Genesis only for new readers", () => {
    expect(isResumeHref("/book/john/1")).toBe(true);
    expect(isResumeHref("/read/mark/1")).toBe(true);
    expect(resumeHref({ sceneId: "the-word-became-flesh", at: 1, href: "/scene/the-word-became-flesh" })).toBe(
      "/book/john/1#v1", // legacy scene record resumes in the chapter reader
    );
    expect(src("src/components/MainNav.tsx")).toContain("continueTabHref");
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
      dispatchEvent: () => true,
    });
    expect(continueTabHref()).toBe("/book/genesis");
    vi.unstubAllGlobals();
  });
});

describe("8. Explore Home has one Genesis CTA and hides empty progress", () => {
  it("renders ContinueCard alone when a first scene exists, and hides a zero dashboard", () => {
    const focus = src("src/components/HomeStoryFocus.tsx");
    expect(focus).toContain("book.firstScene ?");
    expect(focus).toMatch(/ContinueCard[\s\S]*home-start-the-story/);
    const empty = dashboardStats({ completedSceneIds: [], listening: emptyListening });
    expect(hasDashboardProgress(empty)).toBe(false);
    expect(src("src/components/dashboard/HomeDashboard.tsx")).toContain("showProgress");
  });
});

describe("9. The sticky next-scene chip does not clip the journal", () => {
  it("leaves room under the journal for the fixed scene nav", () => {
    expect(css).toMatch(/\.scene-page \{ padding-bottom: 200px; \}/);
    expect(css).toMatch(/\.scene-journal \{[^}]*scroll-margin-bottom: 200px/);
    expect(src("src/components/SceneJournalLine.tsx")).toContain('id="scene-journal"');
  });
});

describe("10. Not now hides and remembers the install instructions", () => {
  it("persists hidden steps in localStorage", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    });
    expect(areA2hsStepsHidden()).toBe(false);
    hideA2hsSteps();
    expect(store.get(A2HS_STEPS_DISMISS_KEY)).toBe("1");
    expect(areA2hsStepsHidden()).toBe(true);
    vi.unstubAllGlobals();
    const ui = src("src/components/pwa/AddToHomeScreen.tsx");
    expect(ui).toContain("hideA2hsSteps");
    expect(ui).toContain("stepsHidden");
    expect(ui).toContain("A2HS_DISMISS_LABEL");
    expect(ui).toContain("shouldShowA2hsSteps");
  });
});

describe("review tour deep links", () => {
  it("parses the review query used by preview share links", () => {
    expect(parseReviewTour("first-visit")).toBe("first-visit");
    expect(parseReviewTour("after-day1")).toBe("after-day1");
    expect(parseReviewTour("nope")).toBeNull();
    expect(fs.readFileSync(path.join(root, "src/lib/reviewTour.ts"), "utf8")).toContain("markVotdShown");
    expect(fs.readFileSync(path.join(root, "src/lib/continueProgress.ts"), "utf8")).toContain("[?&]review=");
    expect(src("src/app/layout.tsx")).toContain("ReviewTour");
    expect(typeof applyReviewTour).toBe("function");
  });
});
