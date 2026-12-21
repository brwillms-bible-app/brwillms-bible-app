import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { BOOKS } from "@/lib/bible/books";
import {
  READING_PLANS,
  START_WITH_JOHN_DESCRIPTION,
  START_WITH_JOHN_ID,
  START_WITH_JOHN_MAIN_BOOKS,
  START_WITH_JOHN_PATH,
  bookProgressLabel,
  bookSlug,
  calendarDayNumber,
  daysBetween,
  doneWithLabel,
  findDayForLocation,
  getReadingPlan,
  keepReadingLabel,
  localDateStamp,
  parseReadingPlanState,
  passageKey,
  planChapterTotal,
  projectPlanFinish,
  projectionForPlan,
  isDayComplete,
  readButtonLabel,
  resolveReadingHref,
  resolveChapterPageHref,
  resolveBlendedPassageLink,
  resolveTodayReading,
  slicePlanDays,
  planMonthStart,
  planMonthRanges,
  firstChroniclesDay,
  CHRONICLES_PATH_NOTE,
  PLAN_DAY_PAGE_SIZE,
  type ReadingPlanState,
} from "@/lib/readingPlans";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function allChapters(bookNames: readonly string[]) {
  const out: string[] = [];
  for (const name of bookNames) {
    const book = BOOKS.find((entry) => entry.name === name);
    if (!book) throw new Error(`missing ${name}`);
    for (let chapter = 1; chapter <= book.chapterVerses.length; chapter += 1) {
      out.push(`${name} ${chapter}`);
    }
  }
  return out;
}

