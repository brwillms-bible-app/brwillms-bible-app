import { SETTINGS_STORAGE_KEY } from "@/lib/appSettings";
import { COLLECTION_PROGRESS_EVENT, clearCollectionProgress } from "@/lib/collectionProgress";
import { clearLastScene } from "@/lib/continueProgress";
import { LISTENING_EVENT, clearListening } from "@/lib/listeningProgress";
import { REFLECTION_KEY_PREFIX } from "@/lib/reflections";
import { FAVORITES_STORAGE_KEY } from "@/lib/favorites";
import { clearRecentBooks } from "@/lib/recentBooks";
import { READING_PLAN_EVENT } from "@/lib/readingPlans/progress";
import { VOTD_STORAGE_KEY } from "@/lib/verseOfTheDay";

/** Every on-device Emmaus key lives in localStorage under this prefix. No accounts, IndexedDB, or cookies. */
export const PBA_KEY_PREFIX = "pba.";

export const RESET_TOAST_EVENT = "pba:reset-toast";
export const RESET_DIALOG_EVENT = "pba:reset-dialog";

export type ResetToastKind = "soft" | "hard";

export interface ResetToastDetail {
  kind: ResetToastKind;
  message: string;
}

export const SOFT_RESET_MESSAGE =
  "Your progress has been cleared. Settings, favorite verses, and the verse of the day are still saved.";

export const HARD_RESET_MESSAGE = "All saved data has been erased. Emmaus is back to its starting settings.";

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

export function announceResetToast(kind: ResetToastKind): void {
  if (typeof window === "undefined") return;
  const message = kind === "soft" ? SOFT_RESET_MESSAGE : HARD_RESET_MESSAGE;
  window.dispatchEvent(new CustomEvent<ResetToastDetail>(RESET_TOAST_EVENT, { detail: { kind, message } }));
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

export type ResetDialogKind = "soft" | "hard" | null;

export function announceResetDialog(kind: ResetDialogKind): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(RESET_DIALOG_EVENT, { detail: { kind } }));
}
