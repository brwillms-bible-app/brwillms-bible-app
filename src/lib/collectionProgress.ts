"use client";

import { unlockSceneIdFor, type CollectionCard } from "@/lib/cards";
import {
  mergeCompletedSceneIds,
  readCollectionProgress,
  writeCollectionProgress,
  type CollectionProgress,
} from "@/lib/collectionProgressStore";

export {
  COLLECTION_PROGRESS_EVENT,
  COLLECTION_STORAGE_KEY,
  chapterProgressKey,
  clearCollectionProgress,
  emptyProgress,
  mergeCompletedSceneIds,
  parseProgress,
  readCollectionProgress,
  recordCompletedChapters,
  recordOpenedMaps,
  recordViewedTimeline,
  writeCollectionProgress,
} from "@/lib/collectionProgressStore";
export type { CollectionProgress } from "@/lib/collectionProgressStore";

export function sceneIdsForCards(cards: Array<{ sceneId?: string | null } & Partial<CollectionCard>>): string[] {
  return mergeCompletedSceneIds(
    [],
    cards.map((card) => {
      if (card.type === "promise") return unlockSceneIdFor(card as CollectionCard) ?? card.sceneId ?? "";
      return card.sceneId ?? "";
    }),
  );
}

/** Merge scene ids for earned cards into pba.collection.v1 before the reveal closes. */
export function persistUnlockedCards(cards: Array<{ sceneId?: string | null } & Partial<CollectionCard>>): CollectionProgress {
  const current = readCollectionProgress();
  const next = { ...current, completedSceneIds: mergeCompletedSceneIds(current.completedSceneIds, sceneIdsForCards(cards)) };
  writeCollectionProgress(next);
  return next;
}