describe("reading plans catalog", () => {
  it("offers Bible in a Year, Start with John, and four shorter plans", () => {
    expect(READING_PLANS.map((plan) => plan.id)).toEqual([
      "start-with-john",
      "life-of-jesus",
      "story-of-genesis",
      "gospels-in-30-days",
      "psalms-of-comfort",
      "bible-in-a-year",
      "bible-in-a-year-blend",
    ]);
    expect(getReadingPlan("bible-in-a-year")?.days).toHaveLength(365);
    expect(getReadingPlan("gospels-in-30-days")?.days).toHaveLength(30);
    expect(getReadingPlan("story-of-genesis")?.days).toHaveLength(14);
    expect(getReadingPlan("psalms-of-comfort")?.days).toHaveLength(14);
    expect(getReadingPlan("life-of-jesus")?.days).toHaveLength(7);
  });

  it("gives Start with John the approved short description and does not mark it recommended", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID);
    expect(plan?.description).toBe("Getting to know who Jesus is. A whole-Bible, chapter-a-day walk.");
    expect(plan?.description).toBe(START_WITH_JOHN_DESCRIPTION);
    expect(plan?.title).toBe("Start with John");
    const ui = [
      src("src/components/plans/PlanList.tsx"),
      src("src/components/plans/PlanDetail.tsx"),
      src("src/components/plans/FirstVisitChoice.tsx"),
      src("src/lib/readingPlans/catalog.ts"),
    ].join("\n");
    expect(ui).not.toMatch(/Recommended/);
  });

  it("lists the Start with John path in the approved book order, with Psalms and Proverbs woven in", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID)!;
    expect(plan.path?.map((step) => step.name)).toEqual(START_WITH_JOHN_PATH.map((step) => step.name));
    expect(plan.path?.[0]?.name).toBe("John");
    expect(plan.path?.[1]?.name).toBe("Mark");
    expect(plan.path?.[2]?.name).toBe("Luke");
    expect(plan.path?.[3]?.name).toBe("Acts");
    expect(plan.path?.[4]?.name).toBe("Genesis");
    expect(plan.path?.[5]?.name).toBe("Romans");
    expect(plan.path?.[6]).toMatchObject({ name: "Psalms and Proverbs", woven: true });
    expect(plan.path?.[7]?.name).toBe("Matthew");
    expect(START_WITH_JOHN_MAIN_BOOKS[0]).toBe("John");
    expect(START_WITH_JOHN_MAIN_BOOKS.slice(0, 8)).toEqual([
      "John",
      "Mark",
      "Luke",
      "Acts",
      "Genesis",
      "Romans",
      "Matthew",
      "Exodus",
    ]);
    expect(START_WITH_JOHN_MAIN_BOOKS).not.toContain("Psalm");
    expect(START_WITH_JOHN_MAIN_BOOKS).not.toContain("Proverbs");
    expect(START_WITH_JOHN_MAIN_BOOKS.at(-1)).toBe("Revelation");
  });

  it("paces Start with John at one main chapter a day and opens the John 1 painting first", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID)!;
    const mainKeys = plan.days.map((day) => {
      expect(day.passages).toHaveLength(1);
      return `${day.passages[0].book} ${day.passages[0].chapter}`;
    });
    expect(mainKeys).toEqual(allChapters(START_WITH_JOHN_MAIN_BOOKS));
    expect(plan.days[0]).toMatchObject({
      day: 1,
      title: "John 1",
      passages: [{ book: "John", chapter: 1 }],
    });
    expect(plan.days[0].passages[0].sceneId).toBeUndefined();
    expect(resolveReadingHref(plan.days[0].passages[0])).toMatchObject({
      href: "/scene/the-word-became-flesh",
      kind: "scene",
      sceneId: "the-word-became-flesh",
    });
    expect(plan.lengthLabel).toMatch(/1,008 days/);
    expect(plan.lengthLabel).toMatch(/3 years/);
    const lastJohn = plan.days[20];
    expect(lastJohn.completesBook).toBe("John");
    expect(lastJohn.nextBook).toBe("Mark");
    expect(plan.days[21].title).toBe("Mark 1");
  });

  it("weaves Psalms and Proverbs as optional sides, and splits Psalm 119 across several days", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID)!;
    const sides = plan.days.map((day) => day.side).filter((side): side is NonNullable<typeof side> => Boolean(side));
    const psalmChapters = sides.filter((side) => side.book === "Psalm" && side.chapter !== 119).map((side) => side.chapter);
    const psalm119 = sides.filter((side) => side.book === "Psalm" && side.chapter === 119);
    const proverbs = sides.filter((side) => side.book === "Proverbs").map((side) => side.chapter);
    expect(psalmChapters).toEqual([...Array.from({ length: 118 }, (_, i) => i + 1), ...Array.from({ length: 31 }, (_, i) => i + 120)]);
    expect(psalm119).toHaveLength(22);
    expect(psalm119[0]).toMatchObject({ startVerse: 1, endVerse: 8 });
    expect(psalm119.at(-1)).toMatchObject({ startVerse: 169, endVerse: 176 });
    expect(proverbs).toEqual(Array.from({ length: 31 }, (_, i) => i + 1));
    expect(sides.some((side) => side.book === "Psalm" && side.chapter === 119 && side.startVerse == null)).toBe(false);
    const romans3 = plan.days.find((day) => day.passages[0]?.book === "Romans" && day.passages[0]?.chapter === 3);
    expect(romans3?.side?.chapter === 119).toBeFalsy();
    expect(plan.days[0].side?.label).toMatch(/^Psalm /);
    expect(plan.days.every((day) => day.passages[0].book !== "Psalm" && day.passages[0].book !== "Proverbs")).toBe(true);
    expect(src("src/lib/readingPlans/catalog.ts")).not.toMatch(/short, optional side reading/);
  });

  it("covers the whole Bible once in the 365-day plan", () => {
    const plan = getReadingPlan("bible-in-a-year")!;
    const keys = plan.days.flatMap((day) => day.passages.map((passage) => `${passage.book} ${passage.chapter}`));
    expect(keys).toEqual(allChapters(BOOKS.map((book) => book.name)));
    expect(keys).toHaveLength(BOOKS.reduce((sum, book) => sum + book.chapterVerses.length, 0));
  });

  it("covers the four Gospels in 30 days and a week with Jesus in seven John scenes", () => {
    const gospels = getReadingPlan("gospels-in-30-days")!;
    const keys = gospels.days.flatMap((day) => day.passages.map((passage) => `${passage.book} ${passage.chapter}`));
    expect(keys).toEqual(allChapters(["Matthew", "Mark", "Luke", "John"]));
    const life = getReadingPlan("life-of-jesus")!;
    expect(life.title).toBe("A week with Jesus in John");
    expect(life.days.map((day) => day.passages[0].sceneId)).toEqual([
      "the-word-became-flesh",
      "the-lamb-of-god",
      "water-into-wine",
      "the-good-shepherd",
      "jesus-washes-feet",
      "the-crucifixion",
      "the-empty-tomb",
    ]);
    for (const day of life.days) {
      expect(resolveReadingHref(day.passages[0]).kind).toBe("scene");
    }
  });

  it("walks Genesis through existing scenes over two weeks", () => {
    const plan = getReadingPlan("story-of-genesis")!;
    expect(plan.days[0].passages.map((passage) => passage.sceneId)).toEqual([
      "creation-light",
      "creation-sky-sea-land",
      "creation-sun-stars-animals",
      "creation-people",
      "garden-of-eden",
    ]);
    expect(plan.days[2].title).toBe("Cain to the flood");
    expect(plan.days[2].passages.map((passage) => passage.sceneId)).toEqual([
      "cain-and-abel",
      "adam-to-noah",
      "building-the-ark",
      "the-flood",
      "dove-and-altar",
    ]);
    expect(plan.days[2].passages[0].label).not.toBe("Cain to the flood");
    expect(plan.days.at(-1)?.passages.at(-1)?.sceneId).toBe("meant-for-good");
    expect(resolveReadingHref(plan.days[0].passages[0]).href).toBe("/scene/creation-light");
    expect(isDayComplete(
      { ...{ version: 1, path: "plan", planId: plan.id, startedOn: "2026-12-01", completedByPlan: {}, completedChaptersByPlan: { [plan.id]: ["Genesis 1#creation-light"] } } },
      plan.id,
      1,
    )).toBe(false);
  });

  it("links Psalms (named \"Psalm\" by the plans) inside Emmaus now that all 66 books are live", () => {
    // Psalm 23 opens its illustrated scene; a psalm without a scene opens the /book/psalms chapter page.
    const href = resolveReadingHref({ book: "Psalm", chapter: 23, label: "Psalm 23" });
    expect(href).toMatchObject({ href: "/scene/psalms-the-lord-is-my-shepherd", kind: "scene" });
    expect(resolveChapterPageHref({ book: "Psalm", chapter: 4, label: "Psalm 4" })).toMatchObject({
      href: "/book/psalms/4",
      kind: "chapter",
    });
    expect(resolveBlendedPassageLink({ book: "Psalm", chapter: 4 })).toEqual({ live: true, href: "/book/psalms/4" });
    expect(bookSlug("1 Samuel")).toBe("1-samuel");
    expect(resolveReadingHref({ book: "John", chapter: 3, label: "John 3" })).toMatchObject({ href: "/scene/nicodemus-at-night", kind: "scene" });
  });
});

