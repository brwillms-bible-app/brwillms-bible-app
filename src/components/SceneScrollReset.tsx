"use client";

import { useEffect } from "react";
import { resetSceneScrollports, shouldHardResetSceneScroll } from "@/lib/sceneScrollReset";

declare global {
  interface Window {
    __emmausSceneNavPop__?: boolean;
    __emmausSceneNavPopBound__?: boolean;
  }
}

function bindPopstateFlag(): void {
  if (typeof window === "undefined" || window.__emmausSceneNavPopBound__) return;
  window.__emmausSceneNavPopBound__ = true;
  window.addEventListener("popstate", () => {
    window.__emmausSceneNavPop__ = true;
  });
}

function consumePopstateFlag(): boolean {
  if (typeof window === "undefined") return false;
  const popped = Boolean(window.__emmausSceneNavPop__);
  window.__emmausSceneNavPop__ = false;
  return popped;
}

/**
 * Hard-resets scroll to the top whenever the open scene changes (prev/next pills
 * and any other forward navigation to a scene). Browser Back/Forward is left
 * alone so Next.js can restore the previous offset. Hash targets (#v12) are
 * left to RecordLastScene.
 */
export function SceneScrollReset({ sceneId }: { sceneId: string }) {
  useEffect(() => {
    bindPopstateFlag();
  }, []);

  useEffect(() => {
    if (
      !shouldHardResetSceneScroll({
        hash: typeof window !== "undefined" ? window.location.hash : "",
        search: typeof window !== "undefined" ? window.location.search : "",
        isPopstate: consumePopstateFlag(),
      })
    ) {
      return;
    }
    resetSceneScrollports();
    // Next.js may apply a cached offset after this paint on same-segment routes.
    const frames: number[] = [];
    frames.push(requestAnimationFrame(() => {
      resetSceneScrollports();
      frames.push(requestAnimationFrame(() => resetSceneScrollports()));
    }));
    return () => frames.forEach((id) => cancelAnimationFrame(id));
  }, [sceneId]);

  return null;
}
