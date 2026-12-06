/**
 * Book landing page ("Listen, Learn, Look"), the approved Ruth template (Dec 5, 2026).
 * Only books listed in LANDING_BOOK_SLUGS use it; every other book keeps its current page
 * until Barry gives a separate go-ahead for that book.
 */
import { resumeHref, type LastScene } from "@/lib/continueProgress";
import { isBeforeLocked, type TriviaBookRecord } from "@/lib/trivia";

export const LANDING_BOOK_SLUGS: readonly string[] = ["ruth"];

export function hasLandingPage(slug: string | null | undefined): boolean {
  return Boolean(slug && LANDING_BOOK_SLUGS.includes(slug));
}

/** Compact orientation rows under the art. Our own words, not Scripture. */
export interface LandingOrientation {
  author: string;
  setIn: string;
}

const ORIENTATION: Record<string, LandingOrientation> = {
  ruth: { author: "Unknown", setIn: "The days of the judges" },
};

export function landingOrientation(slug: string): LandingOrientation | undefined {
  return ORIENTATION[slug];
}

/* ------------------------------------------------------------------ Read / Continue */

export interface BookContinueTarget {
  chapter: number;
  href: string;
}

/**
 * The reader's saved place inside this book (from the shared pba.lastScene.v1 position), or null.
 * A saved scene in the book maps to its chapter, the same way Home's Continue resumes.
 */
export function bookContinueTarget(slug: string, last: LastScene | null | undefined): BookContinueTarget | null {
  if (!last) return null;
  const href = resumeHref(last);
  if (!href) return null;
  const match = href.split("#")[0].split("?")[0].match(/^\/(?:book|read)\/([A-Za-z0-9_-]+)\/(\d+)$/);
  if (!match || match[1] !== slug) return null;
  const chapter = Number(match[2]);
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  return { chapter, href };
}

export function readButton(
  slug: string,
  bookName: string,
  target: BookContinueTarget | null,
): { label: string; href: string; kind: "read" | "continue" } {
  if (target) return { kind: "continue", label: `Continue in ${bookName} ${target.chapter}`, href: target.href };
  return { kind: "read", label: `Read ${bookName}`, href: `/book/${slug}/1` };
}

/* ------------------------------------------------------------------ Doors */

export const LISTEN_COMING_LABEL = "Listen — narration coming";
export const LISTEN_COMING_SR =
  "Listen, narration not recorded yet. Opens a short explanation.";

export function listenComingNote(bookName: string): string {
  return `Narration for ${bookName} isn’t recorded yet. Every chapter is open to read now, and this door will play the recording once it exists.`;
}

export interface LearnDoor {
  kind: "none" | "fresh" | "taken";
  title: string;
  detail: string;
  /** Plain-word action shown on the door; never a padlock. */
  action?: string;
  href?: string;
}

/**
 * Learn door text. With no quiz built it says so honestly and links nowhere.
 * Once the before-reading quiz is taken it says "already taken" and offers Retake in words.
 */
export function learnDoor(
  slug: string,
  bookName: string,
  quiz: { total: number } | null,
  record: TriviaBookRecord | undefined,
): LearnDoor {
  if (!quiz) {
    return { kind: "none", title: `${bookName} quiz coming`, detail: "Not written yet. Reading is open now." };
  }
  const href = `/trivia/${slug}`;
  if (!isBeforeLocked(record)) {
    return {
      kind: "fresh",
      title: `The ${bookName} quiz`,
      detail: `${quiz.total} questions · before and after reading`,
      action: "Take the quiz",
      href,
    };
  }
  const before = record?.before
    ? `Before-reading quiz already taken (${record.before.score} of ${record.before.total}).`
    : "Before-reading quiz already taken.";
  const best = record?.after ? ` Best after reading: ${record.after.best.score} of ${record.after.best.total}.` : "";
  return {
    kind: "taken",
    title: `The ${bookName} quiz`,
    detail: `${before}${best}`,
    action: "Retake",
    href,
  };
}

/* ------------------------------------------------------------------ Checklist marks */

/** "open" is the quiet available mark; "done" (a check) only when something was actually visited or finished. */
export type ChecklistMark = "open" | "done";

export function countMark(done: number, total: number): ChecklistMark {
  return total > 0 && done >= total ? "done" : "open";
}

/** Visible header mark for an "In this book" group: a count, or a check once finished. */
export interface GroupProgressView {
  done: number;
  total: number;
  complete: boolean;
  /** Short visible count such as "3/4" or "0/1". Hidden when complete. */
  countText: string;
  /** Accessible label, e.g. "2 of 4 chapters finished" or "Quiz taken". */
  label: string;
}

export function groupProgress(done: number, total: number, incompleteLabel: string, finishedLabel: string): GroupProgressView {
  const complete = total > 0 && done >= total;
  return {
    done,
    total,
    complete,
    countText: `${Math.max(0, done)}/${Math.max(0, total)}`,
    label: complete ? finishedLabel : incompleteLabel,
  };
}

export function finishedChapterCount(keys: readonly string[], slug: string, chapters: readonly number[]): number {
  const set = new Set(keys);
  return chapters.filter((n) => set.has(`${slug}:${n}`)).length;
}

export function openedMapCount(opened: readonly string[], mapIds: readonly string[]): number {
  const set = new Set(opened);
  return mapIds.filter((id) => set.has(id)).length;
}

/** Hash targets that open a checklist group (old book-page anchors keep working). */
export const LANDING_HASH_GROUPS: Readonly<Record<string, string>> = {
  look: "scenes",
  "story-grid": "scenes",
  scenes: "scenes",
  chapters: "chapters",
  people: "people",
  "hub-cast": "people",
  maps: "maps",
  "hub-map": "maps",
  media: "maps",
  timeline: "timeline",
  quiz: "quiz",
};

export function groupForHash(hash: string): string | undefined {
  const key = hash.replace(/^#/, "");
  return LANDING_HASH_GROUPS[key];
}
