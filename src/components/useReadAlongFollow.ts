"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FOLLOW_RESUME_MS,
  PROGRAMMATIC_QUIET_MS,
  RESIZE_SUPPRESS_MS,
  followBehavior,
  isShortViewport,
  isWindowScrollOnInnerScroller,
  measureViewportChrome,
  planFollowScroll,
  prefersReducedMotion,
  scrollParentOf,
  shouldPauseFollow,
  shouldRecenterOnViewportChange,
  viewportBox,
} from "@/lib/speech/readAlongFollow";

function collectChromeBoxes(): Array<{ top: number; bottom: number }> {
  const boxes: Array<{ top: number; bottom: number }> = [];
  const nodes = document.querySelectorAll(
    "header, .topbar, .story-step-nav, .scene-pin-nav, .reader-bar, .hub-sticky-stack, .scene-listen-top, .journey-listen, .hub-bottom-tabs, .follow-along-pill",
  );
  nodes.forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const style = getComputedStyle(node);
    if (style.position !== "fixed" && style.position !== "sticky") return;
    const rect = node.getBoundingClientRect();
    if (rect.height < 1 || rect.width < 1) return;
    boxes.push({ top: rect.top, bottom: rect.bottom });
  });
  return boxes;
}

function movementFrom(startX: number, startY: number, x: number, y: number): number {
  return Math.hypot(x - startX, y - startY);
}

/**
 * Keeps the highlighted read-along line in a comfort band while audio plays.
 * Shared by scene and chapter narration. Real user input (wheel, scroll keys,
 * or a touch/pointer that moves) pauses follow for FOLLOW_RESUME_MS, then
 * resumes. Follow along or pressing Play again resumes immediately.
 * Bare scroll events, resize, and orientation changes do not pause.
 */