describe("reading plan progress", () => {
  const plan = getReadingPlan("psalms-of-comfort")!;

  function state(partial: Partial<ReadingPlanState> = {}): ReadingPlanState {
    return {
      version: 1,
      path: "plan",
      planId: plan.id,
      startedOn: "2026-12-01",
      completedByPlan: {},
      completedChaptersByPlan: {},
      ...partial,
    };
  }

  it("parses stored state and treats a skip as explore", () => {
    const parsed = parseReadingPlanState({
      path: "explore",
      planId: "x",
      startedOn: "nope",
      completedByPlan: { "psalms-of-comfort": [1, 1, 2, "3", 0] },
    });
    expect(parsed.path).toBe("explore");
    expect(parsed.startedOn).toBeNull();
    expect(parsed.completedByPlan["psalms-of-comfort"]).toEqual([1, 2]);
    expect(parsed.completedChaptersByPlan["psalms-of-comfort"]).toEqual(["Psalm 23", "Psalm 27"]);
    expect(localDateStamp(new Date(2026, 11, 1))).toBe("2026-12-01");
    expect(daysBetween("2026-12-01", "2026-12-04")).toBe(3);
    expect(calendarDayNumber("2026-12-01", "2026-12-04", 14)).toBe(4);
  });

  it("offers the next unfinished day without streak or guilt, and can keep a place after missed days", () => {
    const behind = resolveTodayReading(state({ completedByPlan: { [plan.id]: [1, 2] } }), "2026-12-06");
    expect(behind.kind).toBe("today");
    expect(behind.dayNumber).toBe(3);
    expect(behind.day?.title).toBe("Psalm 34");
    expect(behind.done).toBe(false);

    const onPace = resolveTodayReading(state({ completedByPlan: { [plan.id]: [1, 2, 3] } }), "2026-12-04");
    expect(onPace.kind).toBe("today");
    expect(onPace.dayNumber).toBe(4);

    const keepReading = resolveTodayReading(state({ completedByPlan: { [plan.id]: [1, 2, 3, 4] } }), "2026-12-03");
    expect(keepReading.kind).toBe("keep-reading");
    expect(keepReading.dayNumber).toBe(5);
    expect(keepReading.day?.title).toBe("Psalm 42");
    expect(keepReadingLabel(keepReading.day)).toBe("Next chapter");

    const finished = resolveTodayReading(
      state({ completedByPlan: { [plan.id]: Array.from({ length: 14 }, (_, i) => i + 1) } }),
      "2026-12-20",
    );
    expect(finished.kind).toBe("finished");
    expect(finished.done).toBe(true);
  });

  it("hides today's card when exploring, and leaves the first-visit choice until a path is chosen", () => {
    expect(
      resolveTodayReading({
        version: 1,
        path: null,
        planId: null,
        startedOn: null,
        completedByPlan: {},
        completedChaptersByPlan: {},
      }).kind,
    ).toBe("choose");
    expect(
      resolveTodayReading({
        version: 1,
        path: "explore",
        planId: null,
        startedOn: null,
        completedByPlan: {},
        completedChaptersByPlan: {},
      }).kind,
    ).toBe("hidden");
  });

  it("tracks progress by chapter and still reads older day-number saves", () => {
    const john = getReadingPlan(START_WITH_JOHN_ID)!;
    const migrated = parseReadingPlanState({
      path: "plan",
      planId: john.id,
      startedOn: "2026-12-01",
      completedByPlan: { [john.id]: [1, 2] },
    });
    expect(migrated.completedChaptersByPlan[john.id]).toEqual(["John 1", "John 2"]);
    expect(passageKey(john.days[0].passages[0])).toBe("John 1");
    const today = resolveTodayReading(migrated, "2026-12-03");
    expect(today.kind).toBe("today");
    expect(today.day?.title).toBe("John 3");
  });
});

