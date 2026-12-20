export type ReadingTrack = "ot" | "nt" | "psalm" | "proverb";

export type PlanCategory = "bible-in-a-year" | "targeted" | "self-paced";

/** One scripture unit in a day's reading (a chapter, or a specific scene). */
export interface ReadingPassage {
  book: string;
  chapter: number;
  /** Optional verse range, inclusive, for short readings. */
  startVerse?: number;
  endVerse?: number;
  /** Display label, e.g. "John 1" or "Psalm 23". */
  label: string;
  /** Prefer this scene when the passage is opened. */
  sceneId?: string;
  /** Optional daily reading track for blended plans. */
  track?: ReadingTrack;
  /** Optional disambiguator when a chapter repeats on another day (e.g. cycled Proverbs/Psalms). */
  slotKey?: string;
}

export interface ReadingDay {
  day: number;
  /** Short title shown on the home card, e.g. "John 1" or "Creation". */
  title: string;
  /** Optional longer line, e.g. a group of Genesis scenes. */
  summary?: string;
  passages: ReadingPassage[];
  /** Optional short side reading (a psalm or proverb) on the Start with John path. */
  side?: ReadingPassage;
  /** When this day finishes a book on a book-order path, the book just completed. */
  completesBook?: string;
  /** The next book on that path, offered gently after completesBook. */
  nextBook?: string;
}

export interface PlanBookStep {
  /** Name shown in the path list. */
  name: string;
  /** true when this step is woven alongside other books, not a block in sequence. */
  woven?: boolean;
  note?: string;
}

export interface ReadingPlan {
  id: string;
  title: string;
  /** One-line description shown in the plan list. */
  description: string;
  /** Quiet length label, e.g. "365 days" or "One chapter a day, starting with John". */
  lengthLabel: string;
  /** Category grouping on /plans. */
  category?: PlanCategory;
  /** True for multi-track daily blends (e.g. OT + NT + Psalm + Proverb). */
  blended?: boolean;
  /** All Scripture reading plans are free. */
  tier?: "free";
  days: ReadingDay[];
  /** Ordered path for plans that walk book by book. */
  path?: PlanBookStep[];
}

export type ReadingPath = "plan" | "explore";

export interface ReadingPlanState {
  version: 1;
  /** null until the first-visit choice is made or skipped. */
  path: ReadingPath | null;
  planId: string | null;
  /** Local calendar date (YYYY-MM-DD) the current plan was started. */
  startedOn: string | null;
  /** Day numbers marked done, keyed by plan id. Kept so older saved progress can be migrated. */
  completedByPlan: Record<string, number[]>;
  /** Completed reading units, keyed by plan id (see passageKey). Progress is tracked by chapter. */
  completedChaptersByPlan: Record<string, string[]>;
}

export type TodayKind = "hidden" | "choose" | "today" | "keep-reading" | "finished";

export interface TodayReading {
  kind: TodayKind;
  plan: ReadingPlan | null;
  day: ReadingDay | null;
  dayNumber: number | null;
  completedCount: number;
  total: number;
  /** True when the offered day is already marked done. */
  done: boolean;
  /** After finishing a book on the Start with John path, the next book to offer. */
  nextBook?: string;
  completedBook?: string;
  /** Quiet finish projection, when there is still reading left. */
  projection?: PlanProjection;
}

export interface PlanProjection {
  daysToGo: number;
  finishOn: string;
  /** Friendly line, e.g. "At your pace, about 240 days to go · around July 29, 2027". */
  label: string;
  /** True when the estimate used the plan's own pace (fewer than 3 days of history). */
  usedDefaultPace: boolean;
}
