import { getRawBookIndex, listBookSlugs, type BookSceneEntry } from "@/lib/books";
import { scenes as contentScenes } from "@/lib/content";
import { isHiddenSceneId } from "@/lib/hiddenScenes";
import { parseReference } from "@/lib/bible/reference";
import { readableTextHref } from "@/lib/plainReading";

/**
 * Chapter-first resume (Option B). A resume entry never opens the scene page: it opens the
 * chapter reader at the verse where the reader stopped. A scene only appears as a link chip
 * under the chapter title ("View the scene: ...").
 *
 * This module is pure (no browser APIs) so the same mapping serves the server page, client
 * components and the inline launch script.
 */

export interface SceneSpan {
  sceneId: string;
  title: string;
  slug: string;
  startChapter: number;
  startVerse: number;
  endChapter: number;
  endVerse: number;
}

/** A built scene as it lies inside one chapter (from/to are verse numbers within that chapter). */
export interface ChapterScene {
  id: string;
  title: string;
  from: number;
  to: number;
}

/** Open-ended "to" for a scene that continues past the end of the chapter. */
export const TO_END_OF_CHAPTER = 999;

export function spanForEntry(slug: string, entry: Pick<BookSceneEntry, "id" | "title" | "reference">): SceneSpan | null {
  const parsed = parseReference(entry.reference ?? "");
  if (!parsed.ok) return null;
  const p = parsed.passage;
  return {
    sceneId: entry.id,
    title: entry.title,
    slug,
    startChapter: p.startChapter,
    startVerse: p.startVerse,
    endChapter: p.endChapter,
    endVerse: p.endVerse,
  };
}

let spanCache: Map<string, SceneSpan> | undefined;

function allSpans(): Map<string, SceneSpan> {
  if (spanCache) return spanCache;
  const map = new Map<string, SceneSpan>();
  for (const slug of listBookSlugs()) {
    const book = getRawBookIndex(slug);
    if (!book) continue;
    for (const entry of book.scenes) {
      const span = spanForEntry(slug, entry);
      if (span && !map.has(entry.id)) map.set(entry.id, span);
    }
  }
  // Hidden duplicate scenes live only in scenes.json. They are never listed, but a saved position or
  // listen resume on one still maps to its chapter instead of falling back to the scene page.
  for (const scene of contentScenes) {
    if (!isHiddenSceneId(scene.id) || map.has(scene.id)) continue;
    const slug = listBookSlugs().find((key) => getRawBookIndex(key)?.name === scene.book);
    if (!slug) continue;
    const span = spanForEntry(slug, { id: scene.id, title: scene.title, reference: scene.passage });
    if (span) map.set(scene.id, span);
  }
  spanCache = map;
  return map;
}

export function sceneSpanForId(sceneId: string): SceneSpan | null {
  return allSpans().get(sceneId) ?? null;
}

/** Which chapter a (scene, verse) pair lives in. Scenes that cross a chapter (John 7:53-8:11) use the verse number to choose. */
export function chapterForSceneVerse(span: SceneSpan, verse?: number): { chapter: number; verse: number } {
  if (!verse || verse < 1) return { chapter: span.startChapter, verse: span.startVerse };
  if (span.startChapter === span.endChapter) {
    const inside = verse >= span.startVerse && verse <= span.endVerse;
    return { chapter: span.startChapter, verse: inside ? verse : span.startVerse };
  }
  if (verse >= span.startVerse) return { chapter: span.startChapter, verse };
  if (verse <= span.endVerse) return { chapter: span.endChapter, verse };
  return { chapter: span.startChapter, verse: span.startVerse };
}

/** `/book/genesis/1#v6` (bundled text) or `/read/...`; null when the book has no readable chapter page. */
export function chapterHref(slug: string, chapter: number, verse?: number): string | null {
  const base = readableTextHref(slug, chapter);
  if (!base) return null;
  return verse && verse > 0 ? `${base}#v${verse}` : base;
}

/** Chapter reader target for a scene (and the verse the reader was on in it), or null when it cannot be mapped. */
export function chapterHrefForScene(sceneId: string, verse?: number | null): string | null {
  const span = sceneSpanForId(sceneId);
  if (!span) return null;
  const at = chapterForSceneVerse(span, verse ?? undefined);
  return chapterHref(span.slug, at.chapter, at.verse);
}

export function verseFromHrefHash(href: string): number | undefined {
  const m = /#v(\d+)$/.exec(href);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

/**
 * Turn any stored resume href into a chapter reader href. Chapter hrefs pass through; a scene
 * href (older saved positions, or a scene the reader was in) becomes its chapter at the verse.
 * Unknown scenes keep their own href so a resume never dead-ends.
 */
export function chapterResumeHref(href: string, verse?: number | null): string {
  const m = /^\/scene\/([A-Za-z0-9-]+)(?:[?#].*)?$/.exec(href);
  if (!m) return href;
  const v = verse ?? verseFromHrefHash(href);
  return chapterHrefForScene(m[1], v) ?? href;
}

/** Built scenes that cover part of this chapter, in story order, for the "View the scene" chip. */
export function scenesForChapter(slug: string, chapter: number): ChapterScene[] {
  const book = getRawBookIndex(slug);
  if (!book) return [];
  const out: ChapterScene[] = [];
  const ordered = [...book.scenes].sort((a, b) => a.order - b.order);
  for (const entry of ordered) {
    if (entry.status !== "built") continue;
    const span = spanForEntry(slug, entry);
    if (!span) continue;
    if (chapter < span.startChapter || chapter > span.endChapter) continue;
    out.push({
      id: entry.id,
      title: entry.title,
      from: chapter === span.startChapter ? span.startVerse : 1,
      to: chapter === span.endChapter ? span.endVerse : TO_END_OF_CHAPTER,
    });
  }
  return out;
}

/** The scene that contains this verse, or undefined when no built scene covers it (then no chip). */
export function sceneForVerse(scenes: readonly ChapterScene[], verse: number): ChapterScene | undefined {
  if (!Number.isInteger(verse) || verse < 1) return undefined;
  return scenes.find((scene) => verse >= scene.from && verse <= scene.to);
}

/**
 * The verse the chip follows: the #vN the reader landed on, otherwise the chapter's first verse.
 */
export function chipVerseFromHash(hash: string): number {
  const m = /^#v(\d+)$/.exec(hash || "");
  if (!m) return 1;
  const n = Number(m[1]);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** Compact scene → chapter table for the inline launch script (cannot import modules). */
export function launchSceneTable(): Record<string, [string, number, number, number, number]> {
  const table: Record<string, [string, number, number, number, number]> = {};
  for (const span of allSpans().values()) {
    const base = readableTextHref(span.slug, span.startChapter);
    if (!base) continue;
    const prefix = base.startsWith("/read/") ? "r" : "b";
    table[span.sceneId] = [`${prefix}${span.slug}`, span.startChapter, span.startVerse, span.endChapter, span.endVerse];
  }
  return table;
}