describe("finish projection", () => {
  it("uses one chapter a day until about three days of history, then the reader's actual pace", () => {
    const early = projectPlanFinish({
      daysRemaining: 240,
      daysCompleted: 6,
      startedOn: "2026-12-01",
      today: "2026-12-03",
    });
    expect(early).toMatchObject({ daysToGo: 240, usedDefaultPace: true, finishOn: "2027-07-31" });
    expect(early?.label).toBe("At your pace, about 240 days to go · around July 31, 2027");

    const startedToday = projectPlanFinish({
      daysRemaining: 1008,
      daysCompleted: 0,
      startedOn: "2026-12-01",
      today: "2026-12-01",
    });
    expect(startedToday).toMatchObject({ daysToGo: 1008, usedDefaultPace: true, finishOn: "2029-09-04" });
    expect(startedToday?.label).toBe("At your pace, about 1,008 days to go · around September 4, 2029");

    const actual = projectPlanFinish({
      daysRemaining: 200,
      daysCompleted: 20,
      startedOn: "2026-12-01",
      today: "2026-12-11",
    });
    // 10 days of history, 20 plan-days done → 2 a day → 100 days to go.
    expect(actual).toMatchObject({ daysToGo: 100, usedDefaultPace: false, finishOn: "2027-03-21" });
    expect(actual?.label).toBe("At your pace, about 100 days to go · around March 21, 2027");

    const noProgress = projectPlanFinish({
      daysRemaining: 50,
      daysCompleted: 0,
      startedOn: "2026-11-01",
      today: "2026-12-01",
    });
    expect(noProgress).toMatchObject({ daysToGo: 50, usedDefaultPace: true, finishOn: "2027-01-20" });

    expect(projectPlanFinish({ daysRemaining: 0, daysCompleted: 10, startedOn: "2026-12-01", today: "2026-12-20" })).toBeNull();

    const john = getReadingPlan(START_WITH_JOHN_ID)!;
    expect(planChapterTotal(john)).toBe(john.days.length);
    const year = getReadingPlan("bible-in-a-year")!;
    const yearProjection = projectionForPlan(year, {
      version: 1,
      path: "plan",
      planId: year.id,
      startedOn: "2026-12-01",
      completedByPlan: {},
      completedChaptersByPlan: {},
    }, "2026-12-01");
    expect(yearProjection?.daysToGo).toBe(365);
  });
});

