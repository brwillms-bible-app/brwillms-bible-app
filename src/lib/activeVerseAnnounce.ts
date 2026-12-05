/** Minimum time between screen-reader updates of the current verse reference. */
export const ACTIVE_VERSE_ANNOUNCE_MS = 800;

/** Short reference only — never the verse text. */
export function activeVerseLabel(prefix: string | undefined, verse: number): string {
  if (verse <= 0) return "";
  const book = prefix?.trim();
  return book ? `${book}:${verse}` : `Verse ${verse}`;
}

/** Delay before announcing, so rapid verse changes collapse to the latest reference. */
export function verseAnnounceDelay(lastAnnouncedAt: number, now: number, delayMs = ACTIVE_VERSE_ANNOUNCE_MS): number {
  if (lastAnnouncedAt <= 0) return 0;
  return Math.max(0, lastAnnouncedAt + delayMs - now);
}
