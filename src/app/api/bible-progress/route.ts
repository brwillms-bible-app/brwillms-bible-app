import { NextResponse } from "next/server";
import { buildProgressStructure } from "@/lib/bibleProgressStructure";

/** The 66 books, which ones open today, and the verses each scene covers. No reader data, no Scripture text. */
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json(buildProgressStructure(), {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=86400" },
  });
}
