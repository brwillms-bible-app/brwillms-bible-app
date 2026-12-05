import audioData from "@/data/audio.json";
import genesis12 from "@/data/bsb-stub/genesis-12.json";
import { esvVerseId, parseReference, type ParsedPassage } from "@/lib/bible/reference";

import type { SpeechSegment } from "./segments";

export { BSB_CLOSE_QUOTE, BSB_OPEN_QUOTE, reconstructBsbText } from "./segments";
export type { SpeechSegment };

export const MAX_TTS_CHARS = 5000;

export interface MeasuredTimings {
  sampleRate: number;
  frames: number[];
}

export interface FileAudioEntry {
  id: string;
  passage: string;
  kind: "file";
  file: string;
}

export interface TtsAudioEntry {
  id: string;
  passage: string;
  kind: "tts";
  translation: "bsb";
  speakers: string[];
}

export interface TtsSegmentsEntry {
  id: string;
  passage: string;
  kind: "tts-segments";
  translation: "bsb";
  segments: SpeechSegment[];
  measuredTimings?: MeasuredTimings;
  /** Saved recording under /audio/. When present, the client plays this file and the speech route must not call ElevenLabs. */
  file?: string;
}

export interface JourneyAudioEntry {
  id: string;
  route: string;
  kind: "file";
  file: string;
}

export interface MapAudioEntry {
  id: string;
  map: string;
  kind: "file";
  file: string;
}

export type AudioEntry = FileAudioEntry | TtsAudioEntry | TtsSegmentsEntry;

export interface ChapterAudioEntry extends TtsSegmentsEntry {
  /** Full-chapter reading, looked up only from a chapter page — never via overlapping scene refs. */
  id: string;
}

interface AudioMapFile {
  _note: string;
  entries: AudioEntry[];
  journeys?: JourneyAudioEntry[];
  maps?: MapAudioEntry[];
  chapters?: ChapterAudioEntry[];
}

export const audioMap = audioData as AudioMapFile;
export const audioEntries: AudioEntry[] = audioMap.entries;
export const journeyAudioEntries: JourneyAudioEntry[] = audioMap.journeys ?? [];
export const mapAudioEntries: MapAudioEntry[] = audioMap.maps ?? [];
export const chapterAudioEntries: ChapterAudioEntry[] = audioMap.chapters ?? [];

/** Public /audio/... path for a mapped entry, if the path is allowed. */
export function staticSpeechFile(entry: AudioEntry): string | undefined {
  const file = "file" in entry ? entry.file : undefined;
  return file && isSafeAudioFilePath(file) ? file : undefined;
}

/** Saved journey-description recording for a maps.json route id, if any. */
export function staticJourneyFile(routeId: string): string | undefined {
  const entry = journeyAudioEntries.find((j) => j.route === routeId);
  return entry && isSafeAudioFilePath(entry.file) ? entry.file : undefined;
}

/** Saved map-description recording for a maps.json map id, if any. */
export function staticMapFile(mapId: string): string | undefined {
  const entry = mapAudioEntries.find((m) => m.map === mapId);
  return entry && isSafeAudioFilePath(entry.file) ? entry.file : undefined;
}

/** Full-chapter recording for an exact book+chapter, if any. Does not match a scene verse range. */
export function findChapterAudio(book: string, chapter: number): ChapterAudioEntry | undefined {
  for (const entry of chapterAudioEntries) {
    const mapped = parseReference(entry.passage);
    if (!mapped.ok) continue;
    const p = mapped.passage;
    if (p.book.name !== book) continue;
    if (p.startChapter !== chapter || p.endChapter !== chapter) continue;
    if (p.startVerse !== 1) continue;
    const last = p.book.chapterVerses[chapter - 1];
    if (last && p.endVerse !== last) continue;
    if (!entry.file || !isSafeAudioFilePath(entry.file)) continue;
    return entry;
  }
  return undefined;
}

function verseKey(p: ParsedPassage, chapter: number, verse: number): number {
  return Number(esvVerseId(p.book.number, chapter, verse));
}

export function passagesOverlap(a: ParsedPassage, b: ParsedPassage): boolean {
  if (a.book.number !== b.book.number) return false;
  const aStart = verseKey(a, a.startChapter, a.startVerse);
  const aEnd = verseKey(a, a.endChapter, a.endVerse);
  const bStart = verseKey(b, b.startChapter, b.startVerse);
  const bEnd = verseKey(b, b.endChapter, b.endVerse);
  return aStart <= bEnd && bStart <= aEnd;
}

/** True when the passage covers one full chapter (e.g. Genesis 1 or Genesis 1:1-31). */
export function isWholeChapterPassage(passage: ParsedPassage): boolean {
  if (passage.startChapter !== passage.endChapter) return false;
  if (passage.startVerse !== 1) return false;
  const last = passage.book.chapterVerses[passage.startChapter - 1];
  return !last || passage.endVerse === last;
}

/** Find a mapped audio entry whose passage overlaps the requested reference. */
export function findAudioEntry(ref: string): { request: ParsedPassage; entry: AudioEntry; mapped: ParsedPassage } | undefined {
  const request = parseReference(ref);
  if (!request.ok) return undefined;

  let best:
    | { request: ParsedPassage; entry: AudioEntry; mapped: ParsedPassage }
    | undefined;
  for (const entry of audioEntries) {
    const mapped = parseReference(entry.passage);
    if (!mapped.ok) continue;
    if (!passagesOverlap(request.passage, mapped.passage)) continue;
    const candidate = { request: request.passage, entry, mapped: mapped.passage };
    // Exact scene ranges win first so a scene that covers a whole chapter
    // (Garden of Eden, Genesis 2:1-25) keeps its own entry.
    if (mapped.passage.display === request.passage.display) return candidate;
    if (!best) best = candidate;
  }

  // Whole-chapter refs such as "Genesis 1" are stored in the chapter catalog,
  // not in scene entries, so they would otherwise 404 from /api/speech.
  if (isWholeChapterPassage(request.passage)) {
    const chapter = findChapterAudio(request.passage.book.name, request.passage.startChapter);
    if (chapter) {
      const mapped = parseReference(chapter.passage);
      if (mapped.ok) {
        return { request: request.passage, entry: chapter, mapped: mapped.passage };
      }
    }
  }

  return best;
}

export function isSafeAudioFilePath(file: string): boolean {
  return (
    /^\/audio\/[A-Za-z0-9][A-Za-z0-9._-]*\.(mp3|m4a|wav|ogg)$/.test(file) ||
    /^\/audio\/ot-books\/[A-Za-z0-9][A-Za-z0-9._-]*\.(mp3|m4a|wav|ogg)$/.test(file)
  );
}

export function joinedStubText(book: string, chapter: number, startVerse: number, endVerse: number): string | undefined {
  if (book !== genesis12.book || chapter !== genesis12.chapter) return undefined;
  const parts: string[] = [];
  for (let n = startVerse; n <= endVerse; n++) {
    const v = genesis12.verses.find((x) => x.number === n);
    if (!v?.text) return undefined;
    parts.push(v.text);
  }
  return parts.join(" ");
}

export function segmentSpeakers(entry: AudioEntry): string[] {
  if (entry.kind === "tts-segments") return [...new Set(entry.segments.map((s) => s.speaker))];
  if (entry.kind === "tts") return entry.speakers;
  return [];
}
