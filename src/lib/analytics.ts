import {
  cleanEvent,
  type CleanEvent,
  type EventName,
  type EventProps,
} from "@/lib/analyticsSchema";
import { retentionBucket } from "@/lib/analyticsRetention";

/**
 * Privacy-friendly, anonymous usage counts for the web-first / native-later test.
 *
 * - Off unless NEXT_PUBLIC_ANALYTICS === "1" at build time (single flag).
 * - Sends nothing when the browser says Do Not Track or Global Privacy Control.
 * - No cookies, no IDs, no IP storage, no third-party scripts. Retention is computed
 *   on the device from a stored first-seen date; only an anonymous bucket event is sent.
 * - Every event and prop value must be in the allowlist (analyticsSchema.ts).
 */
export const ANALYTICS_STORAGE_KEY = "pba.analytics.v1";
export const METRICS_ENDPOINT = "/api/metrics";
const MAX_LOAD_FAILURES_PER_SESSION = 5;

export type Sink = (event: CleanEvent) => void;

export function analyticsFlagOn(): boolean {
  return process.env.NEXT_PUBLIC_ANALYTICS === "1";
}

type PrivacyNavigator = Partial<Navigator> & {
  globalPrivacyControl?: boolean;
  msDoNotTrack?: string;
};

export function isOptedOut(nav?: PrivacyNavigator, win?: { doNotTrack?: string }): boolean {
  const n = nav ?? (typeof navigator === "undefined" ? undefined : (navigator as PrivacyNavigator));
  const w = win ?? (typeof window === "undefined" ? undefined : (window as { doNotTrack?: string }));
  if (!n) return true;
  if (n.globalPrivacyControl === true) return true;
  const dnt = n.doNotTrack ?? w?.doNotTrack ?? n.msDoNotTrack;
  return dnt === "1" || dnt === "yes";
}

/** True only when the flag is on, we're in a browser, and the visitor hasn't opted out. */
export function analyticsActive(): boolean {
  return analyticsFlagOn() && typeof window !== "undefined" && !isOptedOut();
}

let sinkOverride: Sink | null = null;
export function setSink(sink: Sink | null): void {
  sinkOverride = sink;
}

function defaultSink(event: CleanEvent): void {
  if (process.env.NODE_ENV !== "production") {
    console.debug("[analytics]", event.name, event.props);
    return;
  }
  const body = JSON.stringify(event);
  try {
    void fetch(METRICS_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
      credentials: "omit",
    }).catch(() => undefined);
  } catch {
    /* analytics must never break the app */
  }
}

/** The one entry point. Returns true if an event was handed to the sink. */
export function track(name: EventName | (string & {}), props: Record<string, unknown> = {}): boolean {
  if (!analyticsActive()) return false;
  const event = cleanEvent(name, props);
  if (!event) return false;
  try {
    (sinkOverride ?? defaultSink)(event);
  } catch {
    return false;
  }
  return true;
}

/* ---------- device-local state (dates and flags only; never an identifier) ---------- */

export interface AnalyticsState {
  first?: string;
  daily?: Record<string, string>;
  sent?: string[];
  vote?: "yes" | "no";
}

