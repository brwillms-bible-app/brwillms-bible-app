import { getReadingDay, getReadingPlan } from "./catalog";
import { localDateStamp } from "@/lib/localDateStamp";
import type { PlanProjection, ReadingDay, ReadingPassage, ReadingPlan, ReadingPlanState, TodayReading } from "./types";

export const READING_PLAN_STORAGE_KEY = "pba.readingPlan.v1";
export const READING_PLAN_EVENT = "pba:reading-plan";

/** Days of reading history needed before the projection uses the reader's actual pace. */
export const PROJECTION_HISTORY_DAYS = 3;

export const EMPTY_READING_PLAN_STATE: ReadingPlanState = {
  version: 1,
  path: null,
  planId: null,
  startedOn: null,
  completedByPlan: {},
  completedChaptersByPlan: {},
};

export { localDateStamp } from "@/lib/localDateStamp";

export function parseLocalDate(stamp: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(stamp);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

export function daysBetween(startStamp: string, endStamp: string): number {
  const start = parseLocalDate(startStamp);
  const end = parseLocalDate(endStamp);
  if (!start || !end) return 0;
  const ms = end.getTime() - start.getTime();
  return Math.round(ms / 86_400_000);
}

export function addLocalDays(stamp: string, days: number): string | null {
  const date = parseLocalDate(stamp);
  if (!date) return null;
  date.setDate(date.getDate() + days);
  return localDateStamp(date);
}

export function formatFriendlyDate(stamp: string): string | null {
  const date = parseLocalDate(stamp);
  if (!date) return null;
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function calendarDayNumber(startedOn: string, today: string, planLength: number): number {
  const elapsed = daysBetween(startedOn, today) + 1;
  if (!Number.isFinite(elapsed)) return 1;
  return Math.min(Math.max(elapsed, 1), planLength);
}

function uniqueSortedDays(days: readonly number[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const day of days) {
    if (!Number.isInteger(day) || day < 1 || seen.has(day)) continue;
    seen.add(day);
    out.push(day);
  }
  return out.sort((a, b) => a - b);
}

function uniqueKeys(keys: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const key of keys) {
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

/** Stable id for a main-path passage. Scene-backed, verse-sliced, and repeated daily slots stay distinct. */
export function passageKey(passage: ReadingPassage): string {
  const base = `${passage.book} ${passage.chapter}`;
  const range =
    passage.startVerse != null && passage.endVerse != null ? `:${passage.startVerse}-${passage.endVerse}` : "";
  const scene = passage.sceneId ? `#${passage.sceneId}` : "";
  const slot = passage.slotKey ? `@${passage.slotKey}` : "";
  return `${base}${range}${scene}${slot}`;
}

export function dayPassageKeys(day: ReadingDay): string[] {
  return uniqueKeys(day.passages.map(passageKey));
}

export function planChapterTotal(plan: ReadingPlan): number {
  return plan.days.reduce((sum, day) => sum + dayPassageKeys(day).length, 0);
}

function keysFromDayNumbers(plan: ReadingPlan, days: readonly number[]): string[] {
  const wanted = new Set(days);
  return uniqueKeys(plan.days.filter((day) => wanted.has(day.day)).flatMap(dayPassageKeys));
}

export function completedChapterKeys(state: ReadingPlanState, plan: ReadingPlan): string[] {
  const stored = uniqueKeys(state.completedChaptersByPlan?.[plan.id] ?? []);
  if (stored.length > 0) return stored;
  return keysFromDayNumbers(plan, state.completedByPlan[plan.id] ?? []);
}

export function completedDayNumbers(state: ReadingPlanState, plan: ReadingPlan): number[] {
  const keys = new Set(completedChapterKeys(state, plan));
  if (keys.size === 0) return uniqueSortedDays(state.completedByPlan?.[plan.id] ?? []);
  return plan.days.filter((day) => dayPassageKeys(day).every((key) => keys.has(key))).map((day) => day.day);
}

export function isDayComplete(state: ReadingPlanState, planId: string, day: number): boolean {
  const plan = getReadingPlan(planId);
  if (!plan) return (state.completedByPlan[planId] ?? []).includes(day);
  const found = getReadingDay(plan, day);
  if (!found) return false;
  const keys = new Set(completedChapterKeys(state, plan));
  const dayKeys = dayPassageKeys(found);
  return dayKeys.length > 0 && dayKeys.every((key) => keys.has(key));
}

function parseKeyMap(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, string[]> = {};
  for (const [id, keys] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(keys)) continue;
    out[id] = uniqueKeys(keys.filter((key): key is string => typeof key === "string"));
  }
  return out;
}

function parseDayMap(raw: unknown): Record<string, number[]> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number[]> = {};
  for (const [id, days] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(days)) continue;
    out[id] = uniqueSortedDays(days.filter((day): day is number => typeof day === "number"));
  }
  return out;
}

