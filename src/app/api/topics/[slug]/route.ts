import { NextResponse } from "next/server";
import { getTopicDetail } from "@/lib/topics/naves";

export const dynamic = "force-dynamic";

/** GET /api/topics/[slug] -> resolved Nave's topic subtopics and BSB-backed verse list. */
export async function GET(req: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const url = new URL(req.url);
  const maxRaw = Number(url.searchParams.get("maxRefs") ?? "48");
  const maxTotalRefs = Number.isFinite(maxRaw) ? Math.min(Math.max(maxRaw, 6), 120) : 48;
  const detail = getTopicDetail(slug, { maxTotalRefs });
  if (!detail) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } });
}
