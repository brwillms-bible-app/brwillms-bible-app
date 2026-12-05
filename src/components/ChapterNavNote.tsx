"use client";

import { useEffect, useState } from "react";
import { PLAN_PASSAGE_ENDED_EVENT } from "@/components/plans/PlanReadingEnd";
import { isNarrationPlaying } from "@/lib/speech/narrationActivity";

/** Shown above the next-chapter button until the reader finishes the current chapter. */
export const NEXT_CHAPTER_NOTE = "Next chapter";

const LAST_VERSE_SELECTOR =
  ".scripture-verses li:last-child, .verses li:last-child, [data-testid='scripture-text'] li:last-child";

function nearestScroller(el: Element | null): HTMLElement | Window {
  let node = el?.parentElement ?? null;
  while (node) {
    const style = window.getComputedStyle(node);
    const overflow = `${style.overflowY} ${style.overflow}`;
    if (/(auto|scroll)/.test(overflow) && node.scrollHeight > node.clientHeight + 8) {
      return node;
    }
    node = node.parentElement;
  }
  return window;
}

function scrollerAtEnd(scroller: HTMLElement | Window): boolean {
  if (scroller === window) {
    const doc = document.documentElement;
    return window.scrollY + window.innerHeight >= doc.scrollHeight - 8;
  }
  const el = scroller as HTMLElement;
  return el.scrollTop + el.clientHeight >= el.scrollHeight - 8;
}

/**
 * Quiet status above the chapter next button. Starts as "Next chapter" and
 * switches to "Finished Genesis 1" (or similar) only after the last verse is
 * reached or the chapter audio finishes.
 */
export function ChapterNavNote({ finishedLabel }: { finishedLabel: string }) {
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const markFinished = () => setFinished(true);
    window.addEventListener(PLAN_PASSAGE_ENDED_EVENT, markFinished);

    const lastVerse = document.querySelector(LAST_VERSE_SELECTOR);
    if (!lastVerse) {
      return () => window.removeEventListener(PLAN_PASSAGE_ENDED_EVENT, markFinished);
    }

    const scroller = nearestScroller(lastVerse);
    const root = scroller === window ? null : (scroller as HTMLElement);
    const maybeComplete = () => {
      if (isNarrationPlaying()) return;
      const entry = lastVerse.getBoundingClientRect();
      const rootBox = root ? root.getBoundingClientRect() : { top: 0, bottom: window.innerHeight, height: window.innerHeight };
      const visible = Math.min(entry.bottom, rootBox.bottom) - Math.max(entry.top, rootBox.top);
      const ratio = entry.height > 0 ? visible / entry.height : 0;
      if (ratio >= 0.9 && scrollerAtEnd(scroller)) markFinished();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.9);
        if (hit && scrollerAtEnd(scroller) && !isNarrationPlaying()) markFinished();
      },
      { root, threshold: [0.9, 1] },
    );
    observer.observe(lastVerse);
    const target: HTMLElement | Window = scroller;
    target.addEventListener("scroll", maybeComplete, { passive: true });
    window.addEventListener("resize", maybeComplete);
    maybeComplete();

    return () => {
      window.removeEventListener(PLAN_PASSAGE_ENDED_EVENT, markFinished);
      observer.disconnect();
      target.removeEventListener("scroll", maybeComplete);
      window.removeEventListener("resize", maybeComplete);
    };
  }, [finishedLabel]);

  return (
    <p
      className="story-step-finished"
      data-testid="finished-chapter"
      data-chapter-complete={finished ? "true" : "false"}
    >
      {finished ? finishedLabel : NEXT_CHAPTER_NOTE}
    </p>
  );
}
