import { getBookIndex, getRawBookIndex } from "@/lib/books";
import { isHiddenSceneId } from "@/lib/hiddenScenes";
import { bundledBookBySlug } from "@/lib/scripture/bundledBooksMeta";
import { parseReference } from "@/lib/bible/reference";
import { isWholeChapterPassage } from "@/lib/speech/wholeChapterPassage";
import { bookSlug, passageLabel } from "./catalog";
import type { ReadingDay, ReadingPassage } from "./types";

const SCENE_BOOK_SLUGS = ["genesis", "john", "luke", "exodus", "leviticus", "ruth"] as const;

export interface ReadingHref {
  href: string;
  kind: "scene" | "chapter" | "read";
  sceneId?: string;
  title: string;
  image?: string;
}

function parseChapterFromReference(reference: string): number | undefined {
  const canonical = /^[A-Z0-9]+\.(\d+)\./.exec(reference);
  if (canonical) return Number(canonical[1]);
  const named = /\s+(\d+)/.exec(reference);
  if (named) return Number(named[1]);
  return undefined;
}

export function firstSceneForPassage(passage: ReadingPassage): { id: string; title: string; image: string } | undefined {
  if (passage.sceneId) {
    for (const slug of SCENE_BOOK_SLUGS) {
      const book = getRawBookIndex(slug) ?? getBookIndex(slug);
      // A plan day that names a hidden duplicate scene opens the chapter text instead.
      if (isHiddenSceneId(passage.sceneId)) return undefined;
      const scene = book?.scenes.find((entry) => entry.id === passage.sceneId && entry.status === "built");
      if (scene) {
        return { id: scene.id, title: scene.title, image: scene.thumbnail };
      }
    }
  }
  const slug = appSlugForPlanBook(passage.book);
  const book = getRawBookIndex(slug) ?? getBookIndex(slug);
  if (!book) return undefined;
  const match = book.scenes
    .filter((entry) => entry.status === "built")
    .sort((a, b) => a.order - b.order)
    .find((entry) => {
      const ref = entry.canonicalRef ?? entry.reference ?? "";
      return parseChapterFromReference(ref) === passage.chapter;
    });
  if (!match) return undefined;
  return { id: match.id, title: match.title, image: match.thumbnail };
}

/** The app slug for a plan's book name. Plans name the Psalter "Psalm"; its app slug is "psalms". */
export function appSlugForPlanBook(bookName: string): string {
  const slug = bookSlug(bookName);
  return slug === "psalm" ? "psalms" : slug;
}

export function hasBundledChapterPage(bookName: string, chapter: number): boolean {
  const slug = appSlugForPlanBook(bookName);
  const bundled = bundledBookBySlug(slug);
  const index = getBookIndex(slug);
  return Boolean(bundled && index && chapter >= 1 && chapter <= bundled.lastChapter);
}

/** True when a book is currently enabled in Emmaus and has a live /book/<slug>/<chapter> page. */
export function isBookEnabledForReading(bookName: string, chapter: number): boolean {
  return hasBundledChapterPage(bookName, chapter);
}

/**
 * Resolve a passage link for the Everyday Blend plan:
 * - Enabled books link directly to /book/<slug>/<chapter>.
 * - Books not yet enabled return live: false (quiet "Coming soon" state, zero 404s)
 *   and automatically become live links the moment the book is enabled.
 */
export function resolveBlendedPassageLink(passage: Pick<ReadingPassage, "book" | "chapter">): {
  live: boolean;
  href: string | null;
} {
  if (!hasBundledChapterPage(passage.book, passage.chapter)) {
    return { live: false, href: null };
  }
  const slug = appSlugForPlanBook(passage.book);
  return { live: true, href: `/book/${slug}/${passage.chapter}` };
}

/** Open the first illustrated scene when one exists, otherwise the chapter text. */
export function resolveReadingHref(passage: ReadingPassage): ReadingHref {
  const scene = firstSceneForPassage(passage);
  if (scene) {
    return {
      href: `/scene/${scene.id}`,
      kind: "scene",
      sceneId: scene.id,
      title: scene.title,
      image: scene.image,
    };
  }
  const slug = appSlugForPlanBook(passage.book);
  if (hasBundledChapterPage(passage.book, passage.chapter)) {
    return {
      href: `/book/${slug}/${passage.chapter}`,
      kind: "chapter",
      title: passage.label,
    };
  }
  return {
    href: `/read/${slug}/${passage.chapter}`,
    kind: "read",
    title: passage.label,
  };
}

