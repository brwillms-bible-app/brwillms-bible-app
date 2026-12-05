import { analyticsFlagOn } from "@/lib/analytics";
import { cleanEvent, eventField } from "@/lib/analyticsSchema";
import { utcDayStamp } from "@/lib/metricsSummary";
import { getStore } from "@/lib/metricsStore";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 512;

/**
 * Anonymous event intake. Validates against the allowlist, increments a counter, logs one
 * aggregate line. Never reads or stores IP, user agent, cookies or any identifier.
 */
export async function POST(request: Request): Promise<Response> {
  if (!analyticsFlagOn()) return new Response(null, { status: 404 });

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) return new Response(null, { status: 403 });
    } catch {
      return new Response(null, { status: 403 });
    }
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return new Response(null, { status: 413 });
  let parsed: { name?: unknown; props?: unknown };
  try {
    parsed = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const event = cleanEvent(parsed?.name, parsed?.props);
  if (!event) return new Response(null, { status: 400 });

  try {
    await getStore().record(utcDayStamp(), event);
  } catch {
    /* counting is best-effort */
  }
  console.log(`[metric] ${eventField(event)}`);
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}
