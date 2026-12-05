/**
 * Shared (browser + server) allowlist for anonymous analytics events.
 * Every event and prop value is low-cardinality; anything not listed is dropped.
 * No identifiers, no URLs, no free text.
 */
export const AREAS = ["home", "scene", "book", "read", "collection", "plans", "other"] as const;

type Spec = Record<string, readonly string[]>;

export const EVENT_SPECS = {
  // Signal 2: retention (all sent at most once per device; computed on-device).
  first_visit: {},
  returned_d1_7: {},
  returned_d8_plus: {},
  // Signal 1: install rate. returning_visit is the denominator.
  returning_visit: { display: ["browser", "standalone"], kind: ["first_return", "repeat"] },
  launched_standalone: {},
  a2hs_installed: { via: ["prompt", "appinstalled", "standalone_launch"] },
  a2hs_prompt: { outcome: ["shown", "accepted", "dismissed"] },
  a2hs_card: { placement: ["home", "settings"], action: ["shown", "dismissed"] },
  a2hs_steps: { platform: ["ios", "other"], action: ["shown", "hidden"] },
  // Signal 3: reminders. No reminder feature exists yet: names reserved only.
  reminder_optin: {},
  reminder_optout: {},
  reminder_open: {},
  // Signal 4: offline / load failures.
  load_failure: {
    kind: ["audio", "art"],
    online: ["yes", "no"],
    reason: ["network", "decode", "unsupported", "aborted", "stalled", "unknown"],
    area: AREAS,
  },
  // Signal 5: one optional vote per device, in Settings only.
  app_store_vote: { answer: ["yes", "no"] },
} as const satisfies Record<string, Spec>;

export type EventName = keyof typeof EVENT_SPECS;
export type EventProps = Record<string, string>;

export const EVENT_NAMES = Object.keys(EVENT_SPECS) as EventName[];

export interface CleanEvent {
  name: EventName;
  props: EventProps;
}

/**
 * Validate against the allowlist. Returns a clean event or null.
 * Unknown props are stripped; a missing or invalid required prop drops the whole event.
 */
export function cleanEvent(name: unknown, props: unknown): CleanEvent | null {
  if (typeof name !== "string" || !Object.prototype.hasOwnProperty.call(EVENT_SPECS, name)) return null;
  const spec = EVENT_SPECS[name as EventName] as Spec;
  const input = props && typeof props === "object" ? (props as Record<string, unknown>) : {};
  const out: EventProps = {};
  for (const key of Object.keys(spec)) {
    const value = input[key];
    if (typeof value !== "string" || !spec[key].includes(value)) return null;
    out[key] = value;
  }
  return { name: name as EventName, props: out };
}

/** Stable counter field, e.g. `load_failure|area=scene|kind=art|online=no|reason=network`. */
export function eventField(event: CleanEvent): string {
  const keys = Object.keys(event.props).sort();
  return [event.name, ...keys.map((k) => `${k}=${event.props[k]}`)].join("|");
}

export function parseField(field: string): CleanEvent | null {
  const [name, ...rest] = field.split("|");
  const props: Record<string, string> = {};
  for (const part of rest) {
    const i = part.indexOf("=");
    if (i > 0) props[part.slice(0, i)] = part.slice(i + 1);
  }
  return cleanEvent(name, props);
}
