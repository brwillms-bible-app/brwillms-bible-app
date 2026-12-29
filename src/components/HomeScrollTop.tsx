"use client";

import { useEffect } from "react";

/** Home always opens at the top, including browser back/forward (Barry, Dec 28, 2026). */
export function HomeScrollTop() {
  useEffect(() => {
    const previous = history.scrollRestoration;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const toTop = () => {
      if (window.location.hash) return;
      window.scrollTo(0, 0);
    };
    toTop();
    const later = window.setTimeout(toTop, 0);
    window.addEventListener("pageshow", toTop);
    window.addEventListener("popstate", toTop);
    return () => {
      window.clearTimeout(later);
      window.removeEventListener("pageshow", toTop);
      window.removeEventListener("popstate", toTop);
      if ("scrollRestoration" in history) history.scrollRestoration = previous;
    };
  }, []);
  return null;
}
