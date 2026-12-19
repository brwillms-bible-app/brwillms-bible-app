import { NextResponse } from "next/server";
import { keywordSearch } from "@/lib/verseJumpSearch";

export const dynamic = "force-dynamic";

/** GET /api/verse-search?q=shepherd -> matching painted scenes and BSB verses, each with its jump link. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json(keywordSearch(q), { headers: { "Cache-Control": "no-store" } });
}
