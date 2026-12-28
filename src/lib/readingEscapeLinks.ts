import { getRawBookIndex } from "@/lib/books";
import { bookTimeline, bookTimelineWholeHref } from "@/lib/bookTimeline";
import { chapterHrefForScene, sceneSpanForId } from "@/lib/resumeChapter";

/**
 * Escape links between the two readers (Barry approved the trio's cleaner version, Dec 18, 2026).
 * Chapter pages keep their verse-aware "View the scene: <title>" chip. Scene pages get the missing
 * reverse link, "Read <Book> <chapter>", which opens the chapter reader at the scene's first verse
 * (#vN, the same anchor resume links and person profiles use). Both pages get one small, separate
 * "Timeline" link to the whole-Bible Timeline with this book marked "You are here"
 * (the standalone per-book timeline page was retired, Dec 28, 2026). Pure (no browser APIs) so pages and tests share it.
 */

export interface EscapeLink {
  href: string;
  label: string;
}

/** "Read John 2" -> /book/john/2#v1 (the scene's starting verse), or null when the scene has no readable chapter. */
export function readChapterLinkForScene(sceneId: string): EscapeLink | null {
  const span = sceneSpanForId(sceneId);
  const href = chapterHrefForScene(sceneId);
  if (!span || !href) return null;
  const name = getRawBookIndex(span.slug)?.name;
  if (!name) return null;
  return { href, label: `Read ${name} ${span.startChapter}` };
}

/** "Timeline" -> /timeline?book=<slug>&view=whole#you-are-here, or null when that book has no timeline. */
export function timelineLinkForBook(slug: string | undefined | null): EscapeLink | null {
  if (!slug || !bookTimeline(slug)) return null;
  return { href: bookTimelineWholeHref(slug), label: "Timeline" };
}
