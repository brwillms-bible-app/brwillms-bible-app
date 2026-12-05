import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanEvent } from "@/lib/analyticsSchema";
import { checkSummaryKey } from "@/lib/metricsAuth";
import { MemoryMetricsStore, UpstashMetricsStore, createStore } from "@/lib/metricsStore";
import { changeBetween, dayRange, headline, previousRange, summarizeSignals, totalCounts } from "@/lib/metricsSummary";
import { POST } from "@/app/api/metrics/route";
import { GET } from "@/app/api/metrics/summary/route";

const ev = (name: string, props: Record<string, string> = {}) => cleanEvent(name, props)!;

async function seed(store: MemoryMetricsStore, day: string, rows: [string, Record<string, string>, number][]) {
  for (const [name, props, n] of rows) for (let i = 0; i < n; i++) await store.record(day, ev(name, props));
}

describe("range helpers", () => {
  it("builds inclusive ranges and the previous equal period", () => {
    expect(dayRange("2026-11-30", "2026-12-02")).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
    expect(dayRange("2026-12-02", "2026-11-30")).toBeNull();
    expect(dayRange("2026-01-01", "2026-12-31")).toBeNull();
    expect(previousRange("2026-11-23", "2026-11-29")).toEqual({ from: "2026-11-16", to: "2026-11-22" });
  });
});

describe("summary", () => {
  it("computes rates per signal and marks reminders not capturable", async () => {
    const store = new MemoryMetricsStore();
    await seed(store, "2026-11-24", [
      ["first_visit", {}, 20],
      ["returned_d1_7", {}, 8],
      ["returning_visit", { display: "browser", kind: "first_return" }, 10],
      ["returning_visit", { display: "browser", kind: "repeat" }, 30],
      ["a2hs_installed", { via: "prompt" }, 2],
      ["a2hs_installed", { via: "standalone_launch" }, 1],
      ["a2hs_prompt", { outcome: "shown" }, 3],
      ["a2hs_prompt", { outcome: "accepted" }, 2],
      ["load_failure", { kind: "audio", online: "no", reason: "network", area: "book" }, 4],
      ["load_failure", { kind: "art", online: "yes", reason: "network", area: "scene" }, 1],
      ["app_store_vote", { answer: "yes" }, 3],
      ["app_store_vote", { answer: "no" }, 1],
    ]);
    const days = ["2026-11-24", "2026-11-25"];
    const s = summarizeSignals(totalCounts(await store.counts(days), days));
    expect(s.retention).toMatchObject({ newDevices: 20, returnedD1to7: 8, retention7d: 0.4 });
    expect(s.install).toMatchObject({ installs: 3, returningDevices: 10, installRate: 0.3 });
    expect(s.install.prompt).toEqual({ shown: 3, accepted: 2, dismissed: 0 });
    expect(s.reminders.capturable).toBe(false);
    expect(s.offlineFailures).toMatchObject({ total: 5, byKind: { audio: 4, art: 1 }, whileOffline: 4, whileOnline: 1 });
    expect(s.appStore).toEqual({ yes: 3, no: 1, total: 4, yesShare: 0.75 });
  });

  it("returns null rates with no data and reports week-over-week change", () => {
    const empty = summarizeSignals({});
    expect(empty.install.installRate).toBeNull();
    const a = { ...headline(empty), installs: 5, retention7d: 0.5 };
    const b = { ...headline(empty), installs: 2, retention7d: 0.3 };
    expect(changeBetween(a, b)).toMatchObject({ installs: 3, retention7d: 0.2, installRate: null });
  });

  it("flips reminders to capturable once events exist", () => {
    expect(summarizeSignals({ "reminder_optin": 2 }).reminders).toMatchObject({ capturable: true, optIn: 2 });
  });
});

