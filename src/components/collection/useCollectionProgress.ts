"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  DEMO_UNLOCK_SOME_SCENE_IDS,
  completeScene as completeScenePure,
  type CollectionCard,
} from "@/lib/cards";
import {
  COLLECTION_PROGRESS_EVENT,
  clearCollectionProgress,
  emptyProgress,
  mergeCompletedSceneIds,
  readCollectionProgress,
  writeCollectionProgress,
  type CollectionProgress,
} from "@/lib/collectionProgressStore";
import { parseUnlockRevealDemo } from "@/lib/unlockReveal";

function sameIds(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((id, index) => id === b[index]);
}

function sameProgress(a: CollectionProgress, b: CollectionProgress): boolean {
  return (
    sameIds(a.completedSceneIds, b.completedSceneIds) &&
    sameIds(a.completedChapterKeys, b.completedChapterKeys) &&
    sameIds(a.openedMapIds, b.openedMapIds) &&
    sameIds(a.viewedTimelineBooks, b.viewedTimelineBooks)
  );
}

function applyUnlockSome(current: CollectionProgress): CollectionProgress {
  return { ...current, completedSceneIds: mergeCompletedSceneIds(current.completedSceneIds, DEMO_UNLOCK_SOME_SCENE_IDS) };
}

export function useCollectionProgress(bookId: string) {
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo");
  const revealDemo = parseUnlockRevealDemo(searchParams);
  const [progress, setProgress] = useState<CollectionProgress>(emptyProgress());
  const [ready, setReady] = useState(false);

  const refresh = useCallback((mergeUnlockSome = false) => {
    let next = readCollectionProgress();
    if (mergeUnlockSome && demo === "unlock-some") {
      const merged = applyUnlockSome(next);
      if (!sameProgress(merged, next)) {
        writeCollectionProgress(merged);
      }
      next = merged;
    }
    setProgress((prev) => (sameProgress(prev, next) ? prev : next));
    return next;
  }, [demo]);

  useEffect(() => {
    refresh(true);
    setReady(true);
  }, [refresh]);

  useEffect(() => {
    const onRefresh = () => refresh(false);
    const onVisibility = () => {
      if (document.visibilityState === "visible") onRefresh();
    };
    window.addEventListener("storage", onRefresh);
    window.addEventListener("focus", onRefresh);
    window.addEventListener("pageshow", onRefresh);
    window.addEventListener(COLLECTION_PROGRESS_EVENT, onRefresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("storage", onRefresh);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("pageshow", onRefresh);
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, onRefresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  const complete = useCallback(
    (sceneId: string): CollectionCard[] => {
      const current = readCollectionProgress();
      const result = completeScenePure(current.completedSceneIds, sceneId, bookId);
      const next = { ...current, completedSceneIds: result.completedSceneIds };
      setProgress(next);
      writeCollectionProgress(next);
      return result.newlyUnlocked;
    },
    [bookId],
  );

  const recordCompletedScenes = useCallback((sceneIds: readonly string[]) => {
    const current = readCollectionProgress();
    const next = { ...current, completedSceneIds: mergeCompletedSceneIds(current.completedSceneIds, sceneIds) };
    setProgress(next);
    writeCollectionProgress(next);
    return next;
  }, []);

  const reset = useCallback(() => {
    clearCollectionProgress();
    const next = emptyProgress();
    setProgress(next);
  }, []);

  const showDevTools = useMemo(() => {
    const env = process.env.NEXT_PUBLIC_VERCEL_ENV;
    return env !== "production" || Boolean(demo);
  }, [demo]);

  return {
    completedSceneIds: progress.completedSceneIds,
    ready,
    demo,
    revealDemo,
    complete,
    recordCompletedScenes,
    reset,
    showDevTools,
  };
}
