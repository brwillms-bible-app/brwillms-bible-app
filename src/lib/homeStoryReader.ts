import { chapterForSceneVerse, chapterHrefForScene, sceneSpanForId } from "@/lib/resumeChapter";
import { getRawBookIndex } from "@/lib/books";
import { findChapterAudio, staticSpeechFile } from "@/lib/speech/audioMap";

export interface HomeStoryTarget {
  /** Chapter reader opened from Home, at the story's first verse. */
  href: string;
  /** The same chapter with the audio hand-off flag (Listen taps only). */
  listenHref: string;
  /** Full-chapter recording, so the reader's verse timings match the audio. */
  audioSrc: string | null;
  verse: number;
}

/** Where a Home story card opens: the full chapter reader at the story's first verse, with Back to Home. */
export function homeStoryTarget(sceneId: string): HomeStoryTarget | null {
  const span = sceneSpanForId(sceneId);
  const base = chapterHrefForScene(sceneId);
  if (!span || !base) return null;
  const at = chapterForSceneVerse(span, undefined);
  const book = getRawBookIndex(span.slug);
  const entry = book ? findChapterAudio(book.name, at.chapter) : undefined;
  const audioSrc = entry ? (staticSpeechFile(entry) ?? null) : null;
  const [path, hash] = base.split("#");
  const sep = path.includes("?") ? "&" : "?";
  const href = `${path}${sep}from=home${hash ? "#" + hash : ""}`;
  const listenHref = `${path}${sep}from=home&listen=1${hash ? "#" + hash : ""}`;
  return { href, listenHref, audioSrc, verse: at.verse };
}