describe("summary auth", () => {
  it("disabled without env, denied on mismatch, ok on match", () => {
    expect(checkSummaryKey("x", undefined)).toBe("disabled");
    expect(checkSummaryKey(null, "k")).toBe("denied");
    expect(checkSummaryKey("nope", "k")).toBe("denied");
    expect(checkSummaryKey("k", "k")).toBe("ok");
  });
});

describe("stores", () => {
  it("picks memory without env and upstash with env names", () => {
    expect(createStore({}).kind).toBe("memory");
    expect(createStore({ UPSTASH_REDIS_REST_URL: "https://x", UPSTASH_REDIS_REST_TOKEN: "t" }).kind).toBe("upstash");
    expect(createStore({ KV_REST_API_URL: "https://x", KV_REST_API_TOKEN: "t" }).kind).toBe("upstash");
  });

  it("upstash store issues HINCRBY and parses HGETALL via REST pipeline", async () => {
    const calls: unknown[] = [];
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      calls.push(body);
      const result = body[0][0] === "HGETALL" ? [{ result: ["first_visit", "3"] }] : [{ result: 1 }, { result: 1 }];
      return new Response(JSON.stringify(result), { status: 200 });
    });
    const store = new UpstashMetricsStore("https://r.example", "tok", fetchMock as unknown as typeof fetch);
    await store.record("2026-12-01", ev("first_visit"));
    expect(calls[0]).toEqual([["HINCRBY", "emmaus:metrics:2026-12-01", "first_visit", 1], ["EXPIRE", "emmaus:metrics:2026-12-01", 10368000]]);
    expect(await store.counts(["2026-12-01"])).toEqual({ "2026-12-01": { first_visit: 3 } });
  });
});

describe("routes", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_ANALYTICS = "1";
    process.env.METRICS_SUMMARY_KEY = "test-key";
    (globalThis as { __emmausMetricsStore?: unknown }).__emmausMetricsStore = new MemoryMetricsStore();
    vi.spyOn(console, "log").mockImplementation(() => undefined);
  });
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_ANALYTICS;
    delete process.env.METRICS_SUMMARY_KEY;
    vi.restoreAllMocks();
  });

  const post = (body: unknown, headers: Record<string, string> = {}) =>
    POST(new Request("https://app.test/api/metrics", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers }));
  const get = (qs: string, key?: string) =>
    GET(new Request(`https://app.test/api/metrics/summary${qs}`, { headers: key ? { "x-metrics-key": key } : {} }));

  it("POST validates, counts, and rejects junk and cross-origin", async () => {
    expect((await post({ name: "first_visit", props: {} })).status).toBe(204);
    expect((await post({ name: "nope", props: {} })).status).toBe(400);
    expect((await post("not json")).status).toBe(400);
    expect((await post("x".repeat(600))).status).toBe(413);
    expect((await post({ name: "first_visit", props: {} }, { origin: "https://evil.test" })).status).toBe(403);
    const today = new Date().toISOString().slice(0, 10);
    const res = await get(`?from=${today}&to=${today}`, "test-key");
    const json = await res.json();
    expect(json.signals.retention.newDevices).toBe(1);
    expect(json.store).toEqual({ kind: "memory", durable: false });
  });

  it("POST is 404 when the flag is off", async () => {
    delete process.env.NEXT_PUBLIC_ANALYTICS;
    expect((await post({ name: "first_visit", props: {} })).status).toBe(404);
  });

  it("summary needs the key, validates range, and supports compare=prev", async () => {
    expect((await get("", undefined)).status).toBe(401);
    expect((await get("", "wrong")).status).toBe(401);
    expect((await get("?from=2026-12-05&to=2026-12-01", "test-key")).status).toBe(400);
    const ok = await (await get("?from=2026-11-24&to=2026-11-30&compare=prev", "test-key")).json();
    expect(ok.previous).toMatchObject({ from: "2026-11-17", to: "2026-11-23" });
    expect(ok.change).toBeTruthy();
    delete process.env.METRICS_SUMMARY_KEY;
    expect((await get("", "test-key")).status).toBe(404);
  });
});
