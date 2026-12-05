/**
 * Pure helpers for the chapter reader's "keep my place" and "recover from a stall or drop" behavior.
 * No browser APIs here so the rules are unit-tested; ChapterNarration wires them to the <audio> element.
 */

/** Save the listener's place at least this often while audio plays. */
export const PLACE_SAVE_EVERY_MS = 5000;
/** Show "Buffering…" only if audio is still waiting after this long (a short blip is not worth a flicker). */
export const BUFFERING_SHOW_AFTER_MS = 1200;
/** No playback progress for this long while "playing" counts as a stall, even if the browser fired no event. */
export const STALL_NO_PROGRESS_MS = 8000;
/** Wait before each automatic retry, in order. After the last one the bar asks for a tap. */
export const RETRY_DELAYS_MS: readonly number[] = [1000, 2500, 5000, 10000];
/** How far to back up when resuming after a drop, so the last word is not clipped. */
export const RECOVERY_REWIND_SECONDS = 1;

/** What the play bar shows. "ok" is normal; the rest replace the playing look. */
export type ListenStatus = "ok" | "buffering" | "retrying" | "failed";

export function maxAutoRetries(): number {
  return RETRY_DELAYS_MS.length;
}

/** Delay before automatic retry number `attempt` (0-based), or undefined when automatic retries are used up. */
export function retryDelayMs(attempt: number): number | undefined {
  if (!Number.isInteger(attempt) || attempt < 0) return undefined;
  return RETRY_DELAYS_MS[attempt];
}

/** True when it is time to write the place again: first save, or at least `everyMs` since the last one. */
export function shouldSavePlace(lastSavedAt: number | null, now: number, everyMs: number = PLACE_SAVE_EVERY_MS): boolean {
  if (lastSavedAt === null) return true;
  return now - lastSavedAt >= everyMs;
}

/**
 * Playback that claims to be running but has not moved. `lastProgressAt` is when currentTime last advanced.
 * A paused, finished or seeking element is never a stall.
 */
export function isStalledProgress(input: {
  lastProgressAt: number;
  now: number;
  paused: boolean;
  ended: boolean;
  seeking: boolean;
  thresholdMs?: number;
}): boolean {
  if (input.paused || input.ended || input.seeking) return false;
  return input.now - input.lastProgressAt >= (input.thresholdMs ?? STALL_NO_PROGRESS_MS);
}

/** Where to pick up after a reload: a second before the last known time, never past the end. */
export function recoveryStartSeconds(knownTime: number, duration?: number): number {
  if (!Number.isFinite(knownTime) || knownTime <= 0) return 0;
  let t = Math.max(0, knownTime - RECOVERY_REWIND_SECONDS);
  if (duration !== undefined && Number.isFinite(duration) && duration > 0) t = Math.min(t, Math.max(0, duration - 0.5));
  return t;
}

/** "#v7" for a real verse, "" otherwise. */
export function placeHash(verse: number | undefined | null): string {
  return typeof verse === "number" && Number.isInteger(verse) && verse > 1 ? `#v${verse}` : "";
}

/** The saved listening place for this page, if it belongs here and is worth offering. */
export function savedPlaceForPage(
  resume: { href: string; time: number; dismissed?: boolean } | null,
  pathname: string | undefined,
): { time: number } | null {
  if (!resume || !pathname || resume.dismissed) return null;
  if (resume.href.split("#")[0] !== pathname) return null;
  if (!Number.isFinite(resume.time) || resume.time < 5) return null;
  return { time: resume.time };
}

/**
 * The saved place and the page hash agree when the hash verse is the verse the saved time falls in.
 * (The reader writes #vN while audio plays, so a return through Back carries it.) If they disagree the
 * hash wins: a link such as "Read the rest of Genesis 1" must start at its own verse.
 */
export function savedPlaceMatchesHash(savedVerse: number | undefined, hashVerse: number | undefined): boolean {
  if (hashVerse === undefined) return true;
  return savedVerse !== undefined && savedVerse === hashVerse;
}

/**
 * Chapter verse to carry when a scene page opens: the verse the reader was on in the chapter, if it lies
 * inside the scene being opened. Anything else (an old position, a different chapter) is not carried.
 */
export function carriedVerseForScene(input: {
  previousHref: string | undefined;
  previousVerse: number | undefined;
  previousAt: number | undefined;
  sceneChapterHref: string | null;
  verseInsideScene: (verse: number) => boolean;
  now: number;
  maxAgeMs?: number;
}): number | undefined {
  const { previousHref, previousVerse, previousAt, sceneChapterHref } = input;
  if (!previousHref || !sceneChapterHref || previousVerse === undefined) return undefined;
  if (previousHref.split("#")[0] !== sceneChapterHref.split("#")[0]) return undefined;
  if (previousAt === undefined || input.now - previousAt < 0 || input.now - previousAt > (input.maxAgeMs ?? 10 * 60 * 1000)) return undefined;
  return input.verseInsideScene(previousVerse) ? previousVerse : undefined;
}

/** Fired (window) when the reader's verse changes during playback, so the "View the scene" chip can follow it. */
export const LISTEN_PLACE_EVENT = "pba:listen-place";
