/**
 * Returning from a character profile (or its card) to a scene's "Explore this scene → Who" list
 * (Barry, Dec 20, 2026).
 */
import { EXPLORE_WHO_ID, WHO_PANEL_PARAM, WHO_PANEL_VALUE } from "@/lib/personBack";


/** True when this URL asks the scene page to land on its Who list. */
export function wantsWhoReturn(search: string, hash: string): boolean {
  const params = new URLSearchParams(search);
  if (params.get(WHO_PANEL_PARAM) === WHO_PANEL_VALUE) return true;
  return hash === `#${EXPLORE_WHO_ID}` || hash === "#explore-this-scene";
}

/**
 * Before leaving a scene for a character, mark this history entry so the browser Back button also
 * comes back to the Who list instead of the top of the scene.
 */
export function rememberWhoReturn(): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set(WHO_PANEL_PARAM, WHO_PANEL_VALUE);
    url.hash = EXPLORE_WHO_ID;
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  } catch {
    /* history unavailable: the explicit Back button still carries the return URL */
  }
}

/** Breathing room above "Explore this scene" when landing back on it. */
export const WHO_RETURN_TOP_GAP = 12;

/**
 * Put "Explore this scene" (with its Who list) at the top of the viewport, below any sticky header.
 * Scrolls explicitly (not scrollIntoView) because the overlay's body scroll lock can swallow scrollIntoView.
 */
export function scrollToWho(): boolean {
  const target = document.getElementById("explore-this-scene") ?? document.getElementById(EXPLORE_WHO_ID);
  if (!target) return false;
  let offset = WHO_RETURN_TOP_GAP;
  document.querySelectorAll<HTMLElement>("body *").forEach((node) => {
    if (window.getComputedStyle(node).position !== "sticky") return;
    const r = node.getBoundingClientRect();
    if (r.height === 0 || r.height > window.innerHeight * 0.4) return;
    if (r.top <= 1 && r.bottom > offset) offset = r.bottom + WHO_RETURN_TOP_GAP;
  });
  const top = target.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: Math.max(0, top), left: 0, behavior: "auto" });
  return true;
}