describe("plan progress labels", () => {
  it("shows book-level progress and chapter-named buttons, not a 1008-day count", () => {
    const john = getReadingPlan(START_WITH_JOHN_ID)!;
    expect(bookProgressLabel(john.days[0])).toBe("John · chapter 1 of 21");
    expect(bookProgressLabel(john.days[20])).toBe("John · chapter 21 of 21");
    expect(bookProgressLabel(john.days[21])).toBe("Mark · chapter 1 of 16");
    expect(readButtonLabel(john.days[0])).toBe("Read John 1");
    expect(doneWithLabel(john.days[0])).toBe("Done with John 1");
    expect(findDayForLocation(john, { sceneId: "the-word-became-flesh" })?.day).toBeUndefined();
    expect(findDayForLocation(john, { book: "John", chapter: 1 })?.day).toBe(1);
    expect(findDayForLocation(john, { book: "John", chapter: 1 })?.day).toBe(1);
    expect(findDayForLocation(john, { book: "Mark", chapter: 1 })?.day).toBe(22);
    const year = getReadingPlan("bible-in-a-year")!;
    expect(bookProgressLabel(year.days[0])).toMatch(/^Genesis · chapters /);
    expect(readButtonLabel(year.days[0])).toMatch(/^Read Genesis /);
  });
});

describe("reading plan surface", () => {
  it("keeps the first-visit prompt skippable and reachable later from home and settings", () => {
    const choice = src("src/components/plans/FirstVisitChoice.tsx");
    expect(choice).toContain("Follow a reading plan");
    expect(choice).toContain('href="/plans"');
    expect(choice).toContain("Explore on my own");
    expect(choice).not.toContain("READING_PLANS.map");
    expect(choice).not.toContain("lengthLabel");
    expect(choice).not.toContain("See the path");
    expect(choice).not.toContain("Skip for now");
    expect(choice).not.toContain("choose-skip");
    expect(choice).not.toContain("first-visit-start-");
    const plans = src("src/components/plans/PlanList.tsx");
    expect(plans).toContain("Start this plan");
    expect(plans).toContain("See the path");
    expect(plans).toContain("lengthLabel");
    expect(src("src/components/plans/PlanList.tsx")).toContain("Choose how to read");
    expect(src("src/components/plans/PlanList.tsx")).not.toContain("Show the first-visit choice again");
    expect(src("src/components/HomeStoryFocus.tsx")).toContain("FirstVisitChoice");
    expect(src("src/components/HomeStoryFocus.tsx")).toContain("TodayReadingCard");
    expect(src("src/components/HomeQuickLinks.tsx")).toContain('href="/plans"');
    expect(src("src/components/SettingsMenu.tsx")).toContain('href="/plans"');
    expect(src("src/lib/resetProgress.ts")).toContain("pba.readingPlan.v1");
    const todayCard = src("src/components/plans/TodayReadingCard.tsx");
    expect(todayCard).toContain("readButtonLabel");
    expect(todayCard).toContain("bookProgressLabel");
    expect(todayCard).toContain("today-projection");
    expect(todayCard).not.toMatch(/Mark as done|today-done|Day \$\{day\.day\} of|Open the scene/);
    expect(todayCard).not.toMatch(/Ready when you are|behind|streak|lag|missed/);
    expect(todayCard).toContain('kind === "keep-reading" ? "Keep reading" : "Today\'s reading"');
    const home = src("src/components/HomeStoryFocus.tsx");
    expect(home).toContain("planActive");
    expect(home).toContain("choosing");
    expect(home).not.toContain("home-catalog");
    expect(home).toContain("{children}");
    expect(home).toContain('data-plan-active');
    // The first-visit prompt only shows while there is nothing read yet; Today's reading leads on a plan.
    expect(home).toContain("showFirstVisitChoice");
    expect(home).toContain("homeTopState");
    expect(src("src/components/plans/PlanDetail.tsx")).toContain("plan-projection");
    expect(src("src/components/plans/PlanDetail.tsx")).toContain("plan-undo-day");
    expect(src("src/components/plans/PlanReadingEnd.tsx")).toContain("Done with");
    expect(src("src/components/ScenePlayer.tsx")).toContain("scripture-passage-scroll");
    expect(src("src/components/plans/PlanReadingEnd.tsx")).toContain("nearestScroller");
    expect(src("src/components/plans/PlanReadingEnd.tsx")).toContain("keepReadingLabel");
    expect(src("src/components/ScenePlayer.tsx")).toContain("PlanReadingEnd");
    const ui = [
      todayCard,
      src("src/components/plans/PlanList.tsx"),
      src("src/components/plans/PlanDetail.tsx"),
      src("src/components/plans/FirstVisitChoice.tsx"),
    ].join("\n");
    expect(ui).not.toMatch(/1, 2 or 3|pace picker|Recommended/);
  });

  it("ships the official BSB text unchanged for unbundled books", () => {
    const official = fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8");
    const source = fs.readFileSync("/workspace/bsb-source/bsb.txt", "utf8");
    expect(official).toBe(source);
    expect(official).toContain("Genesis 1:1\tIn the beginning God created the heavens and the earth.");
  });
});

