import { NextResponse } from "next/server";
import { searchTopics } from "@/lib/topics/naves";

export const dynamic = "force-dynamic";

/** GET /api/topics?q=forgiveness -> matching Nave's Topical Bible subjects. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";
  const limitRaw = Number(url.searchParams.get("limit") ?? "10");
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 25) : 10;
  return NextResponse.json(
    { query: q.trim(), topics: searchTopics(q, limit) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