/** Expand older day-number progress into chapter keys without dropping either form. */
function migratedChapterMap(
  daysByPlan: Record<string, number[]>,
  chaptersByPlan: Record<string, string[]>,
): Record<string, string[]> {
  const out: Record<string, string[]> = { ...chaptersByPlan };
  for (const [id, days] of Object.entries(daysByPlan)) {
    const plan = getReadingPlan(id);
    if (!plan || (out[id] && out[id].length > 0)) continue;
    const keys = keysFromDayNumbers(plan, days);
    if (keys.length > 0) out[id] = keys;
  }
  return out;
}

export function parseReadingPlanState(raw: unknown): ReadingPlanState {
  if (!raw || typeof raw !== "object") return { ...EMPTY_READING_PLAN_STATE };
  const value = raw as Record<string, unknown>;
  const path = value.path === "plan" || value.path === "explore" ? value.path : null;
  const planId = typeof value.planId === "string" && value.planId ? value.planId : null;
  const startedOn = typeof value.startedOn === "string" && parseLocalDate(value.startedOn) ? value.startedOn : null;
  const completedByPlan = parseDayMap(value.completedByPlan);
  const completedChaptersByPlan = migratedChapterMap(completedByPlan, parseKeyMap(value.completedChaptersByPlan));
  return { version: 1, path, planId, startedOn, completedByPlan, completedChaptersByPlan };
}

export function readReadingPlan(): ReadingPlanState {
  if (typeof window === "undefined") return { ...EMPTY_READING_PLAN_STATE };
  try {
    const raw = window.localStorage.getItem(READING_PLAN_STORAGE_KEY);
    if (!raw) return { ...EMPTY_READING_PLAN_STATE };
    return parseReadingPlanState(JSON.parse(raw));
  } catch {
    return { ...EMPTY_READING_PLAN_STATE };
  }
}

export function writeReadingPlan(next: ReadingPlanState): ReadingPlanState {
  const state = parseReadingPlanState(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(READING_PLAN_STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new Event(READING_PLAN_EVENT));
    } catch {
      /* Private mode or a full store should not break the page. */
    }
  }
  return state;
}

function patch(update: Partial<ReadingPlanState>): ReadingPlanState {
  return writeReadingPlan({ ...readReadingPlan(), ...update });
}

/** Skip or choose explore — hides the first-visit card, no plan is active. */
export function chooseExplore(): ReadingPlanState {
  return patch({ path: "explore", planId: null, startedOn: null });
}

export function choosePlan(planId: string, today: string = localDateStamp()): ReadingPlanState {
  const current = readReadingPlan();
  const already = current.planId === planId && current.startedOn && current.path === "plan";
  return writeReadingPlan({
    ...current,
    path: "plan",
    planId,
    startedOn: already ? current.startedOn : today,
  });
}

/** Clear the first-visit choice so the quiet prompt can appear again. Progress on plans is kept. */
export function clearPathChoice(): ReadingPlanState {
  return patch({ path: null, planId: null, startedOn: null });
}

export function markPlanPassage(planId: string, day: number, key: string, done: boolean): ReadingPlanState {
  const current = readReadingPlan();
  const plan = getReadingPlan(planId);
  const found = plan ? getReadingDay(plan, day) : undefined;
  const existingKeys = plan ? completedChapterKeys(current, plan) : uniqueKeys(current.completedChaptersByPlan[planId] ?? []);
  const nextKeys = done ? uniqueKeys([...existingKeys, key]) : existingKeys.filter((value) => value !== key);
  const existingDays = current.completedByPlan[planId] ?? [];
  const dayDone = Boolean(found && dayPassageKeys(found).every((item) => nextKeys.includes(item)));
  const nextDays = dayDone ? uniqueSortedDays([...existingDays, day]) : existingDays.filter((value) => value !== day);
  return writeReadingPlan({
    ...current,
    completedByPlan: { ...current.completedByPlan, [planId]: nextDays },
    completedChaptersByPlan: { ...current.completedChaptersByPlan, [planId]: nextKeys },
  });
}

