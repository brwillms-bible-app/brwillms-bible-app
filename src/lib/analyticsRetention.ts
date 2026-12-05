/** On-device retention bucketing. Pure functions; dates are local YYYY-MM-DD stamps. */
export type RetentionBucket = "same_day" | "d1_7" | "d8_plus";

const STAMP = /^\d{4}-\d{2}-\d{2}$/;

export function daysBetween(fromStamp: string, toStamp: string): number | null {
  if (!STAMP.test(fromStamp) || !STAMP.test(toStamp)) return null;
  const a = Date.UTC(+fromStamp.slice(0, 4), +fromStamp.slice(5, 7) - 1, +fromStamp.slice(8, 10));
  const b = Date.UTC(+toStamp.slice(0, 4), +toStamp.slice(5, 7) - 1, +toStamp.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

export function retentionBucket(firstSeen: string, today: string): RetentionBucket | null {
  const d = daysBetween(firstSeen, today);
  if (d === null || d < 0) return null;
  if (d === 0) return "same_day";
  return d <= 7 ? "d1_7" : "d8_plus";
}
