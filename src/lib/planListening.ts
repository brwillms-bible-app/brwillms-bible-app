import type { ListeningProgress } from "@/lib/listeningProgress";
import type { ReadingPassage } from "@/lib/readingPlans/types";

/**
 * Listening progress for the Reading plans page (Barry, Dec 20, 2026): each plan card shows how much of it
 * was listened through on this device, and finished plans move below the unfinished ones.
 */

export interface PlanListenProgress {
  listened: number;
  total: number;
  completed: boolean;
}

/** Listening-history key for a chapter narration, matching ChapterNarration's tracker. */
export function chapterListeningKey(book: string, chapter: number): string {
  return `chapter:${book.toLowerCase()}-${chapter}`;
}

function heard(progress: ListeningProgress | null | undefined, keys: readonly string[]): boolean {
  if (!progress) return false;
  return keys.some((key) => progress.scenes[key]?.completed === true);
}

/** A passage counts as listened when its scene narration, or its whole chapter narration, played to the end. */
export function passageListened(progress: ListeningProgress | null | undefined, passage: ReadingPassage): boolean {
  const keys = passage.sceneId
    ? [passage.sceneId, chapterListeningKey(passage.book, passage.chapter)]
    : [chapterListeningKey(passage.book, passage.chapter)];
  return heard(progress, keys);
}

/** Meet Jesus: how many of its seven scenes were listened through. */
export function meetJesusListenProgress(
  progress: ListeningProgress | null | undefined,
  sceneIds: readonly string[],
): PlanListenProgress {
  const listened = sceneIds.filter((id) => heard(progress, [id])).length;
  return { listened, total: sceneIds.length, completed: sceneIds.length > 0 && listened === sceneIds.length };
}

/**
 * A reading plan: days listened through (every passage of the day heard to the end) or days marked done,
 * whichever is further along. Completed when every day is covered.
 */
export function planListenProgress(
  progress: ListeningProgress | null | undefined,
  days: readonly { day: number; passages: readonly ReadingPassage[] }[],
  markedDoneDays: readonly number[] = [],
): PlanListenProgress {
  const marked = new Set(markedDoneDays);
  let listened = 0;
  let done = 0;
  for (const day of days) {
    const heardDay = day.passages.length > 0 && day.passages.every((passage) => passageListened(progress, passage));
    if (heardDay) listened += 1;
    if (heardDay || marked.has(day.day)) done += 1;
  }
  return { listened: done, total: days.length, completed: days.length > 0 && done === days.length };
}

/** Stable split: unfinished plans keep their default order, completed plans follow (default order kept within each). */
export function orderPlansByCompletion<T extends { completed: boolean }>(items: readonly T[]): { open: T[]; done: T[] } {
  return {
    open: items.filter((item) => !item.completed),
    done: items.filter((item) => item.completed),
  };
}
