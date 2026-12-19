"use client";

import { useEffect, useMemo, useState } from "react";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgressStore";
import { computeBibleProgress, type BibleProgress, type ProgressStructure } from "@/lib/bibleProgress";

let structurePromise: Promise<ProgressStructure | null> | null = null;

/** The 66-book structure from the server, fetched once per visit (the page passes it in directly). */
function loadStructure(): Promise<ProgressStructure | null> {
  if (!structurePromise) {
    structurePromise = fetch("/api/bible-progress")
      .then((res) => (res.ok ? (res.json() as Promise<ProgressStructure>) : null))
      .catch(() => null);
    structurePromise.then((value) => {
      if (!value) structurePromise = null;
    });
  }
  return structurePromise;
}

/**
 * Reading progress across all 66 books, from this device's own storage (pba.collection.v1).
 * Returns null until storage and the structure are both in, so nothing flashes a wrong 0%.
 */
export function useBibleProgress(initial?: ProgressStructure): BibleProgress | null {
  const [structure, setStructure] = useState<ProgressStructure | null>(initial ?? null);
  const [stored, setStored] = useState<{ keys: string[]; scenes: string[] } | null>(null);

  useEffect(() => {
    if (initial) return;
    let live = true;
    loadStructure().then((value) => {
      if (live && value) setStructure(value);
    });
    return () => {
      live = false;
    };
  }, [initial]);

  useEffect(() => {
    const sync = () => {
      const p = readCollectionProgress();
      setStored({ keys: p.completedChapterKeys, scenes: p.completedSceneIds });
    };
    sync();
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return useMemo(
    () =>
      structure && stored
        ? computeBibleProgress(structure, { completedChapterKeys: stored.keys, completedSceneIds: stored.scenes })
        : null,
    [structure, stored],
  );
}
