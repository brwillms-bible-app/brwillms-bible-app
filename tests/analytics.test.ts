import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ANALYTICS_STORAGE_KEY,
  areaFromPath,
  castAppStoreVote,
  isOptedOut,
  mediaErrorReason,
  readAppStoreVote,
  resetLoadFailureThrottle,
  runVisitTracking,
  setSink,
  track,
  trackLoadFailure,
  trackOnce,
  trackReminderOpenFromUrl,
} from "@/lib/analytics";
import { daysBetween, retentionBucket } from "@/lib/analyticsRetention";
import { cleanEvent, eventField, parseField, EVENT_NAMES } from "@/lib/analyticsSchema";
import type { CleanEvent } from "@/lib/analyticsSchema";

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

let sent: CleanEvent[];
function setup(nav: Record<string, unknown> = {}, flag: string | null = "1") {
  const storage = fakeStorage();
  vi.stubGlobal("window", { localStorage: storage });
  vi.stubGlobal("navigator", { onLine: true, ...nav });
  if (flag === null) delete process.env.NEXT_PUBLIC_ANALYTICS;
  else process.env.NEXT_PUBLIC_ANALYTICS = flag;
  sent = [];
  setSink((e) => void sent.push(e));
  resetLoadFailureThrottle();
  return storage;
}

afterEach(() => {
  setSink(null);
  vi.unstubAllGlobals();
  delete process.env.NEXT_PUBLIC_ANALYTICS;
});

describe("track helper", () => {
  it("is a no-op when the flag is off", () => {
    const storage = setup({}, null);
    expect(track("first_visit")).toBe(false);
    runVisitTracking("2026-12-01", false);
    expect(sent).toEqual([]);
    expect(storage.getItem(ANALYTICS_STORAGE_KEY)).toBeNull(); // writes nothing at all
  });

  it("is a no-op for any flag value other than 1", () => {
    setup({}, "true");
    expect(track("first_visit")).toBe(false);
  });

  it("sends nothing under Do Not Track or Global Privacy Control", () => {
    for (const nav of [{ doNotTrack: "1" }, { doNotTrack: "yes" }, { globalPrivacyControl: true }]) {
      const storage = setup(nav);
      expect(track("first_visit")).toBe(false);
      expect(castAppStoreVote("yes")).toBe(false);
      runVisitTracking("2026-12-01", true);
      expect(sent).toEqual([]);
      expect(storage.getItem(ANALYTICS_STORAGE_KEY)).toBeNull();
    }
  });

  it("treats DNT '0' as not opted out", () => {
    expect(isOptedOut({ doNotTrack: "0" } as Navigator)).toBe(false);
    expect(isOptedOut({ doNotTrack: "1" } as Navigator)).toBe(true);
    expect(isOptedOut({ globalPrivacyControl: true } as unknown as Navigator)).toBe(true);
  });

  it("drops events and props that are not on the allowlist", () => {
    setup();
    expect(track("page_view")).toBe(false);
    expect(track("app_store_vote", { answer: "maybe" })).toBe(false);
    expect(track("app_store_vote", {})).toBe(false);
    expect(track("app_store_vote", { answer: "yes", email: "a@b.c", userId: "42" })).toBe(true);
    expect(sent).toEqual([{ name: "app_store_vote", props: { answer: "yes" } }]);
  });

  it("only ever emits low-cardinality enum values", () => {
    expect(cleanEvent("load_failure", { kind: "art", online: "no", reason: "network", area: "/book/john/1?x=1" })).toBeNull();
    expect(cleanEvent("load_failure", { kind: "art", online: "no", reason: "network", area: "scene" })).not.toBeNull();
    expect(EVENT_NAMES.length).toBeGreaterThan(10);
  });

  it("round-trips counter fields", () => {
    const e = cleanEvent("load_failure", { kind: "audio", online: "yes", reason: "stalled", area: "book" })!;
    expect(eventField(e)).toBe("load_failure|area=book|kind=audio|online=yes|reason=stalled");
    expect(parseField(eventField(e))).toEqual(e);
    expect(parseField("nope|a=b")).toBeNull();
  });
});

describe("retention bucketing", () => {
  it("computes day differences across month boundaries", () => {
    expect(daysBetween("2026-11-28", "2026-12-02")).toBe(4);
    expect(daysBetween("bad", "2026-12-02")).toBeNull();
  });
  it("buckets same day, 1-7 days and 8+ days", () => {
    expect(retentionBucket("2026-12-01", "2026-12-01")).toBe("same_day");
    expect(retentionBucket("2026-12-01", "2026-12-02")).toBe("d1_7");
    expect(retentionBucket("2026-12-01", "2026-12-08")).toBe("d1_7");
    expect(retentionBucket("2026-12-01", "2026-12-09")).toBe("d8_plus");
    expect(retentionBucket("2026-12-05", "2026-12-01")).toBeNull();
  });
});

