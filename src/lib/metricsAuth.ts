import { timingSafeEqual } from "node:crypto";

export const SUMMARY_KEY_ENV = "METRICS_SUMMARY_KEY";
export const SUMMARY_KEY_HEADER = "x-metrics-key";

/** "disabled" when the env var is unset (route 404s); otherwise constant-time compare. */
export function checkSummaryKey(provided: string | null, expected: string | undefined): "ok" | "denied" | "disabled" {
  if (!expected) return "disabled";
  if (!provided) return "denied";
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b) ? "ok" : "denied";
}
