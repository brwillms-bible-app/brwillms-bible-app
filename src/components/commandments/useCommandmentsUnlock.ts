"use client";

import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgressStore";
import { COLLECTION_STORAGE_KEY } from "@/lib/collectionProgressStore";
import { tenCommandmentsUnlocked } from "@/lib/tenCommandmentsUnlock";

/** Whether the reader has reached Sinai. `ready` is false until saved progress has been read, so nothing flashes locked. */
export function useCommandmentsUnlock(): { ready: boolean; unlocked: boolean } {
  const [state, setState] = useState({ ready: false, unlocked: false });

  useEffect(() => {
    const sync = () => {
      const progress = readCollectionProgress();
      const unlocked = tenCommandmentsUnlocked(progress);
      setState((prev) => (prev.ready && prev.unlocked === unlocked ? prev : { ready: true, unlocked }));
    };
    sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === COLLECTION_STORAGE_KEY) sync();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return state;
}
