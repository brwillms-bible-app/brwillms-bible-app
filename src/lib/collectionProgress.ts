"use client";

import { COLLECTION_STORAGE_KEY, unlockSceneIdFor, type CollectionCard } from "@/lib/cards";

export interface CollectionProgress {
  completedSceneIds: string[];
}

export const COLLECTION_PROGRESS_EVENT = "pba:collection-progress";

export function emptyProgress(): CollectionProgress {
  return { completedSceneIds: [] };
}

/** Merge newly earned scene ids into stored progress without dropping earlier ones. */
export function mergeCompletedSceneIds(
  current: readonly string[],
  added: readonly string[],
): string[] {
  const next: string[] = [];
  const seen = new Set<string>();
  for (const id of [...current, ...added]) {
    if (typeof id !== "string" || !id || seen.has(id)) continue;
    seen.add(id);
    next.push(id);
  }
  return next;
}

export function sceneIdsForCards(cards: Array<{ sceneId?: string | null } & Partial<CollectionCard>>): string[] {
  return mergeCompletedSceneIds(
    [],
    cards.map((card) => {
      if (card.type === "promise") return unlockSceneIdFor(card as CollectionCard) ?? card.sceneId ?? "";
      return card.sceneId ?? "";
    }),
  );
}

function notifyProgressChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(COLLECTION_PROGRESS_EVENT));
}

export function parseProgress(raw: unknown): CollectionProgress {
  if (!raw || typeof raw !== "object") return emptyProgress();
  const ids = (raw as { completedSceneIds?: unknown }).completedSceneIds;
  if (!Array.isArray(ids)) return emptyProgress();
  const completedSceneIds = [...new Set(ids.filter((id): id is string => typeof id === "string" && id.length > 0))];
  return { completedSceneIds };
}

export function readCollectionProgress(): CollectionProgress {
  if (typeof window === "undefined") return emptyProgress();
  try {
    const raw = window.localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (!raw) return emptyProgress();
    return parseProgress(JSON.parse(raw));
  } catch {
    return emptyProgress();
  }
}

export function writeCollectionProgress(progress: CollectionProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      COLLECTION_STORAGE_KEY,
      JSON.stringify({ completedSceneIds: progress.completedSceneIds }),
    );
    notifyProgressChange();
  } catch {
    /* Private mode or a full store should not break reading. */
  }
}

export function clearCollectionProgress(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(COLLECTION_STORAGE_KEY);
    notifyProgressChange();
  } catch {
    /* Ignore storage errors. */
  }
}

/** Merge scene ids for earned cards into pba.collection.v1 before the reveal closes. */
export function persistUnlockedCards(cards: Array<{ sceneId?: string | null } & Partial<CollectionCard>>): CollectionProgress {
  const current = readCollectionProgress();
  const next = { completedSceneIds: mergeCompletedSceneIds(current.completedSceneIds, sceneIdsForCards(cards)) };
  writeCollectionProgress(next);
  return next;
}
