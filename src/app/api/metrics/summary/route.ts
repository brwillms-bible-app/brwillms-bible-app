import { analyticsFlagOn } from "@/lib/analytics";
import { checkSummaryKey, SUMMARY_KEY_ENV, SUMMARY_KEY_HEADER } from "@/lib/metricsAuth";
import { getStore } from "@/lib/metricsStore";
import {
  changeBetween,
  dayRange,
  headline,
  previousRange,
  summarizeSignals,
  totalCounts,
  utcDayStamp,
} from "@/lib/metricsSummary";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

/**
 * GET /api/metrics/summary?from=YYYY-MM-DD&to=YYYY-MM-DD[&compare=prev]
 * Read-only aggregate counts. Requires header `x-metrics-key` matching env METRICS_SUMMARY_KEY.
 * Days are UTC. Defaults to the last 7 full days.
 */
export async function GET(request: Request): Promise<Response> {
  if (!analyticsFlagOn()) return new Response(null, { status: 404 });
  const auth = checkSummaryKey(request.headers.get(SUMMARY_KEY_HEADER), process.env[SUMMARY_KEY_ENV]);
  if (auth === "disabled") return new Response(null, { status: 404 });
  if (auth === "denied") return json({ error: "unauthorized" }, 401);

  const url = new URL(request.url);
  const today = utcDayStamp();
  const yesterday = utcDayStamp(new Date(Date.now() - 86_400_000));
  const sixBack = utcDayStamp(new Date(Date.now() - 7 * 86_400_000));
  const to = url.searchParams.get("to") ?? yesterday;
  const from = url.searchParams.get("from") ?? sixBack;
  const days = dayRange(from, to);
  if (!days) return json({ error: "invalid range (YYYY-MM-DD, from <= to, at most 92 days)" }, 400);

  const store = getStore();
  const current = summarizeSignals(totalCounts(await store.counts(days), days));
  const body: Record<string, unknown> = {
    from,
    to,
    generatedOn: today,
    store: { kind: store.kind, durable: store.durable },
    signals: current,
  };

  if (url.searchParams.get("compare") === "prev") {
    const prevRange = previousRange(from, to);
    const prevDays = prevRange ? dayRange(prevRange.from, prevRange.to) : null;
    if (prevRange && prevDays) {
      const previous = summarizeSignals(totalCounts(await store.counts(prevDays), prevDays));
      body.previous = { ...prevRange, signals: previous };
      body.change = changeBetween(headline(current), headline(previous));
    }
  }
  body.notes = [
    "Counts are anonymous per-device events; there are no user IDs.",
    "retention7d = returned_d1_7 / first_visit within the same period (a cohort approximation).",
    "installRate = a2hs_installed / returning devices (first_return).",
  ];
  return json(body);
}