describe("plan path window and notes", () => {
  it("does not render every day of a long plan at once, and notes Chronicles", () => {
    const start = getReadingPlan(START_WITH_JOHN_ID)!;
    expect(start.days.length).toBeGreaterThan(PLAN_DAY_PAGE_SIZE);
    const next = start.days.find((day) => day.day === 1)!;
    const visible = slicePlanDays(start.days, planMonthStart(next.day), PLAN_DAY_PAGE_SIZE);
    expect(visible).toHaveLength(PLAN_DAY_PAGE_SIZE);
    expect(visible.at(-1)?.day).toBe(PLAN_DAY_PAGE_SIZE);
    expect(planMonthRanges(start.days.length)[0]).toEqual({ start: 1, end: 30 });
    const detail = src("src/components/plans/PlanDetail.tsx");
    expect(detail).toContain("plan-days-show-more");
    expect(detail).toContain("plan-month-picker");
    expect(detail).toContain("slicePlanDays");
    expect(detail).not.toMatch(/plan\.days\.map\(/);
    const chronicles = firstChroniclesDay(start.days);
    expect(chronicles).toBeTruthy();
    expect(CHRONICLES_PATH_NOTE).toMatch(/priestly view/);
    expect(START_WITH_JOHN_PATH.some((step) => step.name === "1 Chronicles" && step.note === CHRONICLES_PATH_NOTE)).toBe(true);
    expect(detail).toContain("chronicles-note");
  });
});

describe("plain reading and first-scene labels", () => {
  it("gives /read a calm note and keeps Listen as the painting audio control", () => {
    expect(src("src/app/read/[slug]/[chapter]/page.tsx")).toContain("PlainReadingNote");
    expect(src("src/components/plainReading/PlainReadingNote.tsx")).toContain("plain-reading-note");
    expect(src("src/app/read/[slug]/[chapter]/page.tsx")).toContain("ILLUSTRATED_SCENES_COMING_NOTE");
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).toContain("is-plain-reading");
    const player = src("src/components/ScenePlayer.tsx");
    expect(player).toContain("Listen");
    expect(player).not.toContain("▶ Start");
    expect(player).not.toContain("▶ Start the story");
    expect(src("src/lib/activeBook.ts")).toContain("Begin with Genesis");
    expect(src("src/lib/activeBook.ts")).toContain("Open the first scene");
    // Scene thumbnails moved off Home with the all-scenes wall.
    expect(src("src/app/page.tsx")).not.toContain("alt={s.title}");
    expect(src("src/components/book/DiscussionPrompts.tsx")).not.toMatch(/kid-friendly/i);
    expect(src("src/components/dashboard/HomeDashboard.tsx")).not.toContain("dash-link-icon");
    expect(src("src/components/dashboard/HomeDashboard.tsx")).not.toContain("/quizzes");
    expect(src("src/components/plans/PlanList.tsx")).not.toContain("/quizzes");
    expect(src("src/app/collection/page.tsx")).toContain("album of the story");
  });
});
