"use client";

import { useEffect, useState } from "react";
import {
  AMBIENT_ENGINE_EVENT,
  fadeOutAmbient,
  isAmbientUnlocked,
  setAmbientDucked,
  setAmbientEnabled,
  setAmbientType,
} from "@/lib/ambientEngine";
import type { AmbientType } from "@/lib/ambient";
import { isNarrationPlaying, onNarrationActivity } from "@/lib/speech/narrationActivity";

/**
 * Binds a scene's atmosphere type and the Ambient sounds setting to the shared engine.
 * Does not autoplay: unlockAmbient() must run inside a user gesture first.
 */
export function useAmbientBed(type: AmbientType | null, enabled: boolean): { unlocked: boolean } {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    const sync = () => setUnlocked(isAmbientUnlocked());
    sync();
    window.addEventListener(AMBIENT_ENGINE_EVENT, sync);
    setAmbientEnabled(enabled);
    setAmbientType(type);
    setAmbientDucked(isNarrationPlaying());
    const stop = onNarrationActivity((playing) => setAmbientDucked(playing));
    const onVis = () => {
      if (document.visibilityState === "visible") {
        setAmbientEnabled(enabled);
        setAmbientType(type);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      window.removeEventListener(AMBIENT_ENGINE_EVENT, sync);
      document.removeEventListener("visibilitychange", onVis);
      fadeOutAmbient();
    };
  }, [type, enabled]);

  return { unlocked };
}
