import { reconstructBsbText, segmentSourceText, type SpeechSegment } from "./segments";

export const MPEG1_LAYER3_SAMPLES_PER_FRAME = 1152;

export interface SegmentTiming {
  start: number;
  duration: number;
}

export interface VersePart {
  segmentIndex: number;
  speaker: string;
  quoted: boolean;
  text: string;
}

export interface LaidOutVerse {
  number: number;
  parts: VersePart[];
}

const BITRATES_KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const SAMPLE_RATES = [44100, 48000, 32000];

function id3Length(bytes: Uint8Array, start: number): number {
  if (start + 10 > bytes.length) return 0;
  if (bytes[start] !== 0x49 || bytes[start + 1] !== 0x44 || bytes[start + 2] !== 0x33) return 0;
  const size = (bytes[start + 6] << 21) | (bytes[start + 7] << 14) | (bytes[start + 8] << 7) | bytes[start + 9];
  return 10 + size;
}

function mpeg1Layer3FrameLength(bytes: Uint8Array, i: number): { length: number; sampleRate: number } | undefined {
  if (i + 4 > bytes.length) return undefined;
  if (bytes[i] !== 0xff || (bytes[i + 1] & 0xe0) !== 0xe0) return undefined;
  const version = (bytes[i + 1] >> 3) & 0x3;
  const layer = (bytes[i + 1] >> 1) & 0x3;
  if (version !== 3 || layer !== 1) return undefined; // MPEG-1 Layer III
  const br = BITRATES_KBPS[(bytes[i + 2] >> 4) & 0xf] * 1000;
  const sr = SAMPLE_RATES[(bytes[i + 2] >> 2) & 0x3];
  const padding = (bytes[i + 2] >> 1) & 0x1;
  if (!br || !sr) return undefined;
  return { length: Math.floor((144 * br) / sr) + padding, sampleRate: sr };
}

/** Count MPEG-1 Layer III frames, skipping ID3v2 tags (including ones between concatenated clips). */
export function countMpeg1Layer3Frames(bytes: Uint8Array): { frames: number; sampleRate: number } {
  let i = id3Length(bytes, 0);
  let frames = 0;
  let sampleRate = 44100;
  while (i + 4 <= bytes.length) {
    const id3 = id3Length(bytes, i);
    if (id3) {
      i += id3;
      continue;
    }
    const frame = mpeg1Layer3FrameLength(bytes, i);
    if (!frame) {
      const next = bytes.subarray(i + 1).indexOf(0xff);
      if (next < 0) break;
      i += 1 + next;
      continue;
    }
    sampleRate = frame.sampleRate;
    i += frame.length;
    frames += 1;
  }
  return { frames, sampleRate };
}

export function timingsFromFrameCounts(frames: number[], sampleRate = 44100): SegmentTiming[] {
  let start = 0;
  return frames.map((n) => {
    const duration = (n * MPEG1_LAYER3_SAMPLES_PER_FRAME) / sampleRate;
    const row = { start, duration };
    start += duration;
    return row;
  });
}

export function timingsFromMpegParts(parts: Uint8Array[]): SegmentTiming[] {
  return timingsFromFrameCounts(parts.map((p) => countMpeg1Layer3Frames(p).frames));
}

/** Stretch measured timings so they fill the audio element's actual duration. */
export function scaleTimings(timings: SegmentTiming[], actualDuration: number): SegmentTiming[] {
  const total = timings.reduce((n, t) => n + t.duration, 0);
  if (total <= 0 || actualDuration <= 0) return timings;
  const scale = actualDuration / total;
  return timings.map((t) => ({ start: t.start * scale, duration: t.duration * scale }));
}

/** Fallback when no measured timings exist: allocate time in proportion to character count. */
export function estimateTimingsByCharacters(texts: string[], totalDuration: number): SegmentTiming[] {
  const weights = texts.map((t) => Math.max(t.length, 1));
  const sum = weights.reduce((n, w) => n + w, 0);
  let start = 0;
  return weights.map((w) => {
    const duration = (w / sum) * totalDuration;
    const row = { start, duration };
    start += duration;
    return row;
  });
}

export function activeSegmentIndex(timings: SegmentTiming[], currentTime: number): number {
  if (!timings.length) return -1;
  if (currentTime < 0) return 0;
  for (let i = 0; i < timings.length; i++) {
    const end = timings[i].start + timings[i].duration;
    if (currentTime < end || i === timings.length - 1) return i;
  }
  return timings.length - 1;
}

/**
 * Split each verse into parts tagged with the speech-segment they belong to.
 * Quoted segment text is wrapped with typographic quotes so the layout matches the BSB verse wording.
 */
