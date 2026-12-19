"use client";

import { useEffect, useRef } from "react";
import { chapterProgressKey, recordCompletedChapters } from "@/lib/collectionProgressStore";

/**
 * Marks a chapter finished when the reader taps Next, or when the last verse
 * stays in view after they have scrolled (covers the last chapter, which has no Next).
 */
export function RecordChapterFinished({
  slug,
  chapter,
  lastVerse,
}: {
  slug: string;
  chapter: number;
  lastVerse: number;
}) {
  const scrolled = useRef(false);

  useEffect(() => {
    const key = chapterProgressKey(slug, chapter);
    const mark = () => recordCompletedChapters([key]);

    const onNext = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("a.story-step-next")) mark();
    };
    document.addEventListener("click", onNext, true);

    const onScroll = () => {
      scrolled.current = true;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const scrollRoot = document.querySelector(".reader-scroll");
    scrollRoot?.addEventListener("scroll", onScroll, { passive: true });

    const last = document.getElementById(`v${lastVerse}`);
    let io: IntersectionObserver | undefined;
    let visibleSince = 0;
    let timer: number | undefined;
    if (last) {
      io = new IntersectionObserver(
        (entries) => {
          const seen = entries.some((entry) => entry.isIntersecting);
          if (!seen) {
            visibleSince = 0;
            if (timer) window.clearTimeout(timer);
            timer = undefined;
            return;
          }
          if (!scrolled.current && !document.querySelector(".reader-scroll")) {
            // Fully on-screen short chapters still need a short dwell so a peek does not count.
          }
          visibleSince = Date.now();
          if (timer) window.clearTimeout(timer);
          timer = window.setTimeout(() => {
            if (scrolled.current || visibleSince > 0) mark();
          }, 1500);
        },
        { threshold: 0.6 },
      );
      io.observe(last);
    }

    return () => {
      document.removeEventListener("click", onNext, true);
      window.removeEventListener("scroll", onScroll);
      scrollRoot?.removeEventListener("scroll", onScroll);
      io?.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [slug, chapter, lastVerse]);

  return null;
}
