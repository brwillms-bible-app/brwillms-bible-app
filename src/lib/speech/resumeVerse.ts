import type { VerseTiming } from "@/lib/speech/sync";

/**
 * The resume verse for the chapter reader's inline "Listen from verse N" bar.
 * It comes only from a #vN hash (for example "Read the rest of Genesis 1" -> /book/genesis/1#v6).
 * No hash, a bad hash, verse 1 (the chapter start, where the top Listen button already is),
 * or a verse that is not on the page all mean: no bar.
 */
export function resumeVerseFromHash(hash: string, verseNumbers: readonly number[]): number | undefined {
  const match = /^#v(\d+)$/.exec(hash);
  if (!match) return undefined;
  const verse = Number(match[1]);
  if (!Number.isInteger(verse) || verse <= 1) return undefined;
  return verseNumbers.includes(verse) ? verse : undefined;
}

/** Start time (seconds, in the measured-timing clock) of a verse, or undefined when unknown. */
export function verseStartSeconds(timings: readonly VerseTiming[], verse: number): number | undefined {
  const row = timings.find((t) => t.number === verse);
  return row && Number.isFinite(row.start) && row.start >= 0 ? row.start : undefined;
}

/**
 * Measured timings come from the source clips; the saved file can differ by a little.
 * Stretch a base start time to the real file duration, the same way the read-along does.
 */
export function scaledSeekSeconds(baseStart: number, baseTotal: number, actualDuration: number): number {
  if (!(baseTotal > 0) || !(actualDuration > 0) || !Number.isFinite(actualDuration)) return baseStart;
  return baseStart * (actualDuration / baseTotal);
}
