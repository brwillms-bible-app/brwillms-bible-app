export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5] as const;
/** The speeds shown as choices on the chapter reader's play bar. */
export const READER_BAR_SPEEDS = [0.75, 1, 1.25, 1.5] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];
export const PLAYBACK_SPEED_KEY = "pba.playbackSpeed.v1";
export const DEFAULT_PLAYBACK_SPEED: PlaybackSpeed = 1;

export function parsePlaybackSpeed(raw: string | null | undefined): PlaybackSpeed {
  const n = raw == null ? NaN : Number(raw);
  // 2× was removed: Scripture is read at no more than 1.5×. Clamp any faster saved preference.
  if (Number.isFinite(n) && n > 1.5 && n <= 2) return 1.5;
  return (PLAYBACK_SPEEDS as readonly number[]).includes(n) ? (n as PlaybackSpeed) : DEFAULT_PLAYBACK_SPEED;
}

export function nextPlaybackSpeed(current: number): PlaybackSpeed {
  const normalized = current > 1.5 && current <= 2 ? 1.5 : current;
  const i = PLAYBACK_SPEEDS.indexOf(normalized as PlaybackSpeed);
  const idx = i < 0 ? PLAYBACK_SPEEDS.indexOf(DEFAULT_PLAYBACK_SPEED) : i;
  return PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
}

export function formatPlaybackSpeed(speed: number): string {
  const n = parsePlaybackSpeed(String(speed));
  return n === 1 ? "1×" : `${n}×`;
}

/** Accessible name for the speed chip, e.g. "Playback speed, 1 times". */
export function playbackSpeedLabel(speed: number): string {
  const n = parsePlaybackSpeed(String(speed));
  const spoken = n === 1 ? "1" : String(n);
  return `Playback speed, ${spoken} times`;
}

export function readPlaybackSpeed(): PlaybackSpeed {
  if (typeof window === "undefined") return DEFAULT_PLAYBACK_SPEED;
  try {
    const raw = window.localStorage.getItem(PLAYBACK_SPEED_KEY);
    const speed = parsePlaybackSpeed(raw);
    if (raw !== null && Number(raw) > 1.5 && Number(raw) <= 2) {
      window.localStorage.setItem(PLAYBACK_SPEED_KEY, String(speed));
    }
    return speed;
  } catch {
    return DEFAULT_PLAYBACK_SPEED;
  }
}

export function writePlaybackSpeed(speed: PlaybackSpeed): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAYBACK_SPEED_KEY, String(speed));
  } catch {
    /* Private mode or quota. */
  }
}
