import { eventField, type CleanEvent } from "@/lib/analyticsSchema";

/** day (UTC, YYYY-MM-DD) -> counter field -> count */
export type DayCounts = Record<string, Record<string, number>>;

export interface MetricsStore {
  readonly kind: "memory" | "upstash";
  /** True when counts survive restarts and are shared across serverless instances. */
  readonly durable: boolean;
  record(day: string, event: CleanEvent): Promise<void>;
  counts(days: string[]): Promise<DayCounts>;
}

export class MemoryMetricsStore implements MetricsStore {
  readonly kind = "memory" as const;
  readonly durable = false;
  private data: DayCounts = {};

  async record(day: string, event: CleanEvent): Promise<void> {
    const field = eventField(event);
    const bucket = (this.data[day] ??= {});
    bucket[field] = (bucket[field] ?? 0) + 1;
  }

  async counts(days: string[]): Promise<DayCounts> {
    const out: DayCounts = {};
    for (const d of days) if (this.data[d]) out[d] = { ...this.data[d] };
    return out;
  }
}

const KEY_PREFIX = "emmaus:metrics:";
const TTL_SECONDS = 60 * 60 * 24 * 120;

/** Upstash / Vercel KV-compatible Redis over REST. Counters only (HINCRBY); no per-user data. */
export class UpstashMetricsStore implements MetricsStore {
  readonly kind = "upstash" as const;
  readonly durable = true;
  constructor(
    private readonly url: string,
    private readonly token: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  private async pipeline(commands: (string | number)[][]): Promise<{ result?: unknown; error?: string }[]> {
    const res = await this.fetchImpl(`${this.url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`metrics store ${res.status}`);
    return (await res.json()) as { result?: unknown; error?: string }[];
  }

  async record(day: string, event: CleanEvent): Promise<void> {
    const key = KEY_PREFIX + day;
    await this.pipeline([
      ["HINCRBY", key, eventField(event), 1],
      ["EXPIRE", key, TTL_SECONDS],
    ]);
  }

  async counts(days: string[]): Promise<DayCounts> {
    if (days.length === 0) return {};
    const rows = await this.pipeline(days.map((d) => ["HGETALL", KEY_PREFIX + d]));
    const out: DayCounts = {};
    days.forEach((d, i) => {
      const flat = rows[i]?.result;
      if (!Array.isArray(flat) || flat.length === 0) return;
      const bucket: Record<string, number> = {};
      for (let j = 0; j + 1 < flat.length; j += 2) bucket[String(flat[j])] = Number(flat[j + 1]) || 0;
      out[d] = bucket;
    });
    return out;
  }
}

/**
 * Picks the store from env var NAMES only (values are never logged):
 * UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or Vercel KV's KV_REST_API_URL + KV_REST_API_TOKEN.
 * Without them, an in-memory store is used (dev / preview smoke tests; not durable).
 */
export function createStore(env: Record<string, string | undefined> = process.env): MetricsStore {
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
  if (url && token) return new UpstashMetricsStore(url, token);
  return new MemoryMetricsStore();
}

const g = globalThis as { __emmausMetricsStore?: MetricsStore };
export function getStore(): MetricsStore {
  return (g.__emmausMetricsStore ??= createStore());
}