export function resolveDayHref(passages: ReadingPassage[]): ReadingHref {
  const first = passages[0];
  if (!first) {
    return { href: "/", kind: "read", title: "Home" };
  }
  return resolveReadingHref(first);
}

/** Always the full chapter page, never a scene slice. */
export function resolveChapterPageHref(passage: Pick<ReadingPassage, "book" | "chapter" | "label">): ReadingHref {
  const slug = appSlugForPlanBook(passage.book);
  if (hasBundledChapterPage(passage.book, passage.chapter)) {
    return { href: `/book/${slug}/${passage.chapter}`, kind: "chapter", title: passage.label };
  }
  return { href: `/read/${slug}/${passage.chapter}`, kind: "read", title: passage.label };
}

/** Chapter-end Next, matching StoryStepNav, e.g. "John 2 →". */
export function chapterForwardLabel(book: string, chapter: number): string {
  return `${passageLabel(book, chapter)} →`;
}

/** Quiet note above a chapter-end Next, e.g. "Finished John 2". */
export function finishedChapterLabel(book: string, chapter: number): string {
  return `Finished ${passageLabel(book, chapter)}`;
}

export function continueChapterLabel(book: string, chapter: number): string {
  return `Continue ${passageLabel(book, chapter)}`;
}

export function readTheRestLabel(book: string, chapter: number): string {
  return `Read the rest of ${passageLabel(book, chapter)}`;
}

export function isPartialChapterPassage(passageRef: string): boolean {
  const parsed = parseReference(passageRef);
  if (!parsed.ok) return false;
  return !isWholeChapterPassage(parsed.passage);
}

export type SceneChapterFollowCta = {
  kind: "read-the-rest" | "chapter-end";
  label: string;
  href: string;
  finishedLabel?: string;
};

/**
 * End-of-scene follow CTA:
 * - Mid-chapter (e.g. John 2:1-12): "Read the rest of John 2" → /book/john/2#v13
 * - Scene already ends on the chapter's last verse (e.g. John 2:13-25): hide Continue;
 *   show chapter-end Next ("Finished John 2" / "John 3 →") when a next chapter exists.
 * - Whole-chapter scenes use the same chapter-end Next (no Continue).
 */
export function continueChapterCta(input: {
  passageRef: string;
  book?: string;
  chapter?: number;
}): SceneChapterFollowCta | null {
  const parsed = parseReference(input.passageRef);
  if (!parsed.ok) return null;
  const passage = parsed.passage;
  const book = input.book ?? passage.book.name;
  const chapter = input.chapter ?? passage.endChapter;
  if (!book || chapter == null) return null;
  const chapterVerseCount = passage.book.chapterVerses[passage.endChapter - 1];
  if (!chapterVerseCount) return null;
  const endsAtLastVerse = passage.endChapter === passage.startChapter
    ? passage.endVerse >= chapterVerseCount
    : passage.endVerse >= chapterVerseCount;
  if (!endsAtLastVerse) {
    const nextVerse = passage.endVerse + 1;
    const page = resolveChapterPageHref({ book, chapter, label: passageLabel(book, chapter) });
    return {
      kind: "read-the-rest",
      label: readTheRestLabel(book, chapter),
      href: `${page.href}#v${nextVerse}`,
    };
  }
  const lastChapter = passage.book.chapterVerses.length;
  if (passage.endChapter >= lastChapter) return null;
  const nextChapter = passage.endChapter + 1;
  const page = resolveChapterPageHref({ book, chapter: nextChapter, label: passageLabel(book, nextChapter) });
  return {
    kind: "chapter-end",
    label: chapterForwardLabel(book, nextChapter),
    href: page.href,
    finishedLabel: finishedChapterLabel(book, passage.endChapter),
  };
}

/** Home / plan CTA href: chapter-labeled days after Day 1 go to the chapter page. */
export function planDayCtaHref(input: {
  day: ReadingDay;
  dayNumber: number;
  kind: string;
  passage: ReadingPassage;
}): string {
  const chapterDay = input.day.passages.every((item) => !item.sceneId);
  if (chapterDay && (input.dayNumber !== 1 || input.kind === "keep-reading")) {
    return resolveChapterPageHref(input.passage).href;
  }
  return resolveReadingHref(input.passage).href;
}
