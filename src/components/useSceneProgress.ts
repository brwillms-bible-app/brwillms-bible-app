"use client";

import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgressStore";
import {
  LAST_SCENE_EVENT,
  readContinueChoice,
  resolveContinueChoice,
  type ContinueChoice,
} from "@/lib/continueProgress";

const EMPTY_CHOICE: ContinueChoice = resolveContinueChoice({});

export function useSceneProgress(): { ready: boolean; choice: ContinueChoice } {
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<ContinueChoice>(EMPTY_CHOICE);

  useEffect(() => {
    const sync = () => setChoice(readContinueChoice());
    sync();
    setReady(true);
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener(LAST_SCENE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener(LAST_SCENE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { ready, choice };
}
