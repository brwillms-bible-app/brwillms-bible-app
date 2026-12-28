"use client";

import { useEffect } from "react";

/**
 * When the whole-Bible Timeline opens with a book marked "You are here" (from a chapter or scene
 * "Timeline" pill), bring that book into view so the reader never has to scroll to find it
 * (council watch-out BT11: on ultra-wide Jude sat about 1,935 px down). Picks the copy that is
 * actually visible, because phone (<1200px) and wide layouts are both in the DOM.
 */
export function TimelineHereScroll() {
  useEffect(() => {
    const bring = () => {
      const marked = Array.from(document.querySelectorAll<HTMLElement>('[data-here="true"]'));
      const visible = marked.find((el) => el.getClientRects().length > 0);
      if (!visible) return;
      // Align the book's own summary row (with the "You are here" badge) near the top: an expanded book
      // can be taller than the screen, so centering it would push the badge above the viewport.
      const head = visible.querySelector<HTMLElement>(":scope > summary") ?? visible;
      const rect = head.getBoundingClientRect();
      const inView = rect.top >= 0 && rect.bottom <= window.innerHeight;
      if (!inView) head.scrollIntoView({ block: "start", behavior: "auto" });
    };
    const t1 = window.setTimeout(bring, 60);
    const t2 = window.setTimeout(bring, 350);
    window.addEventListener("hashchange", bring);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("hashchange", bring);
    };
  }, []);
  return null;
}
