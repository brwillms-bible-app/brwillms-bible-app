"use client";

import { useEffect, useRef } from "react";

/**
 * Starts the scene narration when arriving with ?play=1 (for example from the
 * "Listen to this scene" bridge on /on-your-mind). If the browser blocks playback that did not
 * start from a tap, the Listen button is simply scrolled into view, ready to tap.
 */
export function ScenePlayOnArrival() {
  const tried = useRef(false);
  useEffect(() => {
    if (tried.current) return;
    if (new URLSearchParams(window.location.search).get("play") !== "1") return;
    tried.current = true;
    const timer = window.setTimeout(() => {
      const button = document.querySelector<HTMLButtonElement>('[data-testid="scene-start"]');
      if (!button) return;
      button.click();
      window.setTimeout(() => {
        const audio = document.querySelector<HTMLAudioElement>('[data-testid="speech-controls"] audio');
        if (!audio || audio.paused) button.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 900);
    }, 300);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
