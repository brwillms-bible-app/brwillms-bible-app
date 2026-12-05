"use client";

import { useEffect, useState } from "react";
import { LAST_SCENE_EVENT, readLastScene } from "@/lib/continueProgress";

/**
 * The scene the reader opened most recently (the same record the Continue bar uses).
 * `ready` stays false until the browser has been read, so the server render and the
 * first client render match and no marker flashes in.
 */
export function useLastReadScene(): { ready: boolean; sceneId: string | null } {
  const [state, setState] = useState<{ ready: boolean; sceneId: string | null }>({ ready: false, sceneId: null });

  useEffect(() => {
    const sync = () => setState({ ready: true, sceneId: readLastScene()?.sceneId || null });
    sync();
    window.addEventListener(LAST_SCENE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LAST_SCENE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return state;
}
