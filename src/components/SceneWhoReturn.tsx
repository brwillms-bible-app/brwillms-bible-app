"use client";

import { useEffect } from "react";
import { scrollToWho, wantsWhoReturn } from "@/lib/sceneWhoReturn";

/**
 * Lands on "Explore this scene → Who" when the reader comes back from a character profile
 * (?panel=who / #explore-who), including via the browser Back button (the scene's history entry is
 * marked with panel=who before leaving for a profile).
 */
export function SceneWhoReturn({ sceneId }: { sceneId: string }) {
  useEffect(() => {
    if (!wantsWhoReturn(window.location.search, window.location.hash)) return;
    const timers: number[] = [];
    const run = () => scrollToWho();
    run();
    timers.push(window.requestAnimationFrame(() => window.requestAnimationFrame(run)));
    // Layout can still settle (images, fonts, Next.js scroll restoration) after the first paint.
    for (const ms of [120, 350, 800]) timers.push(window.setTimeout(run, ms));
    return () => {
      timers.forEach((t) => {
        window.clearTimeout(t);
        window.cancelAnimationFrame(t);
      });
    };
  }, [sceneId]);
  return null;
}
