/**
 * Which painting stands for each chapter: the first scene (in story order) that starts in that chapter and has art.
 * A scene that runs across chapters belongs to the chapter it starts in. Chapters with no painted scene are left out.
 */
export interface ChapterArt {
  sceneId: string;
  title: string;
  thumbnail: string;
}

export function startChapterOf(reference: string): number | null {
  const m = reference.match(/(\d+):\d+/);
  return m ? Number(m[1]) : null;
}

export function chapterArtMap(
  scenes: readonly { id: string; title: string; reference: string; thumbnail?: string | null }[],
): Map<number, ChapterArt> {
  const out = new Map<number, ChapterArt>();
  for (const s of scenes) {
    if (!s.thumbnail) continue;
    const n = startChapterOf(s.reference);
    if (n === null || out.has(n)) continue;
    out.set(n, { sceneId: s.id, title: s.title, thumbnail: s.thumbnail });
  }
  return out;
}