describe("once-only and per-day logic", () => {
  beforeEach(() => void setup());

  it("first_visit fires once, then returned_d1_7 once, then returned_d8_plus once", () => {
    runVisitTracking("2026-12-01", false);
    runVisitTracking("2026-12-01", false);
    expect(sent.map((e) => e.name)).toEqual(["first_visit"]);

    runVisitTracking("2026-12-03", false);
    runVisitTracking("2026-12-04", false);
    const names = sent.map((e) => e.name);
    expect(names.filter((n) => n === "returned_d1_7")).toHaveLength(1);
    expect(names.filter((n) => n === "first_visit")).toHaveLength(1);

    runVisitTracking("2026-12-12", false);
    runVisitTracking("2026-12-20", false);
    expect(sent.filter((e) => e.name === "returned_d8_plus")).toHaveLength(1);
  });

  it("sends returning_visit once per day, marking only the first return", () => {
    runVisitTracking("2026-12-01", false);
    runVisitTracking("2026-12-02", false);
    runVisitTracking("2026-12-02", false);
    runVisitTracking("2026-12-03", false);
    const visits = sent.filter((e) => e.name === "returning_visit").map((e) => e.props.kind);
    expect(visits).toEqual(["first_return", "repeat"]);
  });

  it("counts a device that first returns after a week only as d8_plus", () => {
    runVisitTracking("2026-12-01", false);
    runVisitTracking("2026-12-15", false);
    expect(sent.map((e) => e.name)).not.toContain("returned_d1_7");
    expect(sent.map((e) => e.name)).toContain("returned_d8_plus");
  });

  it("standalone launches: daily launched_standalone and one a2hs_installed", () => {
    runVisitTracking("2026-12-01", true);
    runVisitTracking("2026-12-01", true);
    runVisitTracking("2026-12-02", true);
    expect(sent.filter((e) => e.name === "launched_standalone")).toHaveLength(2);
    expect(sent.filter((e) => e.name === "a2hs_installed")).toHaveLength(1);
    expect(trackOnce("a2hs_installed", "a2hs_installed", { via: "appinstalled" })).toBe(false);
  });

  it("stores only dates and flags, never an identifier", () => {
    runVisitTracking("2026-12-01", false);
    const raw = (window as unknown as { localStorage: Storage }).localStorage.getItem(ANALYTICS_STORAGE_KEY)!;
    expect(JSON.parse(raw)).toEqual({ first: "2026-12-01", sent: ["first_visit"] });
  });

  it("one App Store vote per device", () => {
    expect(readAppStoreVote()).toBeNull();
    expect(castAppStoreVote("yes")).toBe(true);
    expect(castAppStoreVote("no")).toBe(false);
    expect(readAppStoreVote()).toBe("yes");
    expect(sent.filter((e) => e.name === "app_store_vote")).toEqual([{ name: "app_store_vote", props: { answer: "yes" } }]);
  });

  it("counts a reminder open only with ?src=reminder, once per day", () => {
    trackReminderOpenFromUrl("?src=other", "2026-12-01");
    expect(sent).toEqual([]);
    trackReminderOpenFromUrl("?src=reminder", "2026-12-01");
    trackReminderOpenFromUrl("?src=reminder", "2026-12-01");
    expect(sent.map((e) => e.name)).toEqual(["reminder_open"]);
  });
});

describe("load failures", () => {
  it("reports kind, online state, coarse reason and area only, throttled per session", () => {
    setup({ onLine: false });
    expect(trackLoadFailure("audio", mediaErrorReason(2), "/book/john/1")).toBe(true);
    expect(trackLoadFailure("audio", "network", "/book/john/1")).toBe(false);
    expect(trackLoadFailure("art", "network", "/scene/the-word-became-flesh")).toBe(true);
    expect(sent).toEqual([
      { name: "load_failure", props: { kind: "audio", online: "no", reason: "network", area: "book" } },
      { name: "load_failure", props: { kind: "art", online: "no", reason: "network", area: "scene" } },
    ]);
    expect(JSON.stringify(sent)).not.toContain("the-word-became-flesh");
  });

  it("maps media error codes and paths coarsely", () => {
    expect(["1", "2", "3", "4", undefined].map((c) => mediaErrorReason(c ? Number(c) : undefined))).toEqual([
      "aborted", "network", "decode", "unsupported", "unknown",
    ]);
    expect(areaFromPath("/")).toBe("home");
    expect(areaFromPath("/read/john/3")).toBe("read");
    expect(areaFromPath("/whatever")).toBe("other");
  });
});
