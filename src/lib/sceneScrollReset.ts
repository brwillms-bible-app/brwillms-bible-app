/** Instant scroll options so a new scene never eases in from the previous offset. */
export const INSTANT_SCROLL = { top: 0, left: 0, behavior: "auto" as const };

/**
 * Inner scene scrollports that can hold an offset independently of the window.
 * `.reader-scroll` is the chapter-reader port and is intentionally omitted so
 * this helper cannot wipe a saved place inside a chapter.
 */
export const SCENE_SCROLL_PORT_SELECTORS = [".scripture-passage-scroll", ".speech-verses"] as const;

export function shouldHardResetSceneScroll(input: { hash?: string; isPopstate: boolean; search?: string }): boolean {
  if (input.isPopstate) return false;
  // Returning to the scene's Who list (?panel=who): SceneWhoReturn places the scroll instead.
  if (input.search && new URLSearchParams(input.search).get("panel") === "who") return false;
  if (input.hash && input.hash !== "#") return false;
  return true;
}

/** Zero the document viewport and any inner scene scroll boxes. */
export function resetSceneScrollports(doc: Document = document): void {
  const win = doc.defaultView;
  win?.scrollTo(INSTANT_SCROLL);
  const roots = [doc.scrollingElement, doc.documentElement, doc.body];
  for (const el of roots) {
    if (!el) continue;
    el.scrollTo(INSTANT_SCROLL);
    (el as HTMLElement).scrollTop = 0;
  }
  for (const sel of SCENE_SCROLL_PORT_SELECTORS) {
    doc.querySelectorAll(sel).forEach((node) => {
      const el = node as HTMLElement;
      if (typeof el.scrollTo !== "function") return;
      el.scrollTo(INSTANT_SCROLL);
      el.scrollTop = 0;
    });
  }
}
