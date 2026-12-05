"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Grow a textarea with its text, up to maxVh, then scroll inside the field. */
export function useAutoGrowTextarea(value: string, maxVh = 40): RefObject<HTMLTextAreaElement | null> {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const maxPx = Math.round(window.innerHeight * (maxVh / 100));
    el.style.height = "auto";
    const next = Math.min(el.scrollHeight, maxPx);
    el.style.height = `${next}px`;
    el.style.maxHeight = `${maxPx}px`;
    el.style.overflowY = el.scrollHeight > maxPx ? "auto" : "hidden";
  }, [value, maxVh]);

  return ref;
}
