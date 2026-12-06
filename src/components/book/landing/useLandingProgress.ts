"use client";

import { useEffect, useState } from "react";
import { LAST_SCENE_EVENT, LAST_SCENE_STORAGE_KEY, readLastScene, type LastScene } from "@/lib/continueProgress";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgress";
import { COLLECTION_STORAGE_KEY } from "@/lib/cards";
import { TRIVIA_EVENT, TRIVIA_STORAGE_KEY, readTriviaRecord, type TriviaBookRecord } from "@/lib/trivia";

export interface LandingProgress {
  ready: boolean;
  last: LastScene | null;
  completedSceneIds: string[];
  completedChapterKeys: string[];
  openedMapIds: string[];
  viewedTimelineBooks: string[];
  trivia: TriviaBookRecord | undefined;
}

/** Saved reading place, earned scenes, quiz record, and landing counts for one book, kept in sync with other tabs and pages. */
export function useLandingProgress(slug: string): LandingProgress {
  const [state, setState] = useState<LandingProgress>({
    ready: false,
    last: null,
    completedSceneIds: [],
    completedChapterKeys: [],
    openedMapIds: [],
    viewedTimelineBooks: [],
    trivia: undefined,
  });

  useEffect(() => {
    const sync = () => {
      const collection = readCollectionProgress();
      setState({
        ready: true,
        last: readLastScene(),
        completedSceneIds: collection.completedSceneIds,
        completedChapterKeys: collection.completedChapterKeys,
        openedMapIds: collection.openedMapIds,
        viewedTimelineBooks: collection.viewedTimelineBooks,
        trivia: readTriviaRecord(slug),
      });
    };
    sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === LAST_SCENE_STORAGE_KEY || e.key === COLLECTION_STORAGE_KEY || e.key === TRIVIA_STORAGE_KEY) sync();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    window.addEventListener(LAST_SCENE_EVENT, sync);
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener(TRIVIA_EVENT, sync);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(LAST_SCENE_EVENT, sync);
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener(TRIVIA_EVENT, sync);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [slug]);

  return state;
}
