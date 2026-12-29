import { getRawBookIndex } from "@/lib/books";
import { isHiddenSceneId } from "@/lib/hiddenScenes";
import { parseReference } from "@/lib/bible/reference";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { getScene } from "@/lib/content";
import { bsbBookChapter } from "@/lib/scripture/bsbGenesis";

export const INLINE_SCENE_STYLES = ["editorial", "minimal", "expand"] as const;
export type InlineSceneStyle = (typeof INLINE_SCENE_STYLES)[number];
export const DEFAULT_INLINE_SCENE_STYLE: InlineSceneStyle = "expand";

/** ?style=editorial|minimal|expand on all 8 built books chapters; anything else (or missing) is the expand default (Barry picked Expand, Dec 19, 2026). */
export function parseInlineSceneStyle(value: string | string[] | undefined): InlineSceneStyle {
  const v = Array.isArray(value) ? value[0] : value;
  return (INLINE_SCENE_STYLES as readonly string[]).includes(v ?? "") ? (v as InlineSceneStyle) : DEFAULT_INLINE_SCENE_STYLE;
}

/**
 * Inline scene subheadings prototype (Barry, Dec 18-19, 2026). Rolled out to all 8 built books (Barry, Dec 19, 2026):
 * every other book returns an empty list, so its chapter pages render exactly as before.
 */
export const INLINE_SCENE_HEADING_BOOKS: readonly string[] = ["genesis", "exodus", "leviticus", "deuteronomy", "joshua", "ruth", "luke", "john"];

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
  /** First verse of the scene in this chapter, exact BSB, for the wide scene panel's Key verse. */
  keyVerse?: { ref: string; text: string };
}

export function inlineSceneHeadingsEnabled(slug: string): boolean {
  return INLINE_SCENE_HEADING_BOOKS.includes(slug);
}

function prettyRange(reference: string): string {
  return reference.replace(/(\d)-(\d)/g, "$1\u2013$2");
}

/**
 * All built, non-hidden scenes covering this chapter for ANY book (including multi-chapter scenes
 * and text-only books like Romans). Used by the Chapter Study Dashboard Art tab.
 */
export function chapterStudyScenes(slug: string, chapter: number, lastVerse?: number): InlineSceneHeading[] {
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
    // A carried-over scene gets its quiet "Continued from" heading at the top of every later chapter it
    // covers (some Leviticus, Deuteronomy and Joshua scenes span three or more chapters).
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
      thumbnail: entry.thumbnail ?? getScene(entry.id)?.image ?? `/art/${slug}-${entry.id}.webp`,
      ...(continued ? { continuedFrom: chapter - 1 } : {}),
      ...(() => {
        const kvChapter = startsHere ? p.startChapter : chapter;
        const kvVerse = startsHere ? p.startVerse : 1;
        const v = bsbBookChapter(book.name, kvChapter)?.find((x) => x.verse === kvVerse);
        return v ? { keyVerse: { ref: `${book.name} ${kvChapter}:${kvVerse}`, text: v.text } } : {};
      })(),
    });
  }
  return out.sort((a, b) => a.beforeVerse - b.beforeVerse);
}

export function inlineSceneHeadings(slug: string, chapter: number, lastVerse?: number): InlineSceneHeading[] {
  if (!inlineSceneHeadingsEnabled(slug)) return [];
  return chapterStudyScenes(slug, chapter, lastVerse);
}
