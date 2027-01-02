import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { homeReaderState } from "@/lib/homeReaderState";
import { homeTopState } from "@/lib/homeContinue";
import { showWhatsNext } from "@/lib/afterMeetJesus";
import { READING_PLANS, resolveTodayReading, type ReadingPlanState } from "@/lib/readingPlans";

const root = process.cwd();
const readSrc = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Home after manually picking a reading plan", () => {
  it("counts an active plan as started on wide Home even if Meet Jesus was never started", () => {
    expect(
      homeReaderState({
        planActive: true,
        meetJesusStarted: false,
        meetJesusAllDone: false,
      }),
    ).toBe("plan");
  });

  it("never falls back to 'new' when a reading plan is finished", () => {
    expect(
      homeReaderState({
        planActive: false,
        planFinished: true,
        meetJesusStarted: false,
        meetJesusAllDone: false,
      }),
    ).toBe("finished");
  });

  it("leads Home with 'plan' top state even when no scenes were previously read", () => {
    expect(homeTopState({ planActive: true, choiceKind: "start" })).toBe("plan");
  });

  it("suppresses the Meet Jesus 'What's next?' card while a plan is active", () => {
    expect(
      showWhatsNext({
        allDone: true,
        planActive: true,
        lastScene: null,
        collection: null,
        listening: null,
      }),
    ).toBe(false);
  });

  it("resolves Day 1 as 'today' immediately after choosing the Bible in a Year plan", () => {
    const plan = READING_PLANS.find((p) => p.id === "bible-in-a-year") ?? READING_PLANS[0];
    const state: ReadingPlanState = {
      version: 1,
      path: "plan",
      planId: plan.id,
      startedOn: "2027-01-02",
      completedByPlan: {},
      completedChaptersByPlan: {},
    };
    const today = resolveTodayReading(state, "2027-01-02");
    expect(today.kind).toBe("today");
    expect(today.plan?.id).toBe(plan.id);
    expect(today.dayNumber).toBe(1);
    expect(today.day?.passages.length).toBeGreaterThan(0);
  });

  it("hides the phone not-started Meet Jesus hero and painting strip whenever a plan is active", () => {
    const src = readSrc("src/components/HomeStoryFocus.tsx");
    expect(src).toContain("{inPlaylist || planActive ? null : <HomeFirstVisitHero />}");
    expect(src).toContain("{inPlaylist || planActive ? null : <HomePaintingStrip />}");
  });

  it("passes live planState to firstIncompletePassage on wide Home", () => {
    const src = readSrc("src/components/HomeWideStates.tsx");
    expect(src).toContain("firstIncompletePassage(planState, p, day)");
  });
});
