"use client";

import { useEffect } from "react";

/**
 * When a chapter opens at #vN (a jump, resume link or search hit), smooth-scroll is already handled by
 * RecordLastScene; this adds a short "is-jump-target" mark so the verse is easy to spot, then clears it.
 */
export function VerseJumpHighlight() {
  useEffect(() => {
    let timer: number | undefined;
    let marked: HTMLElement | null = null;
    const clear = () => {
      if (marked) marked.classList.remove("is-jump-target");
      marked = null;
    };
    const mark = () => {
      const m = /^#v(\d+)$/.exec(window.location.hash);
      if (!m) return;
      let tries = 0;
      const attempt = () => {
        const el = document.getElementById(`v${m[1]}`) ?? document.querySelector(`[data-verse="${m[1]}"]`);
        if (!(el instanceof HTMLElement)) {
          if (tries++ < 20) window.setTimeout(attempt, 100);
          return;
        }
        clear();
        // Restart the animation even when the same verse is targeted twice.
        void el.offsetWidth;
        el.classList.add("is-jump-target");
        marked = el;
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(clear, 3400);
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const parent = el.closest(".reader-scroll");
        if (!reduce && !parent) el.scrollIntoView({ block: "start", behavior: "smooth" });
      };
      attempt();
    };
    mark();
    window.addEventListener("hashchange", mark);
    return () => {
      window.removeEventListener("hashchange", mark);
      if (timer) window.clearTimeout(timer);
      clear();
    };
  }, []);
  return null;
}
