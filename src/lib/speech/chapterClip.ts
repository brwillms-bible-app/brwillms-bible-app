import { parseReference, type ParsedPassage } from "@/lib/bible/reference";
import { versesForPassageLabel } from "@/lib/scripture/bsbGenesis";
import {
  chapterAudioEntries,
  findAudioEntry,
  type AudioEntry,
  type ChapterAudioEntry,
} from "@/lib/speech/audioMap";
import { segmentSourceText, type SpeechSegment } from "@/lib/speech/segments";

export interface SceneSpeechClip {
  entry: ChapterAudioEntry;
  request: ParsedPassage;
  mapped: ParsedPassage;
  /** Segment scripts trimmed to the scene's verse range, for layout and highlighting. */
  segments: SpeechSegment[];
  /** Start of the clip, as a fraction of the full chapter file. */
  startRatio: number;
  /** End of the clip, as a fraction of the full chapter file. */
  endRatio: number;
  /** Per-segment start/end ratios in the full file, aligned with `segments`. */
  segmentRatios: Array<{ start: number; end: number }>;
}

function verseTuple(chapter: number, verse: number): [number, number] {
  return [chapter, verse];
}

function cmp(a: [number, number], b: [number, number]): number {
  return a[0] === b[0] ? a[1] - b[1] : a[0] - b[0];
}

/** True when inner is the same book and lies entirely inside outer. */
export function passageContains(outer: ParsedPassage, inner: ParsedPassage): boolean {
  if (outer.book.number !== inner.book.number) return false;
  const o0 = verseTuple(outer.startChapter, outer.startVerse);
  const o1 = verseTuple(outer.endChapter, outer.endVerse);
  const i0 = verseTuple(inner.startChapter, inner.startVerse);
  const i1 = verseTuple(inner.endChapter, inner.endVerse);
  return cmp(i0, o0) >= 0 && cmp(i1, o1) <= 0;
}

/** Parse a segment `verses` field such as "1-3", "6", or "14-15". */
export function parseSegmentVerses(verses: string): { start: number; end: number } | null {
  const m = /^(\d+)(?:-(\d+))?$/.exec(verses.trim());
  if (!m) return null;
  const start = Number(m[1]);
  const end = m[2] ? Number(m[2]) : start;
  if (!Number.isInteger(start) || !Number.isInteger(end) || end < start) return null;
  return { start, end };
}

function overlapsRange(segStart: number, segEnd: number, start: number, end: number): boolean {
  return segStart <= end && start <= segEnd;
}

function officialTexts(passage: string): { number: number; text: string }[] | undefined {
  return versesForPassageLabel(passage)?.map((v) => ({ number: v.verse, text: v.text }));
}

/**
 * Trim a spanning segment's text so it only covers [keepStart, keepEnd],
 * using official BSB wording when available so read-along layout still matches.
 */
export function trimSegmentToVerseRange(
  segment: SpeechSegment,
  keepStart: number,
  keepEnd: number,
  official: { number: number; text: string }[] | undefined,
): SpeechSegment {
  const range = parseSegmentVerses(segment.verses);
  if (!range) return segment;
  const alreadyInside = range.start >= keepStart && range.end <= keepEnd;
  if (alreadyInside) return { ...segment, verses: range.start === range.end ? `${range.start}` : `${range.start}-${range.end}` };
  const nextStart = Math.max(range.start, keepStart);
  const nextEnd = Math.min(range.end, keepEnd);
  if (nextEnd < nextStart) return { ...segment, text: "", verses: `${keepStart}` };

  let text = segment.text;
  const source = segmentSourceText(segment);
  if (official?.length) {
    const inScene = official.filter((v) => v.number >= nextStart && v.number <= nextEnd);
    const last = inScene.at(-1)?.text;
    if (last) {
      // Prefer the unique tail of the last kept verse (dialogue segments may only hold a clause).
      const tail = last.slice(Math.max(0, last.length - 40));
      const at = source.lastIndexOf(tail);
      if (at >= 0) {
        const cut = at + tail.length;
        let kept = source.slice(0, cut);
        if (segment.quoted && kept.startsWith("“")) kept = kept.slice(1);
        if (segment.quoted && kept.endsWith("”")) kept = kept.slice(0, -1);
        text = kept;
      }
    }
    const first = inScene[0]?.text;
    if (first && range.start < keepStart) {
      let at = -1;
      // Official verse text may be split across segments; use the longest prefix that appears.
      for (let n = first.length; n >= 8; n -= 1) {
        const idx = source.indexOf(first.slice(0, n));
        if (idx >= 0) {
          at = idx;
          break;
        }
      }
      if (at >= 0) {
        let kept = source.slice(at);
        const lastText = inScene.at(-1)?.text ?? "";
        const lastTail = lastText.slice(Math.max(0, lastText.length - 40));
        const endAt = lastTail ? kept.lastIndexOf(lastTail) : -1;
        if (endAt >= 0) kept = kept.slice(0, endAt + lastTail.length);
        if (segment.quoted && kept.startsWith("“")) kept = kept.slice(1);
        if (segment.quoted && kept.endsWith("”")) kept = kept.slice(0, -1);
        text = kept;
      }
    }
  }
  return {
    ...segment,
    text,
    verses: nextStart === nextEnd ? `${nextStart}` : `${nextStart}-${nextEnd}`,
  };
}

