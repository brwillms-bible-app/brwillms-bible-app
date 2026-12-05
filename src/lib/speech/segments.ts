export const BSB_OPEN_QUOTE = "\u201c";
export const BSB_CLOSE_QUOTE = "\u201d";

export interface SpeechSegment {
  speaker: string;
  verses: string;
  /** True for in-scene dialogue. Wrapping quotation marks are omitted from `text` (John 21 pattern). */
  quoted: boolean;
  text: string;
  /**
   * BSB convention for a speech that runs on into a new paragraph or chapter: the paragraph ends
   * without a closing quotation mark (e.g. John 14:31, 15:27). The text is never altered; only the
   * missing closing mark is reflected here.
   */
  unclosed?: boolean;
  /** Chapter for a segment in a scene that crosses a chapter boundary (John 7:53–8:11). */
  chapter?: number;
}

/** A segment as it reads in the BSB, with its typographic quotation marks restored. */
export function segmentSourceText(s: SpeechSegment): string {
  if (!s.quoted) return s.text;
  return `${BSB_OPEN_QUOTE}${s.text}${s.unclosed ? "" : BSB_CLOSE_QUOTE}`;
}

/** Restore typographic quotes around dialogue and join segments with a single space. */
export function reconstructBsbText(segments: SpeechSegment[]): string {
  return segments
    .map(segmentSourceText)
    .join(" ");
}