export function layoutVersesWithSegments(
  verses: { number: number; text: string }[],
  segments: SpeechSegment[],
): LaidOutVerse[] {
  const reconstructed = reconstructBsbText(segments);
  // Empty verses (John 5:4 in the BSB) have no text and are skipped in scripts.
  const joined = verses
    .filter((v) => v.text)
    .map((v) => v.text)
    .join(" ");
  if (reconstructed !== joined) {
    return verses.map((v) => ({
      number: v.number,
      parts: [{ segmentIndex: -1, speaker: "narrator", quoted: false, text: v.text }],
    }));
  }

  const owner = new Array<number>(reconstructed.length);
  let cursor = 0;
  for (let i = 0; i < segments.length; i++) {
    const piece = segmentSourceText(segments[i]);
    for (let k = 0; k < piece.length; k++) owner[cursor + k] = i;
    cursor += piece.length;
    if (i < segments.length - 1) {
      owner[cursor] = i; // the joining space follows the segment that just ended
      cursor += 1;
    }
  }

  const layouts: LaidOutVerse[] = [];
  let offset = 0;
  let placed = 0;
  const nonEmpty = verses.filter((verse) => verse.text).length;
  for (let v = 0; v < verses.length; v++) {
    const text = verses[v].text;
    if (!text) {
      layouts.push({ number: verses[v].number, parts: [] });
      continue;
    }
    const parts: VersePart[] = [];
    let runStart = 0;
    let runSeg = owner[offset] ?? -1;
    for (let k = 1; k <= text.length; k++) {
      const seg = k === text.length ? -2 : (owner[offset + k] ?? -1);
      if (seg !== runSeg) {
        const slice = text.slice(runStart, k);
        if (slice) {
          const segment = segments[runSeg];
          parts.push({
            segmentIndex: runSeg,
            speaker: segment?.speaker ?? "narrator",
            quoted: Boolean(segment?.quoted),
            text: slice,
          });
        }
        runStart = k;
        runSeg = seg;
      }
    }
    layouts.push({ number: verses[v].number, parts });
    offset += text.length;
    placed += 1;
    if (placed < nonEmpty) offset += 1; // joining space
  }
  return layouts;
}