function frameWeights(entry: ChapterAudioEntry): number[] {
  const frames = entry.measuredTimings?.frames;
  if (frames && frames.length === entry.segments.length) return frames.map((n) => Math.max(n, 1));
  return entry.segments.map((s) => Math.max(segmentSourceText(s).length, 1));
}

/** Chapter recording that fully covers a scene range, when no scene-specific entry exists. */
export function findCoveringChapterAudio(
  ref: string,
): { request: ParsedPassage; entry: ChapterAudioEntry; mapped: ParsedPassage } | undefined {
  const parsed = parseReference(ref);
  if (!parsed.ok) return undefined;
  for (const entry of chapterAudioEntries) {
    if (!entry.file) continue;
    const mapped = parseReference(entry.passage);
    if (!mapped.ok) continue;
    if (!passageContains(mapped.passage, parsed.passage)) continue;
    return { request: parsed.passage, entry, mapped: mapped.passage };
  }
  return undefined;
}

/** Scene-page lookup: a dedicated scene clip first, otherwise a clipped chapter recording. */
export function findSceneAudio(ref: string):
  | { request: ParsedPassage; entry: AudioEntry; mapped: ParsedPassage; clip?: SceneSpeechClip }
  | undefined {
  const direct = findAudioEntry(ref);
  if (direct) return direct;
  const covering = findCoveringChapterAudio(ref);
  if (!covering) return undefined;
  const clip = chapterSpeechClip(covering.entry, covering.request);
  if (!clip) return covering;
  return { ...covering, clip };
}

/** Build a start/end clip of a chapter file that covers only the requested verses. */
export function chapterSpeechClip(entry: ChapterAudioEntry, request: ParsedPassage): SceneSpeechClip | undefined {
  if (request.startChapter !== request.endChapter) return undefined;
  const startVerse = request.startVerse;
  const endVerse = request.endVerse;
  const official = officialTexts(
    `${request.book.name} ${request.startChapter}:${startVerse}-${endVerse}`,
  );
  const weights = frameWeights(entry);
  const total = weights.reduce((n, w) => n + w, 0);
  if (total <= 0) return undefined;

  const picked: Array<{ segment: SpeechSegment; index: number; trimmed: SpeechSegment }> = [];
  entry.segments.forEach((segment, index) => {
    const range = parseSegmentVerses(segment.verses);
    if (!range) return;
    if (!overlapsRange(range.start, range.end, startVerse, endVerse)) return;
    picked.push({
      segment,
      index,
      trimmed: trimSegmentToVerseRange(segment, startVerse, endVerse, official),
    });
  });
  if (picked.length === 0) return undefined;

  const prefix = (i: number) => weights.slice(0, i).reduce((n, w) => n + w, 0);
  const segmentRatios = picked.map(({ segment, index, trimmed }) => {
    const full = Math.max(segmentSourceText(segment).length, 1);
    const kept = Math.max(segmentSourceText(trimmed).length, 1);
    const range = parseSegmentVerses(segment.verses)!;
    const leadFrac = range.start < startVerse ? Math.max(0, (full - kept) / full) : 0;
    const midFrac = Math.min(1, kept / full);
    const base = prefix(index) / total;
    const span = weights[index] / total;
    const start = base + span * leadFrac;
    const end = start + span * midFrac;
    return { start, end };
  });

  return {
    entry,
    request,
    mapped: (() => {
      const parsed = parseReference(entry.passage);
      return parsed.ok ? parsed.passage : request;
    })(),
    segments: picked.map((p) => p.trimmed),
    startRatio: segmentRatios[0].start,
    endRatio: segmentRatios[segmentRatios.length - 1].end,
    segmentRatios,
  };
}