export function markPlanDay(planId: string, day: number, done: boolean): ReadingPlanState {
  const current = readReadingPlan();
  const plan = getReadingPlan(planId);
  const found = plan ? getReadingDay(plan, day) : undefined;
  const existingDays = current.completedByPlan[planId] ?? [];
  const nextDays = done ? uniqueSortedDays([...existingDays, day]) : existingDays.filter((value) => value !== day);
  const existingKeys = plan ? completedChapterKeys(current, plan) : uniqueKeys(current.completedChaptersByPlan[planId] ?? []);
  const dayKeys = found ? dayPassageKeys(found) : [];
  const nextKeys = done
    ? uniqueKeys([...existingKeys, ...dayKeys])
    : existingKeys.filter((key) => !dayKeys.includes(key));
  return writeReadingPlan({
    ...current,
    completedByPlan: { ...current.completedByPlan, [planId]: nextDays },
    completedChaptersByPlan: { ...current.completedChaptersByPlan, [planId]: nextKeys },
  });
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function formatFinishDate(stamp: string): string | null {
  const date = parseLocalDate(stamp);
  if (!date) return null;
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function formatDaysToGo(days: number): string {
  const formatted = days.toLocaleString("en-US");
  return days === 1 ? "about 1 day to go" : `about ${formatted} days to go`;
}

/**
 * Project when a walk will finish from the plan's remaining days and the
 * reader's actual pace. Before about 3 days of history (or if no days are
 * done yet), use the plan's own pace of one plan-day per calendar day.
 * Never scolds or mentions being behind.
 */
export function projectPlanFinish(input: {
  daysRemaining: number;
  daysCompleted: number;
  startedOn?: string | null;
  today: string;
}): PlanProjection | null {
  const remaining = input.daysRemaining;
  if (!Number.isFinite(remaining) || remaining <= 0) return null;
  const completed = Math.max(0, input.daysCompleted);
  const historyDays =
    input.startedOn && parseLocalDate(input.startedOn) ? Math.max(0, daysBetween(input.startedOn, input.today)) : 0;
  const usedDefaultPace = historyDays < PROJECTION_HISTORY_DAYS || completed <= 0;
  const pace = usedDefaultPace ? 1 : completed / historyDays;
  const daysToGo = Math.max(1, Math.ceil(remaining / pace));
  const finishOn = addLocalDays(input.today, daysToGo);
  if (!finishOn) return null;
  const finishLabel = formatFinishDate(finishOn);
  if (!finishLabel) return null;
  return {
    daysToGo,
    finishOn,
    usedDefaultPace,
    label: `At your pace, ${formatDaysToGo(daysToGo)} · around ${finishLabel}`,
  };
}

export function projectionForPlan(
  plan: ReadingPlan,
  state: ReadingPlanState,
  today: string = localDateStamp(),
): PlanProjection | null {
  const total = plan.days.length;
  const completed = completedDayNumbers(state, plan).length;
  const remaining = Math.max(0, total - completed);
  const startedOn = state.planId === plan.id ? state.startedOn : null;
  return projectPlanFinish({ daysRemaining: remaining, daysCompleted: completed, startedOn, today });
}

/**
 * Resolve what to show as "today's reading".
 * Catch-up is quiet: the next unfinished chapter is offered with no mention of
 * being behind and no streak. After today's reading is marked done, the next
 * chapter is offered as Keep reading / Next chapter, with no penalty for going ahead.
 */
export function resolveTodayReading(
  state: ReadingPlanState,
  today: string = localDateStamp(),
): TodayReading {
  const empty: TodayReading = {
    kind: "hidden",
    plan: null,
    day: null,
    dayNumber: null,
    completedCount: 0,
    total: 0,
    done: false,
  };
  if (state.path == null) return { ...empty, kind: "choose" };
  if (state.path === "explore" || !state.planId) return empty;
  const plan = getReadingPlan(state.planId);
  if (!plan) return empty;
  const keys = new Set(completedChapterKeys(state, plan));
  const total = plan.days.length;
  const completedCount = completedDayNumbers(state, plan).length;
  const nextIncomplete = plan.days.find((day) => !dayPassageKeys(day).every((key) => keys.has(key)))?.day ?? null;

  const projection = projectionForPlan(plan, state, today);

  if (nextIncomplete == null) {
    return {
      kind: "finished",
      plan,
      day: null,
      dayNumber: null,
      completedCount,
      total,
      done: true,
    };
  }

  const startedOn = state.startedOn ?? today;
  const calendarDay = calendarDayNumber(startedOn, today, total);
  const day = getReadingDay(plan, nextIncomplete);
  const previous = getReadingDay(plan, nextIncomplete - 1);
  const kind = nextIncomplete > calendarDay ? "keep-reading" : "today";
  return {
    kind,
    plan,
    day: day ?? null,
    dayNumber: nextIncomplete,
    completedCount,
    total,
    done: false,
    nextBook: previous?.nextBook,
    completedBook: previous?.completesBook,
    projection: projection ?? undefined,
  };
}

/** Label for the button that opens the next unit after today's reading is done. */
export function keepReadingLabel(day: ReadingDay | null | undefined): string {
  const passages = day?.passages ?? [];
  return passages.length === 1 ? "Next chapter" : "Keep reading";
}


export interface ReadingLocation {
  sceneId?: string;
  book?: string;
  chapter?: number;
}

export function dayMatchesLocation(day: ReadingDay, location: ReadingLocation): boolean {
  if (location.sceneId && day.passages.some((passage) => passage.sceneId === location.sceneId)) return true;
  if (location.book && location.chapter != null) {
    return day.passages.some((passage) => passage.book === location.book && passage.chapter === location.chapter);
  }
  return false;
}

/** Prefer a scene match, then a book-and-chapter match, on the active plan. */
export function findDayForLocation(plan: ReadingPlan, location: ReadingLocation): ReadingDay | undefined {
  if (location.sceneId) {
    const byScene = plan.days.find((day) => day.passages.some((passage) => passage.sceneId === location.sceneId));
    if (byScene) return byScene;
  }
  if (location.book && location.chapter != null) {
    return plan.days.find((day) => day.passages.some((passage) => passage.book === location.book && passage.chapter === location.chapter));
  }
  return undefined;
}

export function nextPlanDay(plan: ReadingPlan, day: ReadingDay): ReadingDay | undefined {
  return plan.days.find((entry) => entry.day === day.day + 1) ?? plan.days.find((entry) => entry.day > day.day);
}

export function firstIncompletePassage(state: ReadingPlanState, plan: ReadingPlan, day: ReadingDay) {
  const keys = new Set(completedChapterKeys(state, plan));
  return day.passages.find((passage) => !keys.has(passageKey(passage))) ?? day.passages[0];
}

export function activePlanFromState(state: ReadingPlanState): ReadingPlan | undefined {
  if (state.path !== "plan" || !state.planId) return undefined;
  return getReadingPlan(state.planId);
}

export function hasChosenReadingPath(state: ReadingPlanState = typeof window === "undefined" ? EMPTY_READING_PLAN_STATE : readReadingPlan()): boolean {
  return state.path === "plan" || state.path === "explore";
}

/** Unique whole-chapter keys (ignores scene-sliced keys like "John 1#the-word-became-flesh"). */
export function completedWholeChapters(state: ReadingPlanState, plan: ReadingPlan): string[] {
  const keys = completedChapterKeys(state, plan);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const key of keys) {
    const chapter = key.replace(/[#@:].*$/, "");
    if (!chapter || seen.has(chapter)) continue;
    seen.add(chapter);
    out.push(chapter);
  }
  return out;
}

export function readingProgressCounts(state: ReadingPlanState = typeof window === "undefined" ? EMPTY_READING_PLAN_STATE : readReadingPlan()): {
  planActive: boolean;
  planDaysDone: number;
  planDaysTotal: number;
  chaptersRead: number;
} {
  const plan = activePlanFromState(state);
  if (!plan) {
    return { planActive: false, planDaysDone: 0, planDaysTotal: 0, chaptersRead: 0 };
  }
  return {
    planActive: true,
    planDaysDone: completedDayNumbers(state, plan).length,
    planDaysTotal: plan.days.length,
    chaptersRead: completedWholeChapters(state, plan).length,
  };
}
