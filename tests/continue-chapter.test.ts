import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  START_WITH_JOHN_ID,
  chapterForwardLabel,
  finishedChapterLabel,
  continueChapterCta,
  continueChapterLabel,
  readTheRestLabel,
  getReadingPlan,
  planDayCtaHref,
  resolveChapterPageHref,
  resolveReadingHref,
} from "@/lib/readingPlans";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("continue the rest of a partial chapter", () => {
  it("labels a mid-chapter scene Read the rest of Book n and links to the next verse", () => {
    expect(continueChapterCta({ passageRef: "John 2:1-12", book: "John", chapter: 2 })).toEqual({
      kind: "read-the-rest",
      label: "Read the rest of John 2",
      href: "/book/john/2#v13",
    });
    expect(continueChapterCta({ passageRef: "John 1:1-18", book: "John", chapter: 1 })).toEqual({
      kind: "read-the-rest",
      label: "Read the rest of John 1",
      href: "/book/john/1#v19",
    });
    expect(continueChapterCta({ passageRef: "Genesis 1:1-5", book: "Genesis", chapter: 1 })).toEqual({
      kind: "read-the-rest",
      label: "Read the rest of Genesis 1",
      href: "/book/genesis/1#v6",
    });
    expect(readTheRestLabel("John", 2)).toBe("Read the rest of John 2");
    const player = src("src/components/ScenePlayer.tsx");
    const page = src("src/app/scene/[id]/page.tsx");
    expect(player).toContain('data-testid="continue-chapter"');
    expect(player).toContain("continueChapter.label");
    expect(page).toContain("continueChapterCta");
    expect(page).not.toContain("PARTIAL_CHAPTER_SCENES");
  });

  it("hides Continue when the scene already ends on the last verse and shows chapter-end Next", () => {
    expect(continueChapterCta({ passageRef: "John 2:13-25", book: "John", chapter: 2 })).toEqual({
      kind: "chapter-end",
      label: "John 3 →",
      href: "/book/john/3",
      finishedLabel: "Finished John 2",
    });
    expect(continueChapterCta({ passageRef: "John 1:35-51", book: "John", chapter: 1 })).toEqual({
      kind: "chapter-end",
      label: "John 2 →",
      href: "/book/john/2",
      finishedLabel: "Finished John 1",
    });
    expect(continueChapterCta({ passageRef: "Genesis 1", book: "Genesis", chapter: 1 })).toEqual({
      kind: "chapter-end",
      label: "Genesis 2 →",
      href: "/book/genesis/2",
      finishedLabel: "Finished Genesis 1",
    });
    expect(continueChapterCta({ passageRef: "John 21:15-25", book: "John", chapter: 21 })).toBeNull();
    const player = src("src/components/ScenePlayer.tsx");
    expect(player).toContain('data-testid="scene-chapter-end"');
    expect(player).toContain("sceneEndsChapter");
    expect(src("src/components/plans/PlanReadingEnd.tsx")).toContain("sceneEndsChapter");
  });
});

describe("chapter-labeled plan actions go to the chapter page", () => {
  it("sends Read John 2 and the chapter-end Next to /book/john/2, not Water into Wine", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID)!;
    const day2 = plan.days[1]!;
    expect(day2.title).toBe("John 2");
    expect(resolveReadingHref(day2.passages[0]).href).toBe("/scene/water-into-wine");
    expect(resolveChapterPageHref(day2.passages[0]).href).toBe("/book/john/2");
    expect(
      planDayCtaHref({ day: day2, dayNumber: 2, kind: "today", passage: day2.passages[0] }),
    ).toBe("/book/john/2");
    expect(
      planDayCtaHref({ day: day2, dayNumber: 2, kind: "keep-reading", passage: day2.passages[0] }),
    ).toBe("/book/john/2");
    expect(chapterForwardLabel("John", 2)).toBe("John 2 →");
    expect(src("src/components/plans/TodayReadingCard.tsx")).toContain("planDayCtaHref");
    expect(src("src/components/plans/PlanReadingEnd.tsx")).toContain("chapterForwardLabel");
    expect(src("src/components/plans/PlanReadingEnd.tsx")).toContain("resolveChapterPageHref");
  });

  it("still opens Start with John Day 1 on the painting", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID)!;
    const day1 = plan.days[0]!;
    expect(planDayCtaHref({ day: day1, dayNumber: 1, kind: "today", passage: day1.passages[0] })).toBe(
      "/scene/the-word-became-flesh",
    );
  });
});

describe("chapter-end Next and Finished note", () => {
  it("labels the next chapter as Book n → and places a quiet Finished line above it", () => {
    expect(finishedChapterLabel("John", 1)).toBe("Finished John 1");
    expect(finishedChapterLabel("John", 2)).toBe("Finished John 2");
    expect(chapterForwardLabel("John", 2)).toBe("John 2 →");
    expect(chapterForwardLabel("John", 3)).toBe("John 3 →");
    expect(finishedChapterLabel("Genesis", 1)).toBe("Finished Genesis 1");
    expect(chapterForwardLabel("Genesis", 2)).toBe("Genesis 2 →");

    const nav = src("src/components/StoryStepNav.tsx");
    const note = src("src/components/ChapterNavNote.tsx");
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    const read = src("src/app/read/[slug]/[chapter]/page.tsx");
    const plan = src("src/components/plans/PlanReadingEnd.tsx");
    const css = src("src/app/globals.css");
    expect(nav).toContain("finishedLabel");
    expect(nav).toContain("ChapterNavNote");
    expect(note).toContain('data-testid="finished-chapter"');
    expect(chapter).toContain("finishedChapterLabel(book.name, n)");
    expect(chapter).toContain("n < book.lastChapter ? n + 1 : undefined");
    expect(read).toContain("finishedChapterLabel");
    expect(plan).toContain("finishedChapterLabel");
    expect(plan).toContain("nextIsChapter");
    expect(plan).toContain('data-testid="finished-chapter"');
    expect(css).toContain(".story-step-finished");
    expect(css).toContain(".plan-finished-note");
    expect(css).toContain(".chapter-page:has([data-testid=\"plan-reading-end\"]) .story-step-finished");
  });
});
