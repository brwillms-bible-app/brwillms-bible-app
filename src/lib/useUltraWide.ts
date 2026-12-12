"use client";

import { useSyncExternalStore } from "react";

/**
 * Ultra-wide monitors (about 2200px and up, such as 3440x1440). Phones and ordinary desktops never match.
 * The server and the first client render report false, so nothing changes until the page is on screen.
 * Keep this width in step with the min-width: 2200px media queries in src/app/ultrawide.css.
 */
export const ULTRAWIDE_QUERY = "(min-width: 2200px)";

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const mq = window.matchMedia(ULTRAWIDE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getSnapshot(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(ULTRAWIDE_QUERY).matches;
}

export function useUltraWide(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
