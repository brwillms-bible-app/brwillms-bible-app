/** "Continue listening": where narration stopped mid-chapter/scene, kept on this device only. */
export const LISTEN_RESUME_KEY = "pba.listenResume.v1";
export const LISTEN_RESUME_EVENT = "pba:listen-resume";
/** Ask the player on this page to pick up at the saved spot (dispatched from the bar's Play tap). */
export const LISTEN_RESUME_PLAY_EVENT = "pba:listen-resume-play";

export interface ListenResume {
  /** Page that owns the audio, e.g. /scene/the-pool-of-bethesda or /book/john/6. */
  href: string;
  /** Short name shown in the bar, e.g. "The Pool of Bethesda" or "John 6". */
  label: string;
  /** Seconds into the audio file. */
  time: number;
  at: number;
  dismissed?: boolean;
}

/** Ignore tiny starts and the very end (that counts as finished). */
export function shouldSaveResume(time: number, duration: number, endTime?: number): boolean {
  if (!Number.isFinite(time) || time < 5) return false;
  const end = endTime ?? duration;
  if (Number.isFinite(end) && end > 0 && end - time < 4) return false;
  return true;
}

export function readListenResume(): ListenResume | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LISTEN_RESUME_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<ListenResume>;
    if (typeof v.href !== "string" || !v.href.startsWith("/") || v.href.startsWith("//")) return null;
    if (typeof v.time !== "number" || !Number.isFinite(v.time) || v.time < 0) return null;
    return {
      href: v.href,
      label: typeof v.label === "string" ? v.label : "your reading",
      time: v.time,
      at: typeof v.at === "number" ? v.at : 0,
      dismissed: v.dismissed === true,
    };
  } catch {
    return null;
  }
}

function write(value: ListenResume | null) {
  try {
    if (value) window.localStorage.setItem(LISTEN_RESUME_KEY, JSON.stringify(value));
    else window.localStorage.removeItem(LISTEN_RESUME_KEY);
    window.dispatchEvent(new Event(LISTEN_RESUME_EVENT));
  } catch {
    /* Private mode: the bar simply does not appear. */
  }
}

export function saveListenResume(input: { href: string; label: string; time: number }) {
  if (typeof window === "undefined") return;
  write({ ...input, at: Date.now(), dismissed: false });
}

export function clearListenResume(href?: string) {
  if (typeof window === "undefined") return;
  const cur = readListenResume();
  if (href && cur && cur.href !== href) return;
  write(null);
}

export function dismissListenResume() {
  const cur = readListenResume();
  if (cur) write({ ...cur, dismissed: true });
}

export function formatResumeTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
