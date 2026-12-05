export const A2HS_VISITS_KEY = "pba.a2hs.visits.v1";
export const A2HS_DISMISS_KEY = "pba.a2hs.dismissed.v1";
export const A2HS_STEPS_DISMISS_KEY = "pba.a2hs.stepsDismissed.v1";
export const A2HS_VISIT_THRESHOLD = 3;

export function isAppInstalled(win: Pick<Window, "matchMedia" | "navigator"> = typeof window === "undefined" ? ({} as Window) : window): boolean {
  if (typeof win.matchMedia === "function") {
    if (win.matchMedia("(display-mode: standalone)").matches) return true;
    if (win.matchMedia("(display-mode: fullscreen)").matches) return true;
    if (win.matchMedia("(display-mode: minimal-ui)").matches) return true;
  }
  const nav = win.navigator as Navigator & { standalone?: boolean };
  return Boolean(nav?.standalone);
}

export function isIosSafari(userAgent: string, maxTouchPoints = 0): boolean {
  const ua = userAgent;
  const iOSDevice = /iPad|iPhone|iPod/.test(ua);
  const iPadOs = /Macintosh/.test(ua) && maxTouchPoints > 1;
  if (!iOSDevice && !iPadOs) return false;
  // Chrome/Firefox/Edge on iOS use the Safari engine but hide the system Share sheet path we describe.
  return !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
}

export function readHomeVisits(): number {
  if (typeof window === "undefined") return 0;
  try {
    const n = Number(window.localStorage.getItem(A2HS_VISITS_KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function recordHomeVisit(): number {
  if (typeof window === "undefined") return 0;
  try {
    const next = readHomeVisits() + 1;
    window.localStorage.setItem(A2HS_VISITS_KEY, String(next));
    return next;
  } catch {
    return 0;
  }
}

export function isA2hsDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(A2HS_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissA2hs(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(A2HS_DISMISS_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function shouldShowHomeA2hs(visits: number, dismissed: boolean, installed: boolean): boolean {
  return !installed && !dismissed && visits >= A2HS_VISIT_THRESHOLD;
}

export function areA2hsStepsHidden(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(A2HS_STEPS_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function hideA2hsSteps(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(A2HS_STEPS_DISMISS_KEY, "1");
  } catch {
    /* ignore */
  }
}

export type A2hsBrowserKind = "ios-safari" | "ios-other" | "android-chrome" | "samsung" | "desktop";

export const A2HS_DISMISS_LABEL = "Not now";

export function detectA2hsBrowser(userAgent: string, maxTouchPoints = 0): A2hsBrowserKind {
  const ua = userAgent;
  const iOSDevice = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);
  if (iOSDevice) {
    return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "ios-other" : "ios-safari";
  }
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Android/i.test(ua) && /Chrome|Chromium/i.test(ua)) return "android-chrome";
  return "desktop";
}

export const A2HS_STEP_COPY: Record<A2hsBrowserKind, readonly string[]> = {
  "ios-safari": [
    "Tap Share (the square with an arrow, or under the ••• menu)",
    "Tap Add to Home Screen, then Add.",
  ],
  "ios-other": [
    "Open the Share menu.",
    "Tap Add to Home Screen, then Add.",
  ],
  "android-chrome": [
    "In the Chrome menu, tap Add to Home screen or Install app.",
  ],
  samsung: [
    "In the menu, tap Add page to, then Home screen.",
  ],
  desktop: [
    "In your browser menu, choose Add to Home Screen or Install app.",
  ],
};

export function a2hsStepsFor(
  kind: A2hsBrowserKind,
  hasNativePrompt: boolean,
): { kind: A2hsBrowserKind; items: readonly string[]; useNativePrompt: boolean } {
  if (hasNativePrompt && (kind === "android-chrome" || kind === "desktop")) {
    return { kind, items: [], useNativePrompt: true };
  }
  return { kind, items: A2HS_STEP_COPY[kind], useNativePrompt: false };
}

export function shouldShowA2hsSteps(stepsHidden: boolean, useNativePrompt: boolean, reveal: boolean): boolean {
  return !stepsHidden && !useNativePrompt && reveal;
}
