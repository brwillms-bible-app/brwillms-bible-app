/** Geometry and pause rules for read-along auto-follow. Kept pure so tests can cover them. */

export const COMFORT_START = 0.28;
export const COMFORT_END = 0.5;
/** Place the midpoint of the active line in the upper middle of the readable area (above the bottom bar). */
export const FOLLOW_TARGET = 0.38;

/** Readable areas shorter than this use a slightly wider band, still centered. */
export const SHORT_VIEWPORT_HEIGHT = 500;
export const SHORT_COMFORT_START = 0.25;
export const SHORT_COMFORT_END = 0.55;
export const SHORT_FOLLOW_TARGET = 0.4;

/** After the reader scrolls by hand, wait this long before auto-follow resumes. */
export const FOLLOW_RESUME_MS = 4000;

/** After a real width change (rotation), ignore pause signals briefly, then re-center once. Height-only Safari chrome changes must not re-center. */
export const RESIZE_SUPPRESS_MS = 400;
/** Keep the programmatic-scroll flag until this long has passed with no scroll events. */
export const PROGRAMMATIC_QUIET_MS = 150;
/** Movement (px) after touchstart/pointerdown that counts as a user scroll gesture. */
export const USER_MOVE_PX = 8;

export interface ReadableArea {
  /** Top of the readable viewport, in viewport/container client coordinates. */
  top: number;
  height: number;
  bottom: number;
}

export interface ComfortBand {
  start: number;
  end: number;
  /** Viewport/container Y where the line's top should land after a follow scroll. */
  target: number;
}

export function isShortViewport(height: number): boolean {
  return height < SHORT_VIEWPORT_HEIGHT;
}

export function readableArea(viewTop: number, viewHeight: number, topChrome = 0, bottomChrome = 0): ReadableArea {
  const top = viewTop + Math.max(0, topChrome);
  const bottom = viewTop + viewHeight - Math.max(0, bottomChrome);
  const height = Math.max(0, bottom - top);
  return { top, height, bottom };
}

export function comfortBand(area: ReadableArea): ComfortBand {
  const short = isShortViewport(area.height);
  const startRatio = short ? SHORT_COMFORT_START : COMFORT_START;
  const endRatio = short ? SHORT_COMFORT_END : COMFORT_END;
  const targetRatio = short ? SHORT_FOLLOW_TARGET : FOLLOW_TARGET;
  return {
    start: area.top + area.height * startRatio,
    end: area.top + area.height * endRatio,
    target: area.top + area.height * targetRatio,
  };
}

/** True when the active line no longer overlaps the comfort band. */
export function lineLeftComfortBand(lineTop: number, lineBottom: number, band: ComfortBand): boolean {
  return Math.min(lineBottom, band.end) - Math.max(lineTop, band.start) <= 0;
}

/** Next scrollTop that places the line's top at the follow target. */
export function followScrollTop(currentScrollTop: number, lineTop: number, target: number): number {
  return Math.max(0, currentScrollTop + (lineTop - target));
}

export function prefersReducedMotion(media: { matches: boolean } | null | undefined): boolean {
  return Boolean(media?.matches);
}

export function followBehavior(reducedMotion: boolean, _shortViewport = false): ScrollBehavior {
  return reducedMotion ? "auto" : "smooth";
}

/** Visible box of the layout or visual viewport, in client coordinates. */
export function viewportBox(
  visual?: { height: number; offsetTop?: number } | null,
  innerHeight = 0,
): { top: number; height: number } {
  if (visual && visual.height > 0) {
    return { top: visual.offsetTop ?? 0, height: visual.height };
  }
  return { top: 0, height: Math.max(0, innerHeight) };
}

/**
 * Re-center only when the layout width changes (device rotation).
 * Height-only changes come from the iOS address bar or toolbars after a
 * programmatic follow scroll; chasing those starts a scroll-resize loop.
 */
export function shouldRecenterOnViewportChange(
  previous: { width: number },
  next: { width: number },
): boolean {
  return Math.abs((previous.width || 0) - (next.width || 0)) >= 2;
}

