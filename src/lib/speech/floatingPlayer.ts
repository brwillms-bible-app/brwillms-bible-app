/**
 * Shared state for the floating play/pause control.
 *
 * Every page player (chapter narration, scene narration, map and journey descriptions) registers here and keeps
 * using its own <audio> element and its own play/pause logic. This module only mirrors a small snapshot of that
 * state (playing or not, how far along, status) and forwards the control's taps back to the player's own toggle,
 * so there is never a second audio element and recovery, resume and wake-lock behaviour stay in one place.
 */
import type { ListenStatus } from "@/lib/speech/listenRecovery";

export interface FloatingSourceState {
  /** Short name shown on the control, e.g. "Luke 15". */
  label: string;
  playing: boolean;
  /** True from the first play until the recording ends or is unloaded (so nothing shows before the first play). */
  hasPlayed: boolean;
  /** Element currentTime and duration in seconds. */
  time: number;
  duration: number;
  /** Scenes that play a slice of a longer file: fractions of the file's duration. */
  clip?: { startRatio: number; endRatio: number };
  status: ListenStatus;
}

export interface FloatingSource extends FloatingSourceState {
  id: string;
  /** The player's own play/pause, so its recovery and resume logic runs. */
  toggle: () => void;
  /** The player's own controls on the page. The floating control shows only once none of them are on screen. */
  anchors: () => HTMLElement[];
}

export interface FloatingSnapshot {
  id: string;
  label: string;
  playing: boolean;
  status: ListenStatus;
  /** 0..1 through the recording (or the clip). */
  progress: number;
  /** Whole seconds elapsed and total. total is 0 while the length is unknown. */
  elapsed: number;
  total: number;
}

const sources = new Map<string, FloatingSource>();
const listeners = new Set<() => void>();
let lastPlayedId: string | undefined;
let snapshot: FloatingSnapshot | null = null;

/** Position inside the recording (or its clip), as whole seconds and a 0..1 fraction. */
export function clipPosition(state: Pick<FloatingSourceState, "time" | "duration" | "clip">): {
  elapsed: number;
  total: number;
  progress: number;
} {
  const duration = Number.isFinite(state.duration) && state.duration > 0 ? state.duration : 0;
  const time = Number.isFinite(state.time) && state.time > 0 ? state.time : 0;
  const startRatio = state.clip?.startRatio ?? 0;
  const endRatio = state.clip?.endRatio ?? 1;
  const start = duration * startRatio;
  const end = duration * endRatio;
  const total = Math.max(0, end - start);
  const elapsed = Math.min(total || Number.POSITIVE_INFINITY, Math.max(0, time - start));
  const progress = total > 0 ? Math.min(1, elapsed / total) : 0;
  return { elapsed, total, progress };
}

/** m:ss (or h:mm:ss) for whole seconds. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** Playing, or paused part-way through (also a failed or reconnecting play): never before first play, never after the end. */
export function isEligible(state: FloatingSourceState): boolean {
  if (state.playing) return true;
  if (!state.hasPlayed) return false;
  const { elapsed, total } = clipPosition(state);
  if (state.status === "ok" && total > 0 && elapsed >= total - 0.25) return false;
  return true;
}

/** The source the control follows: whatever is playing now, else the last one that played and is paused part-way. */
export function pickActive(all: Iterable<FloatingSource>, lastId: string | undefined): FloatingSource | undefined {
  const list = [...all];
  const playing = list.filter((s) => s.playing);
  if (playing.length) return playing.find((s) => s.id === lastId) ?? playing[playing.length - 1];
  const last = list.find((s) => s.id === lastId);
  return last && isEligible(last) ? last : undefined;
}

function toSnapshot(source: FloatingSource): FloatingSnapshot {
  const pos = clipPosition(source);
  return {
    id: source.id,
    label: source.label,
    playing: source.playing,
    status: source.status,
    // Rounded so the ring does not re-render the control on every timeupdate.
    progress: Math.round(pos.progress * 200) / 200,
    elapsed: Math.floor(pos.elapsed),
    total: Math.floor(pos.total),
  };
}

function same(a: FloatingSnapshot | null, b: FloatingSnapshot | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.label === b.label &&
    a.playing === b.playing &&
    a.status === b.status &&
    a.progress === b.progress &&
    a.elapsed === b.elapsed &&
    a.total === b.total
  );
}

function recompute(): void {
  const active = pickActive(sources.values(), lastPlayedId);
  const next = active && isEligible(active) ? toSnapshot(active) : null;
  if (same(snapshot, next)) return;
  snapshot = next;
  for (const listener of [...listeners]) listener();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): FloatingSnapshot | null {
  return snapshot;
}

export function getServerSnapshot(): FloatingSnapshot | null {
  return null;
}

/** Register a player. Returns update (merge new state) and unregister. */
export function registerSource(source: FloatingSource): {
  update: (patch: Partial<FloatingSourceState>) => void;
  unregister: () => void;
} {
  sources.set(source.id, source);
  recompute();
  return {
    update(patch) {
      const current = sources.get(source.id);
      if (!current) return;
      Object.assign(current, patch);
      if (current.playing) lastPlayedId = current.id;
      recompute();
    },
    unregister() {
      if (sources.get(source.id) === source) sources.delete(source.id);
      if (lastPlayedId === source.id) lastPlayedId = undefined;
      recompute();
    },
  };
}

export function activeSource(): FloatingSource | undefined {
  const active = pickActive(sources.values(), lastPlayedId);
  return active && isEligible(active) ? active : undefined;
}

/** Tap on the floating play/pause: the player's own toggle. */
export function toggleActive(): void {
  activeSource()?.toggle();
}

/** The active player's controls that are actually laid out on the page right now. */
export function activeAnchors(): HTMLElement[] {
  const source = activeSource();
  if (!source) return [];
  return source.anchors().filter((el) => el.isConnected && el.getBoundingClientRect().height > 0);
}

/** Tap on the label: scroll back to the player's own controls and put keyboard focus on its button. */
export function jumpToActive(behavior: ScrollBehavior = "smooth"): void {
  const [anchor] = activeAnchors();
  if (!anchor) return;
  anchor.scrollIntoView({ behavior, block: "center" });
  const button = anchor.matches("button, audio") ? anchor : anchor.querySelector<HTMLElement>("button, audio");
  button?.focus({ preventScroll: true });
}

/** Test helper. */
export function resetFloatingPlayer(): void {
  sources.clear();
  lastPlayedId = undefined;
  snapshot = null;
  listeners.clear();
}
