import { SETTINGS_STORAGE_KEY } from "@/lib/appSettings";
import { FAVORITES_STORAGE_KEY } from "@/lib/favorites";
import { clearRecentBooks } from "@/lib/recentBooks";

// Storage keys and events, repeated here (not imported) so the header Settings menu, which is on every
// page, does not pull the card, book, listening and verse-of-the-day data into the shared layout bundle.
// Each must stay equal to the constant in its home module (checked by tests/layout-data-free.test.ts).
const COLLECTION_STORAGE_KEY = "pba.collection.v1";
const COLLECTION_PROGRESS_EVENT = "pba:collection-progress";
const LAST_SCENE_STORAGE_KEY = "pba.lastScene.v1";
const LAST_SCENE_EVENT = "pba:last-scene";
const LISTENING_STORAGE_KEY = "pba.listening.v1";
const LISTENING_EVENT = "pba:listening";
const READING_PLAN_EVENT = "pba:reading-plan";
const VOTD_STORAGE_KEY = "pba.votd.v1";
const REFLECTION_KEY_PREFIX = "pba.reflection.v1.";

/** Same as clearCollectionProgress() in lib/collectionProgress.ts. */
function clearCollectionProgress(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(COLLECTION_STORAGE_KEY);
    window.dispatchEvent(new Event(COLLECTION_PROGRESS_EVENT));
  } catch {
    /* Ignore storage errors. */
  }
}

/** Same as clearLastScene() in lib/continueProgress.ts. */
function clearLastScene(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LAST_SCENE_STORAGE_KEY);
    window.dispatchEvent(new Event(LAST_SCENE_EVENT));
  } catch {
    /* Private mode or a full store should not break the page. */
  }
}

/** Same as clearListening() in lib/listeningProgress.ts. */
function clearListening(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LISTENING_STORAGE_KEY);
    window.dispatchEvent(new Event(LISTENING_EVENT));
  } catch {
    /* Ignore storage errors. */
  }
}

/** Every on-device Emmaus key lives in localStorage under this prefix. No accounts, IndexedDB, or cookies. */
export const PBA_KEY_PREFIX = "pba.";






function storage(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Every localStorage key that belongs to Emmaus (pba.*). */
export function listPbaKeys(): string[] {
  const store = storage();
  if (!store) return [];
  const keys: string[] = [];
  for (let i = 0; i < store.length; i += 1) {
    const key = store.key(i);
    if (key && key.startsWith(PBA_KEY_PREFIX)) keys.push(key);
  }
  return keys.sort();
}

export function isSettingsKey(key: string): boolean {
  return key === SETTINGS_STORAGE_KEY;
}

/** Keys a soft reset keeps: settings, the verse-of-the-day date, and favorite verse pointers. */
export const SOFT_RESET_KEEP_KEYS = [SETTINGS_STORAGE_KEY, VOTD_STORAGE_KEY, FAVORITES_STORAGE_KEY] as const;

export function isKeptOnSoftReset(key: string): boolean {
  return (SOFT_RESET_KEEP_KEYS as readonly string[]).includes(key);
}

/** Progress keys: pba.* except the keys a soft reset is meant to keep. */
export function isProgressKey(key: string): boolean {
  return key.startsWith(PBA_KEY_PREFIX) && !isKeptOnSoftReset(key);
}

function removeKeys(keys: string[]): string[] {
  const store = storage();
  const cleared: string[] = [];
  if (!store) return cleared;
  for (const key of keys) {
    store.removeItem(key);
    cleared.push(key);
  }
  return cleared;
}

function notifyProgressCleared(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(COLLECTION_PROGRESS_EVENT));
  window.dispatchEvent(new Event(LISTENING_EVENT));
  window.dispatchEvent(new Event(READING_PLAN_EVENT));
}


/**
 * Soft reset: clear scene progress, cards, reflections, listening, last scene,
 * recent books, and any other pba.* progress keys. Keeps settings, verse-of-the-day date,
 * and favorite verse pointers.
 */
export function softResetProgress(): { cleared: string[]; kept: string[] } {
  const keys = listPbaKeys();
  const kept = keys.filter(isKeptOnSoftReset);
  const toClear = keys.filter(isProgressKey);
  // Prefer the dedicated clear functions so their events fire even if a key was already empty.
  clearCollectionProgress();
  clearLastScene();
  clearListening();
  clearRecentBooks();
  const cleared = removeKeys(toClear);
  notifyProgressCleared();
  return { cleared, kept };
}

/**
 * Hard reset: clear every pba.* key, including settings, then the caller should
 * reload so the app returns to default translation, type size, and day theme.
 */
export function hardResetAll(): { cleared: string[] } {
  const cleared = removeKeys(listPbaKeys());
  notifyProgressCleared();
  if (typeof document !== "undefined") {
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-scripture-size");
  }
  return { cleared };
}

export const SOFT_RESET_CLEARS_EXAMPLES = [
  "pba.collection.v1",
  "pba.lastScene.v1",
  "pba.listening.v1",
  "pba.recentBooks.v1",
  "pba.readingPlan.v1",
  `${REFLECTION_KEY_PREFIX}garden-of-eden`,
] as const;

export {
  RESET_TOAST_EVENT,
  RESET_DIALOG_EVENT,
  SOFT_RESET_MESSAGE,
  HARD_RESET_MESSAGE,
  announceResetToast,
  announceResetDialog,
} from "@/lib/settingsEvents";
export type { ResetToastKind, ResetToastDetail, ResetDialogKind } from "@/lib/settingsEvents";