/** Nearest ancestor that actually scrolls, otherwise the window. */
export function scrollParentOf(el: Element | null): HTMLElement | "window" {
  let node = el?.parentElement ?? null;
  while (node) {
    const style = getComputedStyle(node);
    const overflowY = style.overflowY;
    const scrollable = (overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight + 1;
    if (scrollable) return node;
    node = node.parentElement;
  }
  return "window";
}

/**
 * Height of fixed/sticky chrome overlapping the top or bottom of the (visual) viewport.
 * viewTop is the viewport's top in client coordinates (visualViewport.offsetTop, or 0).
 * Top chrome stacks: a sticky player sitting just under a sticky header both count, so a
 * verse hidden under the player is treated as off-screen. Bottom chrome includes bars
 * and pills that sit in the lower half even if they do not reach the exact viewport edge.
 */
export function measureViewportChrome(
  nodes: Array<{ top: number; bottom: number }>,
  viewportHeight: number,
  viewTop = 0,
): { top: number; bottom: number } {
  const viewBottom = viewTop + viewportHeight;
  const mid = viewTop + viewportHeight / 2;
  const slop = 8;
  let top = 0;
  let grew = true;
  while (grew) {
    grew = false;
    for (const box of nodes) {
      if (box.top >= mid || box.bottom <= viewTop + top) continue;
      if (box.top <= viewTop + top + slop) {
        const next = box.bottom - viewTop;
        if (next > top) {
          top = next;
          grew = true;
        }
      }
    }
  }
  const bottomSlop = Math.max(80, viewportHeight * 0.15);
  let bottom = 0;
  grew = true;
  while (grew) {
    grew = false;
    for (const box of nodes) {
      if (box.bottom <= mid || box.top >= viewBottom - bottom) continue;
      if (box.bottom >= viewBottom - bottom - bottomSlop) {
        const next = viewBottom - box.top;
        if (next > bottom) {
          bottom = next;
          grew = true;
        }
      }
    }
  }
  const maxChrome = Math.max(0, viewportHeight - 64);
  return { top: Math.min(top, maxChrome), bottom: Math.min(bottom, maxChrome) };
}

/** Visible slice of a scrollport after subtracting the viewport and its sticky chrome. */
export function intersectReadableArea(
  port: { top: number; height: number },
  viewTop: number,
  viewHeight: number,
  topChrome = 0,
  bottomChrome = 0,
): ReadableArea {
  const view = readableArea(viewTop, viewHeight, topChrome, bottomChrome);
  const top = Math.max(port.top, view.top);
  const bottom = Math.min(port.top + port.height, view.bottom);
  const height = Math.max(0, bottom - top);
  return { top, height, bottom };
}

export const OFFSCREEN_PORT = 1;

export type FollowScrollPlan = { scrollTop: number; scroller: "window" | "port" };

/**
 * Where to scroll so the active line sits on the follow target. Returns null when
 * the line already overlaps the comfort band in the visible readable area.
 * If an inner scrollport is fully covered or below the fold, the plan uses the window.
 */
export function planFollowScroll(input: {
  lineTop: number;
  lineBottom: number;
  scrollTop: number;
  viewHeight: number;
  viewTop?: number;
  chrome?: { top: number; bottom: number };
  port?: { top: number; height: number };
  windowScrollTop?: number;
}): FollowScrollPlan | null {
  const viewTop = input.viewTop ?? 0;
  const chrome = input.chrome ?? { top: 0, bottom: 0 };
  const viewArea = readableArea(viewTop, input.viewHeight, chrome.top, chrome.bottom);
  const visible = input.port
    ? intersectReadableArea(input.port, viewTop, input.viewHeight, chrome.top, chrome.bottom)
    : viewArea;
  const useWindow = !input.port || visible.height < OFFSCREEN_PORT;
  const area = useWindow ? viewArea : visible;
  if (area.height < 1) return null;
  const band = comfortBand(area);
  if (!lineLeftComfortBand(input.lineTop, input.lineBottom, band)) return null;
  const current = useWindow ? (input.windowScrollTop ?? input.scrollTop) : input.scrollTop;
  // Center the line in the readable area (equivalent to scrollIntoView block: "center").
  const anchor = (input.lineTop + input.lineBottom) / 2;
  const top = followScrollTop(current, anchor, band.target);
  if (Math.abs(top - current) < 2) return null;
  return { scrollTop: top, scroller: useWindow ? "window" : "port" };
}

export const SCROLL_KEYS = new Set([
  " ",
  "Spacebar",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

export function isScrollKey(key: string): boolean {
  return SCROLL_KEYS.has(key);
}

export type FollowPauseEvent =
  | { type: "scroll" }
  | { type: "wheel" }
  | { type: "keydown"; key: string }
  | { type: "pointermove"; movement: number }
  | { type: "touchmove"; movement: number };

export interface FollowPauseState {
  suppressPause: boolean;
  pointerDown: boolean;
  touchActive: boolean;
}

/**
 * Whether a gesture should pause auto-follow.
 * Bare scroll events never pause. Scroll while a pointer or touch is down counts
 * as user input (finger drag or scrollbar). Resize suppression wins over all signals.
 */
export function shouldPauseFollow(event: FollowPauseEvent, state: FollowPauseState): boolean {
  if (state.suppressPause) return false;
  switch (event.type) {
    case "scroll":
      return state.pointerDown || state.touchActive;
    case "wheel":
      return true;
    case "keydown":
      return isScrollKey(event.key);
    case "pointermove":
      return state.pointerDown && event.movement >= USER_MOVE_PX;
    case "touchmove":
      return state.touchActive && event.movement >= USER_MOVE_PX;
    default:
      return false;
  }
}

/** True once `quietMs` has passed since the last programmatic scroll event. */
export function shouldClearProgrammatic(lastScrollAt: number, now: number, quietMs = PROGRAMMATIC_QUIET_MS): boolean {
  return now - lastScrollAt >= quietMs;
}

/**
 * A window-origin scroll event should not pause follow when the passage is
 * scrolling inside an inner container (scene pages use .speech-verses).
 */
export function isWindowScrollOnInnerScroller(
  scrollParent: HTMLElement | "window",
  eventTarget: EventTarget | null,
  windowLike?: unknown,
): boolean {
  if (scrollParent === "window") return false;
  if (eventTarget == null) return false;
  if (windowLike != null && eventTarget === windowLike) return true;
  if (typeof Document !== "undefined" && eventTarget instanceof Document) return true;
  if (typeof HTMLElement !== "undefined" && eventTarget instanceof HTMLElement) {
    const tag = eventTarget.tagName;
    return tag === "HTML" || tag === "BODY";
  }
  return false;
}
