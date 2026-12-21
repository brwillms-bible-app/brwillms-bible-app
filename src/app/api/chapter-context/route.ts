import { NextResponse } from "next/server";
import { getChapterContext } from "@/lib/scripture/chapterContext";

export const dynamic = "force-dynamic";

/** GET /api/chapter-context?book=romans&chapter=8 -> official BSB verses for live in-pane context reading. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const book = (url.searchParams.get("book") ?? "").trim();
  const chapter = Number(url.searchParams.get("chapter") ?? "");
  if (!book || !Number.isFinite(chapter) || chapter < 1 || chapter > 150) {
    return NextResponse.json(
      { error: "Provide valid book and chapter parameters." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  const data = getChapterContext(book, Math.floor(chapter));
  if (!data) {
    return NextResponse.json(
      { error: "Chapter not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