export function readState(): AnalyticsState {
  try {
    const raw = window.localStorage.getItem(ANALYTICS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as AnalyticsState) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeState(state: AnalyticsState): void {
  try {
    window.localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: skip */
  }
}

/** Send at most once per device for this key. */
export function trackOnce(key: string, name: EventName, props: EventProps = {}): boolean {
  if (!analyticsActive()) return false;
  const state = readState();
  if (state.sent?.includes(key)) return false;
  const sent = track(name, props);
  if (sent) writeState({ ...state, sent: [...(state.sent ?? []), key] });
  return sent;
}

/** Send at most once per local day bucket for this key. */
export function trackDaily(key: string, name: EventName, props: EventProps, today: string): boolean {
  if (!analyticsActive()) return false;
  const state = readState();
  if (state.daily?.[key] === today) return false;
  const sent = track(name, props);
  if (sent) writeState({ ...state, daily: { ...(state.daily ?? {}), [key]: today } });
  return sent;
}

/* ---------- signals 1 and 2: visits, retention, standalone launches ---------- */

export function runVisitTracking(today: string, standalone: boolean): void {
  if (!analyticsActive()) return;
  let state = readState();
  if (!state.first) {
    writeState({ ...state, first: today });
    state = readState();
    trackOnce("first_visit", "first_visit");
  }
  const bucket = state.first ? retentionBucket(state.first, today) : null;
  if (bucket === "d1_7") trackOnce("returned_d1_7", "returned_d1_7");
  if (bucket === "d8_plus") trackOnce("returned_d8_plus", "returned_d8_plus");
  if (bucket === "d1_7" || bucket === "d8_plus") {
    const first = !readState().sent?.includes("first_return");
    if (trackDaily("returning_visit", "returning_visit", {
      display: standalone ? "standalone" : "browser",
      kind: first ? "first_return" : "repeat",
    }, today) && first) {
      const s = readState();
      writeState({ ...s, sent: [...(s.sent ?? []), "first_return"] });
    }
  }
  if (standalone) {
    trackDaily("launched_standalone", "launched_standalone", {}, today);
    trackOnce("a2hs_installed", "a2hs_installed", { via: "standalone_launch" });
  }
}

export function trackInstalled(via: "prompt" | "appinstalled"): void {
  trackOnce("a2hs_installed", "a2hs_installed", { via });
}

/* ---------- signal 3: reminders (no reminder feature exists yet) ---------- */

export function trackReminderPreference(optIn: boolean): void {
  track(optIn ? "reminder_optin" : "reminder_optout");
}

/** Call on landing. Counts a reminder open when the link carries ?src=reminder (once per day). */
export function trackReminderOpenFromUrl(search: string, today: string): void {
  if (new URLSearchParams(search).get("src") === "reminder") {
    trackDaily("reminder_open", "reminder_open", {}, today);
  }
}

/* ---------- signal 4: load failures (audio / art) ---------- */

export function areaFromPath(pathname: string): string {
  if (pathname === "/") return "home";
  const first = pathname.split("/")[1];
  if (first === "scene" || first === "book" || first === "read" || first === "collection" || first === "plans") return first;
  return "other";
}

export function mediaErrorReason(code: number | undefined): string {
  if (code === 1) return "aborted";
  if (code === 2) return "network";
  if (code === 3) return "decode";
  if (code === 4) return "unsupported";
  return "unknown";
}

const seenFailures = new Set<string>();
export function resetLoadFailureThrottle(): void {
  seenFailures.clear();
}

/** One event per kind+reason per page session, capped overall, so a bad connection can't flood. */
export function trackLoadFailure(kind: "audio" | "art", reason: string, pathname: string): boolean {
  if (!analyticsActive()) return false;
  const key = `${kind}|${reason}`;
  if (seenFailures.has(key) || seenFailures.size >= MAX_LOAD_FAILURES_PER_SESSION) return false;
  seenFailures.add(key);
  return track("load_failure", {
    kind,
    reason,
    area: areaFromPath(pathname),
    online: typeof navigator !== "undefined" && navigator.onLine === false ? "no" : "yes",
  });
}

/* ---------- signal 5: App Store interest (one optional vote per device) ---------- */

export function readAppStoreVote(): "yes" | "no" | null {
  if (typeof window === "undefined") return null;
  return readState().vote ?? null;
}

export function castAppStoreVote(answer: "yes" | "no"): boolean {
  if (!analyticsActive()) return false;
  if (readState().vote) return false;
  const sent = track("app_store_vote", { answer });
  if (sent) writeState({ ...readState(), vote: answer });
  return sent;
}
