/** Tracks whether verse or journey narration is currently audible, so ambient beds can duck. */

export const NARRATION_ACTIVITY_EVENT = "pba:narration-activity";

export type NarrationActivitySource = "verses" | "journey" | "passage";

const playing = new Set<NarrationActivitySource>();

function emit(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(NARRATION_ACTIVITY_EVENT));
}

export function setNarrationPlaying(source: NarrationActivitySource, isPlaying: boolean): void {
  const before = playing.size;
  if (isPlaying) playing.add(source);
  else playing.delete(source);
  if (playing.size !== before) emit();
}

export function isNarrationPlaying(): boolean {
  return playing.size > 0;
}

export function onNarrationActivity(callback: (playing: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback(isNarrationPlaying());
  window.addEventListener(NARRATION_ACTIVITY_EVENT, handler);
  return () => window.removeEventListener(NARRATION_ACTIVITY_EVENT, handler);
}

/**
 * Run `present` now if narration is idle, or once it stops, so a card award
 * cannot cover a verse that is still being read. Returns a cancel function.
 */
export function deferUntilNarrationIdle(present: () => void): () => void {
  if (!isNarrationPlaying()) {
    present();
    return () => {};
  }
  if (typeof window === "undefined") return () => {};
  let cancelled = false;
  const unsub = onNarrationActivity((playing) => {
    if (cancelled || playing) return;
    cancelled = true;
    unsub();
    present();
  });
  return () => {
    cancelled = true;
    unsub();
  };
}
