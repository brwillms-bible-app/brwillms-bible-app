import { getRawBookIndex } from "@/lib/books";
import { isHiddenSceneId } from "@/lib/hiddenScenes";
import { parseReference } from "@/lib/bible/reference";
import { sceneTeaching } from "@/lib/sceneTeaching";

export const INLINE_SCENE_STYLES = ["editorial", "minimal", "expand"] as const;
export type InlineSceneStyle = (typeof INLINE_SCENE_STYLES)[number];
export const DEFAULT_INLINE_SCENE_STYLE: InlineSceneStyle = "editorial";

/** ?style=editorial|minimal|expand on John chapters; anything else (or missing) is the editorial default. */
export function parseInlineSceneStyle(value: string | string[] | undefined): InlineSceneStyle {
  const v = Array.isArray(value) ? value[0] : value;
  return (INLINE_SCENE_STYLES as readonly string[]).includes(v ?? "") ? (v as InlineSceneStyle) : DEFAULT_INLINE_SCENE_STYLE;
}

/**
 * John inline scene subheadings prototype (Barry, Dec 18, 2026). Scoped to the Gospel of John only:
 * every other book returns an empty list, so its chapter pages render exactly as before.
 */
export const INLINE_SCENE_HEADING_BOOKS: readonly string[] = ["john"];

export interface InlineSceneHeading {
  id: string;
  title: string;
  /** Verse in this chapter that the heading sits directly above. */
  beforeVerse: number;
  /** First and last verse of the scene inside this chapter (for the active highlight). */
  from: number;
  to: number;
  /** Full scene range, e.g. "John 2:1\u201312" or "John 7:53\u20138:11". */
  rangeLabel: string;
  thumbnail: string;
  /** Previous chapter when this scene started there (e.g. John 8 opens inside John 7:53\u20138:11). */
  continuedFrom?: number;
  /** Scene summary from the scene teaching data (synopsis). */
  summary?: string;
  /** Why it matters, from the scene teaching data. */
  whyItMatters?: string;
  /** Characters in the scene, from the scene teaching data. */
  who?: string[];
  /** Where, from the scene teaching data. */
  where?: string[];
}

export function inlineSceneHeadingsEnabled(slug: string): boolean {
  return INLINE_SCENE_HEADING_BOOKS.includes(slug);
}

function prettyRange(reference: string): string {
  return reference.replace(/(\d)-(\d)/g, "$1\u2013$2");
}

export function inlineSceneHeadings(slug: string, chapter: number, lastVerse?: number): InlineSceneHeading[] {
  if (!inlineSceneHeadingsEnabled(slug)) return [];
  const book = getRawBookIndex(slug);
  if (!book) return [];
  const out: InlineSceneHeading[] = [];
  for (const entry of [...book.scenes].sort((a, b) => a.order - b.order)) {
    if (entry.status !== "built" || isHiddenSceneId(entry.id)) continue;
    const parsed = parseReference(entry.reference ?? "");
    if (!parsed.ok) continue;
    const p = parsed.passage;
    if (chapter < p.startChapter || chapter > p.endChapter) continue;
    const startsHere = chapter === p.startChapter;
    const continued = !startsHere;
    // A carried-over scene gets its quiet "Continued from" heading at the top of the chapter.
    if (!startsHere && chapter !== p.startChapter + 1 && p.startChapter !== chapter) continue;
    const teaching = sceneTeaching(slug, entry.id);
    out.push({
      id: entry.id,
      ...(teaching
        ? { summary: teaching.synopsis, whyItMatters: teaching.whyItMatters, who: teaching.who, where: teaching.where }
        : {}),
      title: entry.title,
      beforeVerse: startsHere ? p.startVerse : 1,
      from: startsHere ? p.startVerse : 1,
      to: chapter === p.endChapter ? p.endVerse : (lastVerse ?? 999),
      rangeLabel: prettyRange(entry.reference),
      thumbnail: entry.thumbnail ?? `/art/john-${entry.id}.webp`,
      ...(continued ? { continuedFrom: chapter - 1 } : {}),
    });
  }
  return out.sort((a, b) => a.beforeVerse - b.beforeVerse);
}
