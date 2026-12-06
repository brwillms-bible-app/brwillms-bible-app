"use client";

import { COLLECTION_STORAGE_KEY, unlockSceneIdFor, type CollectionCard } from "@/lib/cards";

export interface CollectionProgress {
  completedSceneIds: string[];
  /** Book chapters the reader has finished, keyed as "slug:chapter" (e.g. "ruth:1"). */
  completedChapterKeys: string[];
  /** Overview or close-up map ids the reader has opened. */
  openedMapIds: string[];
  /** Book slugs whose timeline the reader has viewed. */
  viewedTimelineBooks: string[];
}

export const COLLECTION_PROGRESS_EVENT = "pba:collection-progress";

export function emptyProgress(): CollectionProgress {
  return { completedSceneIds: [], completedChapterKeys: [], openedMapIds: [], viewedTimelineBooks: [] };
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

export function chapterProgressKey(slug: string, chapter: number): string {
  return `${slug}:${chapter}`;
}

function notifyProgressChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(COLLECTION_PROGRESS_EVENT));
}

function parseIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return mergeCompletedSceneIds([], raw as string[]);
}

export function parseProgress(raw: unknown): CollectionProgress {
  if (!raw || typeof raw !== "object") return emptyProgress();
  const value = raw as Record<string, unknown>;
  return {
    completedSceneIds: parseIdList(value.completedSceneIds),
    completedChapterKeys: parseIdList(value.completedChapterKeys),
    openedMapIds: parseIdList(value.openedMapIds),
    viewedTimelineBooks: parseIdList(value.viewedTimelineBooks),
  };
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
      JSON.stringify({
        completedSceneIds: progress.completedSceneIds,
        completedChapterKeys: progress.completedChapterKeys,
        openedMapIds: progress.openedMapIds,
        viewedTimelineBooks: progress.viewedTimelineBooks,
      }),
    );
    notifyProgressChange();
  } catch {
    /* Private mode or a full store should not break reading. */
  }
}

function patchProgress(update: (current: CollectionProgress) => CollectionProgress): CollectionProgress {
  const current = readCollectionProgress();
  const next = update(current);
  writeCollectionProgress(next);
  return next;
}

export function recordCompletedChapters(keys: readonly string[]): CollectionProgress {
  return patchProgress((current) => ({
    ...current,
    completedChapterKeys: mergeCompletedSceneIds(current.completedChapterKeys, keys),
  }));
}

export function recordOpenedMaps(ids: readonly string[]): CollectionProgress {
  return patchProgress((current) => ({
    ...current,
    openedMapIds: mergeCompletedSceneIds(current.openedMapIds, ids),
  }));
}

export function recordViewedTimeline(slug: string): CollectionProgress {
  if (!slug) return readCollectionProgress();
  return patchProgress((current) => ({
    ...current,
    viewedTimelineBooks: mergeCompletedSceneIds(current.viewedTimelineBooks, [slug]),
  }));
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
  const next = { ...current, completedSceneIds: mergeCompletedSceneIds(current.completedSceneIds, sceneIdsForCards(cards)) };
  writeCollectionProgress(next);
  return next;
}
