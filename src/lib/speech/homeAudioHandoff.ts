/**
 * Home -> chapter reader audio hand-off (Barry, Dec 21, 2026).
 *
 * A Listen tap on Home starts the chapter recording on one audio element that lives on <body>, inside the
 * tap itself (so iPhone Safari allows it), and then opens the chapter reader. The reader adopts that same
 * element, so the audio keeps playing across the client navigation and the verse highlight follows it.
 * Nothing plays without a tap.
 */
export const HOME_HANDOFF_PARAM = "listen";

interface Handoff {
  el: HTMLAudioElement;
  src: string;
  claimed: boolean;
}

let handoff: Handoff | null = null;

function sameSrc(a: string, b: string): boolean {
  try {
    return new URL(a, window.location.href).pathname === new URL(b, window.location.href).pathname;
  } catch {
    return a === b;
  }
}

/** Start the chapter recording now (call directly inside the tap handler). */
export function startHomeHandoff(src: string): void {
  if (typeof document === "undefined") return;
  let el = handoff?.el;
  if (!el) {
    el = document.createElement("audio");
    el.preload = "auto";
    el.setAttribute("data-home-handoff", "1");
    el.style.display = "none";
    document.body.appendChild(el);
  }
  if (!handoff || !sameSrc(handoff.src, src)) {
    el.src = src;
  }
  handoff = { el, src, claimed: false };
  const attempt = el.play();
  attempt?.catch(() => undefined);
}

/** The chapter reader takes over the hand-off element for its own recording, if one is waiting. */
export function claimHomeHandoff(src: string): HTMLAudioElement | null {
  if (!handoff || handoff.claimed) return null;
  if (!sameSrc(handoff.src, src) && !sameSrc(handoff.el.currentSrc || handoff.src, src)) return null;
  handoff.claimed = true;
  return handoff.el;
}

/** Drop an unclaimed hand-off (for example the reader never opened). */
export function discardHomeHandoff(): void {
  if (handoff && !handoff.claimed) {
    handoff.el.pause();
  }
  if (!handoff || !handoff.claimed) handoff = null;
}
