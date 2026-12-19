"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  formatClock,
  getServerSnapshot,
  getSnapshot,
  jumpToActive,
  subscribe,
  toggleActive,
  activeAnchors,
} from "@/lib/speech/floatingPlayer";

const RING_RADIUS = 21;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** Fixed bars that already sit on the bottom edge (scene next-step bar, plan footer, hub tabs). */
const BOTTOM_BARS = ".story-step-nav, .plan-reading-end, .hub-bottom-tabs";
/** The reading column the control lines up with on wide screens, most specific first. */
const COLUMN = ".scripture-text, .scripture.card, .scene-page, main";
/** Desktop only (1280px and wider, including ultra-wide). Phone behavior is untouched. */
const DESKTOP = "(min-width: 1280px)";

/**
 * Desktop: is this control really on screen? Inside the viewport, and not scrolled out of (clipped by) a
 * scrolling ancestor such as the scene's reading column.
 */
function isOnScreen(a: HTMLElement, vh: number): boolean {
  const r = a.getBoundingClientRect();
  let top = Math.max(r.top, 0);
  let bottom = Math.min(r.bottom, vh);
  for (let n = a.parentElement; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (/(auto|scroll|hidden|clip)/.test(cs.overflowY)) {
      const c = n.getBoundingClientRect();
      top = Math.max(top, c.top);
      bottom = Math.min(bottom, c.bottom);
    }
  }
  return bottom - top > 1;
}

/**
 * Desktop scene pages (1280px and wider): the Listen button sits under the painting in the left column, and that
 * column is position: sticky, so the button stays on screen however far the page or the reading column scrolls.
 * Counting it as "the page's own control is visible" kept the floating control hidden on every desktop scene page.
 * The scene's main play control there is the audio player at the top of the reading column, so on desktop the
 * sticky Listen button does not hold the floating control back.
 */
function heldByStickyArt(a: HTMLElement): boolean {
  if (!a.closest(".scene-layout")) return false;
  for (let n: HTMLElement | null = a; n; n = n.parentElement) {
    if (getComputedStyle(n).position === "sticky" && n.classList.contains("art-frame-wrap")) return true;
  }
  return false;
}

/**
 * Small floating play/pause for whichever page player is playing (or paused part-way). It appears only once the
 * player's own controls have scrolled out of view, so it never doubles up with them, and it adds no audio of its
 * own: taps go to the player's own toggle. Mounted once in the root layout.
 */
