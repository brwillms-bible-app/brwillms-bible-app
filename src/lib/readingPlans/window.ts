import type { ReadingDay } from "./types";

/** Days shown before "Show more" on a plan path. */
export const PLAN_DAY_PAGE_SIZE = 14;
/** A plan "month" is 30 plan days, used by the month picker. */
export const PLAN_DAY_MONTH = 30;

export const CHRONICLES_PATH_NOTE =
  "1 and 2 Chronicles retell Samuel and Kings from a priestly view.";

export function planMonthStart(dayNumber: number, monthSize = PLAN_DAY_MONTH): number {
  const day = Math.max(1, dayNumber);
  return Math.floor((day - 1) / monthSize) * monthSize + 1;
}

export function planMonthRanges(totalDays: number, monthSize = PLAN_DAY_MONTH): { start: number; end: number }[] {
  const ranges: { start: number; end: number }[] = [];
  for (let start = 1; start <= totalDays; start += monthSize) {
    ranges.push({ start, end: Math.min(start + monthSize - 1, totalDays) });
  }
  return ranges;
}

export function slicePlanDays<T extends { day: number }>(days: T[], startDay: number, limit: number): T[] {
  return days.filter((entry) => entry.day >= startDay).slice(0, Math.max(0, limit));
}

export function firstChroniclesDay(days: readonly ReadingDay[]): ReadingDay | undefined {
  return days.find((day) =>
    day.passages.some((passage) => passage.book === "1 Chronicles" || passage.book === "2 Chronicles"),
  );
}
