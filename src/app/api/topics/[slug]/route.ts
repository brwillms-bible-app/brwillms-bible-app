import { NextResponse } from "next/server";
import { getTopicDetail } from "@/lib/topics/naves";

export const dynamic = "force-dynamic";

/** GET /api/topics/[slug] -> resolved Nave's topic subtopics and BSB-backed verse list. */
export async function GET(req: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const url = new URL(req.url);
  const maxParam = url.searchParams.get("maxRefs");
  const maxRaw = Number(maxParam ?? "48");
  const maxTotalRefs = maxParam === "all" ? undefined : Number.isFinite(maxRaw) ? Math.min(Math.max(maxRaw, 6), 400) : 48;
  const detail = getTopicDetail(slug, maxTotalRefs ? { maxTotalRefs } : undefined);
  if (!detail) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } });
}
