"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FROM_PARAM, VIA_PARAM, honoursFrom, joinTrail, originForLocation } from "@/lib/returnOriginPath";

/**
 * Pure helper to compute the destination href with fresh ?from= and ?via= params,
 * always starting from the link's original unstamped href so persistent nav links
 * (header, WideLeftBar, footer) NEVER carry a stale book/page origin across navigations
 * (fixes the "Back to Joel" / "Back to Psalms" wrong-label bugs).
 */
export function computeReturnOriginHref(
  originalHref: string,
  here: { pathname: string; search: string; origin: string },
): string | null {
  if (!honoursFrom(originalHref)) return null;
  const url = new URL(originalHref, here.origin);
  if (url.origin !== here.origin) return null;
  // Rail links: MeetJesusRailKeeper adds ?rail / ?railFrom to the DOM href only, which Next's <Link>
  // (navigating by its React prop) would drop. Navigate to the DOM href so the rail context survives.
  if (url.searchParams.has("rail") || url.searchParams.has("railFrom")) return originalHref;

  const hereParams = new URLSearchParams(here.search);
  const hereFrom = hereParams.get(FROM_PARAM);
  const hereVia = hereParams.get(VIA_PARAM);
  const kind = (p: string) => (/^\/scene\//.test(p) ? "scene" : /^\/(?:book|read)\/[^/]+\/\d+\/?$/.test(p) ? "chapter" : "");
  const linkHasFrom = url.searchParams.has(FROM_PARAM);
  const stepping = Boolean(hereFrom && kind(here.pathname) && kind(here.pathname) === kind(url.pathname));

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
  return url.pathname + url.search + url.hash;
}

const BACK_LINK_SELECTOR =
  ".back-btn, .floating-back, .reader-bar-back, .story-step-phone-back, .story-step-back, .rail-back-pill, .meet-jesus-intro-home, [data-back-link], [data-testid='topic-bottom-back'], [data-testid='scene-bottom-origin'], [data-testid='scene-bottom-back']";

/**
 * Carries the reader's current page onto links that leave it, so the destination's Back button can return
 * to the exact previous page and context (Barry's back-navigation rule, Dec 20, 2026).
 */
export function ReturnOriginKeeper() {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    // Restore any persistent layout links (header, WideLeftBar, footer) that were stamped on an earlier page
    // so hovering, copying, or middle-clicking them never carries a stale ?from= origin.
    document.querySelectorAll<HTMLAnchorElement>("a[data-return-orig-href]").forEach((el) => {
      const orig = el.dataset.returnOrigHref;
      if (orig !== undefined) el.setAttribute("href", orig);
    });

    const targetFor = (event: MouseEvent): string | null => {
      const target = event.target as Element | null;
      const a = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return null;
      // Back controls already point at the previous page; never stamp them (that would ping-pong).
      if (a.matches(BACK_LINK_SELECTOR) || a.closest(BACK_LINK_SELECTOR)) return null;

      // Always remember the clean unstamped href on first touch, and recompute from it every time.
      const raw = a.dataset.returnOrigHref ?? a.getAttribute("href") ?? "";
      if (a.dataset.returnOrigHref === undefined) {
        a.dataset.returnOrigHref = raw;
      }

      let next = computeReturnOriginHref(raw, {
        pathname: window.location.pathname,
        search: window.location.search,
        origin: window.location.origin,
      });
      if (!next) return null;
      // Scene links in Go Deeper return to that same book hub view.
      if (a.closest(".hub-discuss.gd .discuss-prompt")) {
        const book = /^\/book\/([^/]+)\/?$/.exec(window.location.pathname);
        const url = new URL(next, window.location.origin);
        if (book && url.searchParams.get(FROM_PARAM) === "book:" + book[1]) {
          url.searchParams.set(FROM_PARAM, "book:" + book[1] + ":deeper");
          next = url.pathname + url.search + url.hash;
        }
      }
      a.setAttribute("href", next);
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
