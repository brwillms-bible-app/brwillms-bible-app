"use client";

import { useEffect } from "react";

/**
 * Keeps aria-expanded on each era book row (<summary>) in step with its <details> open state.
 * The rows expand in place; they do not navigate (audit finding 15).
 */
export function TimelineExpandState() {
  useEffect(() => {
    const rows = Array.from(document.querySelectorAll<HTMLDetailsElement>("details.bible-era-book"));
    const cleanups = rows.map((details) => {
      const summary = details.querySelector<HTMLElement>(":scope > summary");
      const sync = () => summary?.setAttribute("aria-expanded", details.open ? "true" : "false");
      sync();
      details.addEventListener("toggle", sync);
      return () => details.removeEventListener("toggle", sync);
    });
    return () => cleanups.forEach((fn) => fn());
  }, []);
  return null;
}
