import { parseField } from "@/lib/analyticsSchema";
import { daysBetween } from "@/lib/analyticsRetention";
import type { DayCounts } from "@/lib/metricsStore";

export const MAX_RANGE_DAYS = 92;

export function utcDayStamp(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function addDays(stamp: string, n: number): string {
  const d = new Date(`${stamp}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return utcDayStamp(d);
}

/** Inclusive list of day stamps, or null when the range is invalid or too long. */
export function dayRange(from: string, to: string): string[] | null {
  const span = daysBetween(from, to);
  if (span === null || span < 0 || span + 1 > MAX_RANGE_DAYS) return null;
  return Array.from({ length: span + 1 }, (_, i) => addDays(from, i));
}

/** The equally long period immediately before [from, to]. */
export function previousRange(from: string, to: string): { from: string; to: string } | null {
  const span = daysBetween(from, to);
  if (span === null || span < 0) return null;
  return { from: addDays(from, -(span + 1)), to: addDays(from, -1) };
}

export type Totals = Record<string, number>;

export function totalCounts(counts: DayCounts, days: string[]): Totals {
  const totals: Totals = {};
  for (const d of days) for (const [field, n] of Object.entries(counts[d] ?? {})) totals[field] = (totals[field] ?? 0) + n;
  return totals;
}

function rate(num: number, den: number): number | null {
  return den > 0 ? Math.round((num / den) * 1000) / 1000 : null;
}

/** Sum of all fields for an event whose props match every entry in `where`. */
function sum(totals: Totals, name: string, where: Record<string, string> = {}): number {
  let n = 0;
  for (const [field, count] of Object.entries(totals)) {
    const e = parseField(field);
    if (!e || e.name !== name) continue;
    if (Object.entries(where).every(([k, v]) => e.props[k] === v)) n += count;
  }
  return n;
}

function breakdown(totals: Totals, name: string, prop: string, where: Record<string, string> = {}): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [field, count] of Object.entries(totals)) {
    const e = parseField(field);
    if (!e || e.name !== name) continue;
    if (!Object.entries(where).every(([k, v]) => e.props[k] === v)) continue;
    out[e.props[prop]] = (out[e.props[prop]] ?? 0) + count;
  }
  return out;
}

export interface SignalSummary {
  install: {
    installs: number;
    returningDevices: number;
    installRate: number | null;
    via: Record<string, number>;
    prompt: { shown: number; accepted: number; dismissed: number };
    standaloneLaunchDays: number;
    iosStepsShown: number;
    iosStepsHidden: number;
  };
  retention: {
    newDevices: number;
    returnedD1to7: number;
    returnedD8plus: number;
    retention7d: number | null;
  };
  reminders: {
    capturable: boolean;
    note?: string;
    optIn: number;
    optOut: number;
    opens: number;
  };
  offlineFailures: {
    total: number;
    byKind: Record<string, number>;
    byReason: Record<string, number>;
    whileOffline: number;
    whileOnline: number;
  };
  appStore: { yes: number; no: number; total: number; yesShare: number | null };
}

export function summarizeSignals(totals: Totals): SignalSummary {
  const installs = sum(totals, "a2hs_installed");
  const returning = sum(totals, "returning_visit", { kind: "first_return" });
  const newDevices = sum(totals, "first_visit");
  const d17 = sum(totals, "returned_d1_7");
  const d8 = sum(totals, "returned_d8_plus");
  const optIn = sum(totals, "reminder_optin");
  const optOut = sum(totals, "reminder_optout");
  const opens = sum(totals, "reminder_open");
  const yes = sum(totals, "app_store_vote", { answer: "yes" });
  const no = sum(totals, "app_store_vote", { answer: "no" });
  const failures = sum(totals, "load_failure");
  const reminderSeen = optIn + optOut + opens > 0;
  return {
    install: {
      installs,
      returningDevices: returning,
      installRate: rate(installs, returning),
      via: breakdown(totals, "a2hs_installed", "via"),
      prompt: {
        shown: sum(totals, "a2hs_prompt", { outcome: "shown" }),
        accepted: sum(totals, "a2hs_prompt", { outcome: "accepted" }),
        dismissed: sum(totals, "a2hs_prompt", { outcome: "dismissed" }),
      },
      standaloneLaunchDays: sum(totals, "launched_standalone"),
      iosStepsShown: sum(totals, "a2hs_steps", { platform: "ios", action: "shown" }),
      iosStepsHidden: sum(totals, "a2hs_steps", { platform: "ios", action: "hidden" }),
    },
    retention: {
      newDevices,
      returnedD1to7: d17,
      returnedD8plus: d8,
      retention7d: rate(d17, newDevices),
    },
    reminders: reminderSeen
      ? { capturable: true, optIn, optOut, opens }
      : { capturable: false, note: "not capturable yet: no reminder feature exists", optIn, optOut, opens },
    offlineFailures: {
      total: failures,
      byKind: breakdown(totals, "load_failure", "kind"),
      byReason: breakdown(totals, "load_failure", "reason"),
      whileOffline: sum(totals, "load_failure", { online: "no" }),
      whileOnline: sum(totals, "load_failure", { online: "yes" }),
    },
    appStore: { yes, no, total: yes + no, yesShare: rate(yes, yes + no) },
  };
}

/** Flat headline numbers used for week-over-week change. */
export function headline(s: SignalSummary): Record<string, number | null> {
  return {
    newDevices: s.retention.newDevices,
    retention7d: s.retention.retention7d,
    installs: s.install.installs,
    installRate: s.install.installRate,
    reminderOptIn: s.reminders.capturable ? s.reminders.optIn : null,
    reminderOpens: s.reminders.capturable ? s.reminders.opens : null,
    audioFailures: s.offlineFailures.byKind.audio ?? 0,
    artFailures: s.offlineFailures.byKind.art ?? 0,
    appStoreYes: s.appStore.yes,
    appStoreNo: s.appStore.no,
    appStoreYesShare: s.appStore.yesShare,
  };
}

export function changeBetween(
  current: Record<string, number | null>,
  previous: Record<string, number | null>,
): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const k of Object.keys(current)) {
    const a = current[k];
    const b = previous[k];
    out[k] = a === null || b === null || b === undefined ? null : Math.round((a - b) * 1000) / 1000;
  }
  return out;
}