export function FloatingPlayControl() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const rootRef = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);
  const active = snap !== null;

  /** Is the player's own control off screen, and where should the floating one sit? */
  const place = useCallback(() => {
    const el = rootRef.current;
    const anchors = activeAnchors();
    const vh = window.innerHeight;
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const desktop = window.matchMedia(DESKTOP).matches;
    setAway(!anchors.some((a) => {
      if (desktop) return isOnScreen(a, vh) && !heldByStickyArt(a);
      const r = a.getBoundingClientRect();
      return r.bottom > 0 && r.top < vh;
    }));
    if (!el) return;
    // Clear of any fixed bar along the bottom edge; otherwise the iPhone safe area (home indicator).
    let lift = 0;
    for (const bar of document.querySelectorAll<HTMLElement>(BOTTOM_BARS)) {
      if (getComputedStyle(bar).position !== "fixed") continue;
      const r = bar.getBoundingClientRect();
      if (r.height > 0 && r.bottom >= vh - 2 && r.top < vh) lift = Math.max(lift, vh - r.top);
    }
    el.style.setProperty("--fp-bottom", lift > 0 ? `${Math.round(lift + 18)}px` : "calc(14px + env(safe-area-inset-bottom, 0px))");
    // Right edge: the reading column on wide screens, never closer than 16px to the screen edge.
    const column = document.querySelector<HTMLElement>(COLUMN);
    const rect = column?.getBoundingClientRect();
    const inset = rect && rect.width >= 480 ? 16 : 0;
    // Desktop (1280px and wider, ultra-wide included): the bottom-right corner of the window, the same place at
    // 1280px and 3440px. Lining it up with the reading column left it floating mid-screen on ultra-wide.
    const right = desktop ? 20 : rect ? Math.max(16, Math.round(vw - rect.right + inset)) : 16;
    el.style.setProperty("--fp-right", `${right}px`);
  }, []);

  useEffect(() => {
    if (!active) {
      setAway(false);
      return;
    }
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        place();
      });
    };
    place();
    // Capture: the reading window can be its own scroller.
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    const timer = window.setInterval(schedule, 1000); // a plan bar or the layout can appear without a scroll
    return () => {
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      window.clearInterval(timer);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [active, snap?.id, place]);

  // Reserve room under the page while the control shows, so it never sits on the last verses.
  const visible = active && away;
  useEffect(() => {
    const html = document.documentElement;
    if (visible) html.setAttribute("data-float-play", "on");
    else html.removeAttribute("data-float-play");
    return () => html.removeAttribute("data-float-play");
  }, [visible]);

  if (!snap) return null;
  const busy = snap.status === "buffering" || snap.status === "retrying";
  const failed = snap.status === "failed";
  const dash = RING_LENGTH * (1 - snap.progress);
  const toggleLabel = failed
    ? `Connection lost. Tap to retry ${snap.label}`
    : busy
      ? `${snap.label} is buffering`
      : snap.playing
        ? `Pause ${snap.label}`
        : `Resume ${snap.label}`;
  const timeText =
    failed ? "Tap to retry" : busy ? "Buffering…" : snap.total > 0 ? `${formatClock(snap.elapsed)} / ${formatClock(snap.total)}` : formatClock(snap.elapsed);
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  return (
    <div
      ref={rootRef}
      className={`float-play${visible ? " is-visible" : ""}`}
      data-testid="float-play"
      data-state={failed ? "failed" : busy ? "busy" : snap.playing ? "playing" : "paused"}
      role="group"
      aria-label="Audio controls"
    >
      <button
        type="button"
        className="float-play-toggle"
        onClick={() => toggleActive()}
        aria-label={toggleLabel}
        data-testid="float-play-toggle"
        tabIndex={visible ? 0 : -1}
      >
        <svg className="float-play-ring" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <circle className="float-play-track" cx="24" cy="24" r={RING_RADIUS} fill="none" strokeWidth="3" />
          <circle
            className="float-play-progress"
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={dash}
            transform="rotate(-90 24 24)"
          />
        </svg>
        <span className="float-play-icon" aria-hidden="true">
          {failed ? (
            <svg width="20" height="20" viewBox="0 0 24 24" focusable="false">
              <path fill="currentColor" d="M12 3a9 9 0 1 0 9 9h-2a7 7 0 1 1-7-7V3z" />
              <path fill="currentColor" d="M8.2 5.2v13.6L19.4 12 8.2 5.2z" />
            </svg>
          ) : busy ? (
            <svg width="20" height="20" viewBox="0 0 24 24" focusable="false" className="float-play-spin">
              <path fill="currentColor" d="M12 4a8 8 0 1 1-8 8h2.2A5.8 5.8 0 1 0 12 6.2V4z" />
            </svg>
          ) : snap.playing ? (
            <svg width="18" height="18" viewBox="0 0 24 24" focusable="false">
              <path fill="currentColor" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" focusable="false">
              <path fill="currentColor" d="M8.2 5.2v13.6L19.4 12 8.2 5.2z" />
            </svg>
          )}
        </span>
      </button>
      <button
        type="button"
        className="float-play-jump"
        onClick={() => jumpToActive(reduced ? "auto" : "smooth")}
        aria-label={`Back to the player for ${snap.label}`}
        data-testid="float-play-jump"
        tabIndex={visible ? 0 : -1}
      >
        <span className="float-play-label">{snap.label}</span>
        <span className="float-play-time">{timeText}</span>
        <svg className="float-play-up" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d="M6 15l6-6 6 6" />
        </svg>
      </button>
    </div>
  );
}
