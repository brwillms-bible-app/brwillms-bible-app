import { V1_SCENE_IDS } from "@/lib/v1Scope";

/**
 * Narration listening history, kept on this device only.
 * Shape: { scenes: { [sceneId or "chapter:genesis-N"]: { seconds, completed, at } } }.
 * Written by useListeningTracker from the scene audio players; read by the home dashboard.
 */
export const LISTENING_STORAGE_KEY = "pba.listening.v1";
export const LISTENING_EVENT = "pba:listening";

export interface SceneListening {
  seconds: number;
  completed: boolean;
  at: number;
}

export interface ListeningProgress {
  scenes: Record<string, SceneListening>;
}

export interface ListeningSummary {
  /** v1 scenes with any narration played. */
  scenesHeard: number;
  /** v1 scenes whose narration played to the end. */
  scenesCompleted: number;
  totalSeconds: number;
  /** Whole minutes, rounded; 0 when nothing has played. */
  minutes: number;
}

export function emptyListening(): ListeningProgress {
  return { scenes: {} };
}

export function parseListening(raw: unknown): ListeningProgress {
  if (!raw || typeof raw !== "object") return emptyListening();
  const scenes = (raw as { scenes?: unknown }).scenes;
  if (!scenes || typeof scenes !== "object" || Array.isArray(scenes)) return emptyListening();
  const out: Record<string, SceneListening> = {};
  for (const [id, value] of Object.entries(scenes as Record<string, unknown>)) {
    if (!id || !value || typeof value !== "object") continue;
    const v = value as Record<string, unknown>;
    const seconds = typeof v.seconds === "number" && Number.isFinite(v.seconds) && v.seconds > 0 ? v.seconds : 0;
    const completed = v.completed === true;
    const at = typeof v.at === "number" && Number.isFinite(v.at) ? v.at : 0;
    if (seconds === 0 && !completed) continue;
    out[id] = { seconds, completed, at };
  }
  return { scenes: out };
}

/** Pure merge: add listened seconds (and optionally mark complete) for one scene. */
export function addListening(
  current: ListeningProgress,
  sceneId: string,
  seconds: number,
  completed = false,
  at: number = Date.now(),
): ListeningProgress {
  if (!sceneId) return current;
  const add = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  if (add === 0 && !completed) return current;
  const prev = current.scenes[sceneId];
  return {
    scenes: {
      ...current.scenes,
      [sceneId]: {
        seconds: Math.round(((prev?.seconds ?? 0) + add) * 10) / 10,
        completed: Boolean(prev?.completed || completed),
        at,
      },
    },
  };
}

export function summarizeListening(progress: ListeningProgress): ListeningSummary {
  let scenesHeard = 0;
  let scenesCompleted = 0;
  let totalSeconds = 0;
  const v1 = new Set<string>(V1_SCENE_IDS);
  for (const [id, entry] of Object.entries(progress.scenes)) {
    // Minutes count every recording (scenes and "chapter:genesis-N" readings);
    // scenes heard counts v1 scenes only.
    totalSeconds += entry.seconds;
    if (!v1.has(id)) continue;
    scenesHeard += 1;
    if (entry.completed) scenesCompleted += 1;
  }
  return { scenesHeard, scenesCompleted, totalSeconds, minutes: Math.round(totalSeconds / 60) };
}

export function readListening(): ListeningProgress {
  if (typeof window === "undefined") return emptyListening();
  try {
    const raw = window.localStorage.getItem(LISTENING_STORAGE_KEY);
    if (!raw) return emptyListening();
    return parseListening(JSON.parse(raw));
  } catch {
    return emptyListening();
  }
}

export function recordListening(sceneId: string, seconds: number, completed = false): ListeningProgress {
  const next = addListening(readListening(), sceneId, seconds, completed);
  if (typeof window === "undefined") return next;
  try {
    window.localStorage.setItem(LISTENING_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(LISTENING_EVENT));
  } catch {
    /* Private mode or a full store should not break playback. */
  }
  return next;
}

export function clearListening(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LISTENING_STORAGE_KEY);
    window.dispatchEvent(new Event(LISTENING_EVENT));
  } catch {
    /* Ignore storage errors. */
  }
}