export function useReadAlongFollow(activeVerse: number, playing: boolean) {
  const activeRef = useRef<HTMLLIElement | null>(null);
  const [following, setFollowing] = useState(true);
  const [layoutGen, setLayoutGen] = useState(0);
  const programmatic = useRef(false);
  const wasPlaying = useRef(playing);
  const followingRef = useRef(following);
  const playingRef = useRef(playing);
  const activeVerseRef = useRef(activeVerse);
  const suppressUntil = useRef(0);
  const pointerDown = useRef(false);
  const touchActive = useRef(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const quietTimer = useRef(0);
  const recenterTimer = useRef(0);
  const resumeTimer = useRef(0);

  followingRef.current = following;
  playingRef.current = playing;
  activeVerseRef.current = activeVerse;

  useEffect(() => {
    if (playing && !wasPlaying.current) {
      window.clearTimeout(resumeTimer.current);
      resumeTimer.current = 0;
      setFollowing(true);
    }
    wasPlaying.current = playing;
  }, [playing]);

  const resume = useCallback(() => {
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = 0;
    setFollowing(true);
  }, []);

  useEffect(() => {
    const pauseState = () => ({
      suppressPause: Date.now() < suppressUntil.current,
      pointerDown: pointerDown.current,
      touchActive: touchActive.current,
    });
    const maybePause = (event: Parameters<typeof shouldPauseFollow>[0]) => {
      if (!shouldPauseFollow(event, pauseState())) return;
      setFollowing(false);
      window.clearTimeout(resumeTimer.current);
      resumeTimer.current = window.setTimeout(() => {
        setFollowing(true);
        resumeTimer.current = 0;
      }, FOLLOW_RESUME_MS);
    };
    const scheduleQuietClear = () => {
      window.clearTimeout(quietTimer.current);
      quietTimer.current = window.setTimeout(() => {
        programmatic.current = false;
        quietTimer.current = 0;
      }, PROGRAMMATIC_QUIET_MS);
    };
    const bumpQuiet = () => {
      if (!programmatic.current) return;
      scheduleQuietClear();
    };

    const onWheel = () => maybePause({ type: "wheel" });
    const onKeyDown = (event: KeyboardEvent) => maybePause({ type: "keydown", key: event.key });
    const onPointerDown = (event: PointerEvent) => {
      pointerDown.current = true;
      startX.current = event.clientX;
      startY.current = event.clientY;
      if (event.pointerType === "touch" || event.pointerType === "pen") touchActive.current = true;
    };
    const onPointerMove = (event: PointerEvent) => {
      maybePause({ type: "pointermove", movement: movementFrom(startX.current, startY.current, event.clientX, event.clientY) });
    };
    const onPointerUp = () => {
      pointerDown.current = false;
      touchActive.current = false;
    };
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      touchActive.current = true;
      pointerDown.current = true;
      if (touch) {
        startX.current = touch.clientX;
        startY.current = touch.clientY;
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      maybePause({ type: "touchmove", movement: movementFrom(startX.current, startY.current, touch.clientX, touch.clientY) });
    };
    const onTouchEnd = () => {
      touchActive.current = false;
      pointerDown.current = false;
    };
    const onScroll = (event: Event) => {
      const parent = scrollParentOf(activeRef.current);
      if (isWindowScrollOnInnerScroller(parent, event.target, window)) return;
      if (programmatic.current) bumpQuiet();
      maybePause({ type: "scroll" });
    };
    // Height-only resizes (Safari URL bar) must not re-center: our own follow
    // scroll triggers them, which used to loop and keep scrolling the page down.
    const lastWidth = { current: window.innerWidth };
    const onViewportChange = () => {
      const width = window.innerWidth;
      const widthChanged = shouldRecenterOnViewportChange({ width: lastWidth.current }, { width });
      suppressUntil.current = Date.now() + RESIZE_SUPPRESS_MS;
      if (!widthChanged) return;
      lastWidth.current = width;
      window.clearTimeout(recenterTimer.current);
      recenterTimer.current = window.setTimeout(() => {
        if (followingRef.current && playingRef.current && activeVerseRef.current >= 0) {
          setLayoutGen((generation) => generation + 1);
        }
      }, RESIZE_SUPPRESS_MS);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    // Pause is decided in onScroll only for the active scroller; window-level
    // scroll on scene pages (inner .speech-verses) is ignored there.
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("orientationchange", onViewportChange);
    window.visualViewport?.addEventListener("resize", onViewportChange);

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onScroll, { capture: true } as EventListenerOptions);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("orientationchange", onViewportChange);
      window.visualViewport?.removeEventListener("resize", onViewportChange);
      window.clearTimeout(recenterTimer.current);
      window.clearTimeout(resumeTimer.current);
    };
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(quietTimer.current);
      window.clearTimeout(resumeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!playing || !following || activeVerse < 0) return;
    const line = activeRef.current;
    if (!line) return;

    const parent = scrollParentOf(line);
    const reduced = prefersReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)"));
    const lineRect = line.getBoundingClientRect();
    const view = viewportBox(window.visualViewport, window.innerHeight);
    const chrome = measureViewportChrome(collectChromeBoxes(), view.height, view.top);
    const port = parent === "window" ? undefined : { top: parent.getBoundingClientRect().top, height: parent.clientHeight };
    const plan = planFollowScroll({
      lineTop: lineRect.top,
      lineBottom: lineRect.bottom,
      scrollTop: parent === "window" ? window.scrollY : parent.scrollTop,
      windowScrollTop: window.scrollY,
      viewTop: view.top,
      viewHeight: view.height,
      chrome,
      port,
    });
    if (!plan) return;
    const armProgrammatic = () => {
      programmatic.current = true;
      window.clearTimeout(quietTimer.current);
      quietTimer.current = window.setTimeout(() => {
        programmatic.current = false;
        quietTimer.current = 0;
      }, PROGRAMMATIC_QUIET_MS);
    };
    const short = isShortViewport(view.height - chrome.top - chrome.bottom);
    const behavior = followBehavior(reduced, short);
    armProgrammatic();
    if (plan.scroller === "window" || parent === "window") {
      window.scrollTo({ top: plan.scrollTop, behavior });
    } else {
      parent.scrollTo({ top: plan.scrollTop, behavior });
    }
  }, [activeVerse, playing, following, layoutGen]);

  return { activeRef, following, resume };
}
