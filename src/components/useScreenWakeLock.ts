"use client";

import { useCallback, useEffect, useRef } from "react";
import { createScreenWakeLockController } from "@/lib/speech/screenWakeLock";

function getWindowNavigator() {
  return typeof navigator === "undefined" ? undefined : navigator;
}

/**
 * Keep the screen awake while narration plays, when the setting allows it.
 * Acquire from the Play tap (user gesture). Release on pause, ended, or unmount.
 * Re-acquire on visibilitychange if playback is still desired. Fails soft.
 */
export function useScreenWakeLock(allowed: boolean, playing: boolean) {
  const controllerRef = useRef<ReturnType<typeof createScreenWakeLockController> | null>(null);
  if (controllerRef.current === null) {
    controllerRef.current = createScreenWakeLockController(getWindowNavigator);
  }
  const controller = controllerRef.current;
  const allowedRef = useRef(allowed);
  allowedRef.current = allowed;

  const acquire = useCallback(() => {
    if (!allowedRef.current) return;
    void controller.acquire();
  }, [controller]);

  const release = useCallback(() => {
    void controller.release();
  }, [controller]);

  useEffect(() => {
    if (allowed && playing) void controller.acquire();
    else void controller.release();
  }, [allowed, playing, controller]);

  useEffect(() => {
    const onVisibility = () => {
      void controller.onVisibilityChange(document.visibilityState);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      void controller.release();
    };
  }, [controller]);

  return { acquire, release };
}
