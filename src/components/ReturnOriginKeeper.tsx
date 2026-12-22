"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FROM_PARAM, VIA_PARAM, honoursFrom, joinTrail, originForLocation } from "@/lib/returnOriginPath";

/**
 * Carries the reader's current page onto links that leave it, so the destination's Back button can return
 * to the exact previous page and context (Barry's back-navigation rule, Dec 20, 2026).
 *
 * Next.js <Link> navigates with its React href prop, so rewriting the DOM href is not enough: on a plain
 * left click of an internal link that should carry an origin, the keeper navigates itself with the
 * origin added. Modified clicks (new tab, etc.) get the DOM href stamped so the opened URL carries it too.
 * - links that already carry ?from=, rail links (?rail / ?railFrom), external links and Home are left alone;
 * - Previous/Next steps between scenes or chapters keep the origin the reader started from.
 */
export function ReturnOriginKeeper() {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const targetFor = (event: MouseEvent): string | null => {
      const target = event.target as Element | null;
      const a = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return null;
      // Back controls already point at the previous page; never stamp them (that would ping-pong).
      if (a.classList.contains("back-btn") || a.classList.contains("floating-back") || a.classList.contains("reader-bar-back") || a.closest(".story-step-back, .rail-back-pill, .meet-jesus-intro-home")) return null;
      const raw = a.getAttribute("href") ?? "";
      if (!honoursFrom(raw)) return null;
      const url = new URL(raw, window.location.origin);
      if (url.origin !== window.location.origin) return null;
      // Rail links: MeetJesusRailKeeper adds ?rail / ?railFrom to the DOM href only, which Next's <Link>
      // (navigating by its React prop) would drop. Navigate to the DOM href so the rail context survives.
      if (url.searchParams.has("rail") || url.searchParams.has("railFrom")) return raw;
      // A href stamped on pointerdown (or for a modified click) still needs the client navigation below.
      const here = window.location;
      const hereParams = new URLSearchParams(here.search);
      const hereFrom = hereParams.get(FROM_PARAM);
      const hereVia = hereParams.get(VIA_PARAM);
      const kind = (p: string) => (/^\/scene\//.test(p) ? "scene" : /^\/(?:book|read)\/[^/]+\/\d+\/?$/.test(p) ? "chapter" : "");
      const linkHasFrom = url.searchParams.has(FROM_PARAM);
      const stepping = Boolean(hereFrom && kind(here.pathname) && kind(here.pathname) === kind(url.pathname));
      if (a.dataset.returnStamped !== "1") {
        if (stepping) {
          // Stepping Previous/Next through scenes or chapters keeps the origin the reader started from.
          url.searchParams.set(FROM_PARAM, hereFrom as string);
          if (hereVia) url.searchParams.set(VIA_PARAM, hereVia);
        } else {
          if (url.pathname === here.pathname && !linkHasFrom) return null;
          let origin = linkHasFrom ? url.searchParams.get(FROM_PARAM) : null;
          if (!linkHasFrom) {
            if (url.pathname === here.pathname) return null;
            origin = originForLocation(here.pathname, here.search) ?? null;
            if (!origin) return null;
            if (originForLocation(url.pathname, url.search) === origin) return null;
            url.searchParams.set(FROM_PARAM, origin);
          }
          // Carry the current page's own origin as ?via= so Back, and then Back again, retrace the
          // reader's path (e.g. Album -> Quizzes -> quiz -> Back -> Quizzes still offers Back to My Album).
          if (!url.searchParams.has(VIA_PARAM)) {
            const carry = joinTrail(hereFrom, hereVia);
            if (carry && hereFrom !== origin && originForLocation(url.pathname, url.search) !== hereFrom) {
              url.searchParams.set(VIA_PARAM, carry);
            }
          }
        }
      }
      const next = url.pathname + url.search + url.hash;
      a.setAttribute("href", next);
      a.dataset.returnStamped = "1";
      return next;
    };

    const onDown = (event: Event) => {
      targetFor(event as MouseEvent);
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const next = targetFor(event);
      if (!next) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopPropagation();
      router.push(next);
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("click", onClick, true);
    };
  }, [pathname, router]);
  return null;
}
