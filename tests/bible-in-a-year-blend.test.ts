import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { BOOKS } from "@/lib/bible/books";
import {
  BIBLE_IN_A_YEAR_BLEND_ID,
  EMPTY_READING_PLAN_STATE,
  PLAN_CATEGORIES,
  completedDayNumbers,
  dayPassageKeys,
  getReadingPlan,
  isBookEnabledForReading,
  isDayComplete,
  passageKey,
  plansByCategory,
  resolveBlendedPassageLink,
  resolveTodayReading,
  type ReadingPlanState,
} from "@/lib/readingPlans";

const src = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

describe("365-day Bible in a Year (Everyday Blend)", () => {
  const plan = getReadingPlan(BIBLE_IN_A_YEAR_BLEND_ID)!;

  it("exists in the catalog as a free, blended 365-day plan in the Bible in a Year category", () => {
    expect(plan).toBeTruthy();
    expect(plan.title).toBe("Bible in a Year (Everyday Blend)");
    expect(plan.days).toHaveLength(365);
    expect(plan.category).toBe("bible-in-a-year");
    expect(plan.blended).toBe(true);
    expect(plan.tier).toBe("free");
    expect(plan.days.map((d) => d.day)).toEqual(Array.from({ length: 365 }, (_, i) => i + 1));
  });

  it("covers all 66 canonical books and all 1,189 canonical chapters with zero missing chapters", () => {
    const bookByName = new Map(BOOKS.map((b) => [b.name, b]));
    const coveredChapters = new Set<string>();
    const coveredBooks = new Set<string>();

    for (const day of plan.days) {
      // Every day has all 4 tracks: OT, NT, Psalm, Proverb
      const tracks = new Set(day.passages.map((p) => p.track));
      expect(tracks.has("ot")).toBe(true);
      expect(tracks.has("nt")).toBe(true);
      expect(tracks.has("psalm")).toBe(true);
      expect(tracks.has("proverb")).toBe(true);

      for (const passage of day.passages) {
        const info = bookByName.get(passage.book);
        expect(info, `Unknown book: ${passage.book}`).toBeTruthy();
        const maxChapter = info!.chapterVerses.length;
        expect(passage.chapter).toBeGreaterThanOrEqual(1);
        expect(passage.chapter).toBeLessThanOrEqual(maxChapter);

        if (passage.startVerse != null || passage.endVerse != null) {
          const maxVerse = info!.chapterVerses[passage.chapter - 1];
          expect(passage.startVerse).toBeGreaterThanOrEqual(1);
          expect(passage.endVerse).toBeLessThanOrEqual(maxVerse);
          expect(passage.startVerse!).toBeLessThanOrEqual(passage.endVerse!);
        }

        coveredBooks.add(passage.book);
        coveredChapters.add(`${passage.book} ${passage.chapter}`);
      }
    }

    expect(coveredBooks.size).toBe(66);
    expect(coveredChapters.size).toBe(1189);

    // Double-check every single canonical book+chapter pair
    for (const book of BOOKS) {
      for (let ch = 1; ch <= book.chapterVerses.length; ch += 1) {
        expect(coveredChapters.has(`${book.name} ${ch}`), `Missing ${book.name} ${ch}`).toBe(true);
      }
    }
  });

  it("keeps every passage key unique across all 365 days so repeated Proverbs/Psalms track independently", () => {
    const allKeys = new Set<string>();
    for (const day of plan.days) {
      const keys = dayPassageKeys(day);
      expect(keys.length).toBe(day.passages.length);
      for (const key of keys) {
        expect(allKeys.has(key), `Duplicate passage key: ${key}`).toBe(false);
        allKeys.add(key);
      }
    }
  });

  it("links enabled books directly to /book/<slug>/<chapter> and marks non-enabled books as Coming soon with zero 404s", () => {
    // Genesis 1 is enabled -> live /book/genesis/1 link
    const gen1 = resolveBlendedPassageLink({ book: "Genesis", chapter: 1 });
    expect(isBookEnabledForReading("Genesis", 1)).toBe(true);
    expect(gen1).toEqual({ live: true, href: "/book/genesis/1" });

    // John 1 is enabled -> live /book/john/1 link
    const john1 = resolveBlendedPassageLink({ book: "John", chapter: 1 });
    expect(john1).toEqual({ live: true, href: "/book/john/1" });

    // Revelation 22 is not yet enabled on origin/main -> live: false, href: null (no dead link)
    if (!isBookEnabledForReading("Revelation", 22)) {
      expect(resolveBlendedPassageLink({ book: "Revelation", chapter: 22 })).toEqual({
        live: false,
        href: null,
      });
    }
  });

  it("tracks per-reading and per-day progress with grace-filled next-unread resolution", () => {
    const day1 = plan.days[0];
    const day1Keys = day1.passages.map(passageKey);

    // Partial day progress: 2 of 5 readings done -> day is not yet complete
    const partial: ReadingPlanState = {
      ...EMPTY_READING_PLAN_STATE,
      path: "plan",
      planId: plan.id,
      startedOn: "2026-12-01",
      completedChaptersByPlan: { [plan.id]: day1Keys.slice(0, 2) },
    };
    expect(isDayComplete(partial, plan.id, 1)).toBe(false);
    expect(completedDayNumbers(partial, plan)).toEqual([]);
    expect(resolveTodayReading(partial, "2026-12-10").dayNumber).toBe(1);

    // All Day 1 readings done -> Day 1 complete, next unread advances to Day 2 without guilt
    const day1Done: ReadingPlanState = {
      ...partial,
      completedChaptersByPlan: { [plan.id]: day1Keys },
    };
    expect(isDayComplete(day1Done, plan.id, 1)).toBe(true);
    expect(completedDayNumbers(day1Done, plan)).toEqual([1]);
    const next = resolveTodayReading(day1Done, "2026-12-20");
    expect(next.kind).toBe("today");
    expect(next.dayNumber).toBe(2);
  });

  it("groups /plans into compact categories with filter chips and grace-filled UX", () => {
    expect(PLAN_CATEGORIES.map((c) => c.id)).toEqual(["bible-in-a-year", "targeted", "self-paced"]);
    expect(plansByCategory("bible-in-a-year").map((p) => p.id)).toEqual([
      BIBLE_IN_A_YEAR_BLEND_ID,
      "bible-in-a-year",
    ]);
    expect(plansByCategory("targeted").length).toBe(4);
    expect(plansByCategory("self-paced").map((p) => p.id)).toEqual(["start-with-john"]);

    const listSrc = src("src/components/plans/PlanList.tsx");
    expect(listSrc).toContain('data-testid="plans-category-tabs"');
    expect(listSrc).toContain("plans-group-");
    expect(listSrc).not.toMatch(/Recommended/);

    const detailSrc = src("src/components/plans/PlanDetail.tsx");
    expect(detailSrc).toContain('data-testid="plan-jump-unread"');
    expect(detailSrc).toContain('data-testid="plan-day-jump"');
    expect(detailSrc).toContain("Continue without guilt");
    expect(detailSrc).toContain("Coming soon");
  });
});