const QUOTE_CHARS = /[\u201c\u201d\u201e\u201f"«»]/;

function splitByQuotes(text: string, pattern: VersePart[]): VersePart[] | undefined {
  const quotedPattern = pattern.filter((part) => part.quoted);
  if (!quotedPattern.length || !QUOTE_CHARS.test(text)) return undefined;
  const chunks: { quoted: boolean; text: string }[] = [];
  let buf = "";
  let inQuote = false;
  for (const ch of text) {
    if (QUOTE_CHARS.test(ch)) {
      if (buf) chunks.push({ quoted: inQuote, text: buf });
      buf = "";
      inQuote = !inQuote;
      continue;
    }
    buf += ch;
  }
  if (buf) chunks.push({ quoted: inQuote, text: buf });
  const quotedChunks = chunks.filter((chunk) => chunk.quoted && chunk.text);
  if (quotedChunks.length !== quotedPattern.length) return undefined;
  const parts: VersePart[] = [];
  let qi = 0;
  let ni = 0;
  const narratorPattern = pattern.filter((part) => !part.quoted);
  for (const chunk of chunks) {
    if (!chunk.text) continue;
    if (chunk.quoted) {
      const src = quotedPattern[qi++];
      parts.push({ ...src, text: chunk.text });
    } else {
      const src = narratorPattern[ni] ?? narratorPattern[narratorPattern.length - 1] ?? pattern[0];
      if (narratorPattern[ni]) ni += 1;
      parts.push({ ...src, quoted: false, text: chunk.text });
    }
  }
  return parts.length ? parts : undefined;
}

function snapToBreak(text: string, index: number): number {
  if (index <= 0) return 0;
  if (index >= text.length) return text.length;
  if (text[index] === " " || text[index - 1] === " ") return index;
  const before = text.lastIndexOf(" ", index);
  const after = text.indexOf(" ", index);
  if (before < 1 && after < 0) return index;
  if (before < 1) return after;
  if (after < 0) return before + 1;
  return index - before <= after - index ? before + 1 : after;
}

function splitByRatios(text: string, pattern: VersePart[]): VersePart[] {
  const total = pattern.reduce((sum, part) => sum + part.text.length, 0) || pattern.length;
  const parts: VersePart[] = [];
  let cursor = 0;
  for (let i = 0; i < pattern.length; i += 1) {
    const raw = i === pattern.length - 1
      ? text.length
      : cursor + Math.round((pattern[i].text.length / total) * text.length);
    const end = i === pattern.length - 1 ? text.length : snapToBreak(text, raw);
    const slice = text.slice(cursor, Math.max(end, cursor));
    if (slice) parts.push({ ...pattern[i], text: slice });
    cursor = Math.max(end, cursor);
  }
  if (cursor < text.length) {
    const rest = text.slice(cursor);
    if (parts.length) parts[parts.length - 1].text += rest;
    else parts.push({ ...pattern[pattern.length - 1], text: rest });
  }
  return parts.length ? parts : [{ ...pattern[0], text }];
}

function layoutFailedExactMatch(layout: LaidOutVerse[], segments: SpeechSegment[]): boolean {
  if (!segments.length) return false;
  return layout.every((verse) => verse.parts.length === 1 && verse.parts[0].segmentIndex === -1);
}

/**
 * Layout speaker parts onto verses. Uses exact BSB wording when it matches;
 * otherwise copies speaker ranges from a reference layout (the official BSB
 * layout of the same verse numbers) via quotation marks or length ratios.
 * Speaker ranges themselves always come from the narration scripts or audio map.
 */
export function layoutVersesWithSpeakerMarks(
  verses: { number: number; text: string }[],
  segments: SpeechSegment[],
  reference?: LaidOutVerse[],
): LaidOutVerse[] {
  const exact = layoutVersesWithSegments(verses, segments);
  if (!layoutFailedExactMatch(exact, segments)) return exact;
  const byNumber = new Map((reference ?? []).map((verse) => [verse.number, verse]));
  return verses.map((verse) => {
    const pattern = byNumber.get(verse.number);
    if (!pattern || !pattern.parts.length) {
      return {
        number: verse.number,
        parts: [{ segmentIndex: -1, speaker: "narrator", quoted: false, text: verse.text }],
      };
    }
    if (pattern.parts.length === 1) {
      return { number: verse.number, parts: [{ ...pattern.parts[0], text: verse.text }] };
    }
    const quoted = splitByQuotes(verse.text, pattern.parts);
    return { number: verse.number, parts: quoted ?? splitByRatios(verse.text, pattern.parts) };
  });
}

/** True when this scene has opted the speaker into red-letter styling (e.g. the_lord on Genesis 12). */
export function isRedLetterSpeaker(speaker: string, enabled?: readonly string[]): boolean {
  return Boolean(enabled?.includes(speaker));
}

export interface VerseTiming {
  number: number;
  start: number;
  duration: number;
}

/**
 * Build whole-verse highlight windows from segment timings.
 * A segment that covers several verses is split by character count (including
 * the joining space between those verses). A verse made of several segments
 * stays highlighted for their combined duration.
 */
export function verseTimingsFromLayout(layout: LaidOutVerse[], segmentTimings: SegmentTiming[]): VerseTiming[] {
  if (!layout.length) return [];
  const shares: { verse: number; chars: number }[][] = segmentTimings.map(() => []);
  const add = (segmentIndex: number, verse: number, chars: number) => {
    if (segmentIndex < 0 || segmentIndex >= shares.length || chars <= 0) return;
    const list = shares[segmentIndex];
    const last = list[list.length - 1];
    if (last && last.verse === verse) last.chars += chars;
    else list.push({ verse, chars });
  };

  for (let vi = 0; vi < layout.length; vi++) {
    const verse = layout[vi];
    let lastSeg = -1;
    for (const part of verse.parts) {
      add(part.segmentIndex, verse.number, part.text.length);
      if (part.segmentIndex >= 0) lastSeg = part.segmentIndex;
    }
    if (vi < layout.length - 1 && lastSeg >= 0) add(lastSeg, verse.number, 1);
  }

  const windows = new Map<number, { start: number; end: number }>();
  for (let s = 0; s < segmentTimings.length; s++) {
    const list = shares[s];
    const total = list.reduce((n, x) => n + x.chars, 0);
    const seg = segmentTimings[s];
    if (!list.length || total <= 0) continue;
    let t = seg.start;
    for (const share of list) {
      const duration = (share.chars / total) * seg.duration;
      const existing = windows.get(share.verse);
      if (!existing) windows.set(share.verse, { start: t, end: t + duration });
      else existing.end = Math.max(existing.end, t + duration);
      t += duration;
    }
  }

  if (!windows.size) {
    const totalDur = segmentTimings.reduce((n, row) => n + row.duration, 0);
    const texts = layout.map((v) => v.parts.map((p) => p.text).join("") || " ");
    const estimated = totalDur > 0 ? estimateTimingsByCharacters(texts, totalDur) : [];
    return layout.map((v, i) => ({
      number: v.number,
      start: estimated[i]?.start ?? 0,
      duration: estimated[i]?.duration ?? 0,
    }));
  }

  return layout
    .map((v) => {
      const w = windows.get(v.number);
      if (!w) return undefined;
      return { number: v.number, start: w.start, duration: Math.max(0, w.end - w.start) };
    })
    .filter((row): row is VerseTiming => Boolean(row));
}

/** Active verse number, or -1 when there are no timings. Advances at each verse boundary. */
export function activeVerseNumber(timings: VerseTiming[], currentTime: number): number {
  if (!timings.length) return -1;
  if (currentTime < 0) return timings[0].number;
  for (let i = 0; i < timings.length; i++) {
    const end = timings[i].start + timings[i].duration;
    if (currentTime < end || i === timings.length - 1) return timings[i].number;
  }
  return timings[timings.length - 1].number;
}
