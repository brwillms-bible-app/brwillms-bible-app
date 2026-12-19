import scripts410 from "@/data/narration-scripts/genesis-4-10.json";
import scripts1125 from "@/data/narration-scripts/genesis-11-25.json";
import scripts2636 from "@/data/narration-scripts/genesis-26-36.json";
import scripts3739 from "@/data/narration-scripts/genesis-37-39.json";
import johnScripts from "@/data/narration-scripts/john.json";
import lukeScripts from "@/data/narration-scripts/luke.json";
import type { SpeechSegment } from "@/lib/speech/segments";
import { reconstructBsbText } from "@/lib/speech/segments";
import { parseReference } from "@/lib/bible/reference";
import { OT_SCRIPTS_REGISTRY as OT_REGISTRY } from "@/lib/otScriptsRegistry";

interface NarrationScript {
  sceneId: string;
  passage: string;
  segments: SpeechSegment[];
}

const allScripts: NarrationScript[] = [
  ...(scripts410 as { scenes: NarrationScript[] }).scenes,
  ...(scripts1125 as { scenes: NarrationScript[] }).scenes,
  ...(scripts2636 as { scenes: NarrationScript[] }).scenes,
  ...(scripts3739 as { scenes: NarrationScript[] }).scenes,
];

const johnList = (johnScripts as { scenes: NarrationScript[] }).scenes;
const otScripts: NarrationScript[] = OT_REGISTRY.flatMap((b) => (b.scripts as { scenes: NarrationScript[] }).scenes);
const lukeList = (lukeScripts as { scenes: NarrationScript[] }).scenes;
const byScene = new Map([...allScripts, ...johnList, ...lukeList, ...otScripts].map((s) => [s.sceneId, s]));

/**
 * Speakers styled as divine speech (bold blue): the LORD in the Old Testament, the Father's voice from
 * heaven (Luke 3:22, 9:35), and Jesus in the Gospels.
 */
export const DIVINE_SPEAKERS = ["the_lord", "voice_from_heaven", "jesus", "child_jesus"] as const;

/** First chapter number in a John passage label such as "John 4:1-26". */
function johnChapterOf(passage: string): number | undefined {
  const match = passage.match(/^John\s+(\d+)/);
  return match ? Number(match[1]) : undefined;
}

/**
 * Every John scene segment in a chapter, in order, merged into one chapter script. Segments carry
 * their own chapter, so a scene that crosses a chapter (John 7:53–8:11) splits correctly.
 */
export function johnScriptForChapter(chapter: number): NarrationScript | undefined {
  const segments = johnList.flatMap((s) =>
    s.segments.filter((segment) => (segment.chapter ?? johnChapterOf(s.passage)) === chapter),
  );
  if (!segments.length) return undefined;
  return { sceneId: `john-${chapter}`, passage: `John ${chapter}`, segments };
}

/** John narration scripts (for character counts and tests). Not wired to audio.json. */
export function johnNarrationScripts(): NarrationScript[] {
  return johnList;
}

/** First chapter number in a Luke passage label such as "Luke 10:38-42". */
function lukeChapterOf(passage: string): number | undefined {
  const match = passage.match(/^Luke\s+(\d+)/);
  return match ? Number(match[1]) : undefined;
}

/** Every Luke scene segment in a chapter, in order, merged into one chapter script. */
export function lukeScriptForChapter(chapter: number): NarrationScript | undefined {
  const segments = lukeList.flatMap((s) =>
    s.segments.filter((segment) => (segment.chapter ?? lukeChapterOf(s.passage)) === chapter),
  );
  if (!segments.length) return undefined;
  return { sceneId: `luke-${chapter}`, passage: `Luke ${chapter}`, segments };
}

export function lukeNarrationScripts(): NarrationScript[] {
  return lukeList;
}

/**
 * Speaker-marked BSB lines for scenes that have no recording yet. Used only to style dialogue
 * (the LORD in bold blue); these never reach /api/speech or ElevenLabs.
 */
export function narrationScriptSegments(sceneId: string): SpeechSegment[] | undefined {
  return byScene.get(sceneId)?.segments;
}

function lastMarkedVerse(segments: SpeechSegment[]): number {
  let last = 0;
  for (const segment of segments) {
    for (const part of segment.verses.split(",")) {
      const bits = part.trim().split("-");
      const end = Number(bits[1] ?? bits[0]);
      if (Number.isFinite(end) && end > last) last = end;
    }
  }
  return last;
}

function scriptsCoveringChapter(chapter: number): NarrationScript[] {
  const found: { start: number; script: NarrationScript }[] = [];
  for (const script of allScripts) {
    const parsed = parseReference(script.passage);
    if (!parsed.ok || parsed.passage.book.name !== "Genesis") continue;
    const range = parsed.passage;
    if (chapter < range.startChapter || chapter > range.endChapter) continue;
    const start = chapter === range.startChapter ? range.startVerse : 1;
    found.push({ start, script });
  }
  found.sort((a, b) => a.start - b.start);
  return found.map((item) => item.script);
}

function segmentsForChapterFromScript(script: NarrationScript, chapter: number): SpeechSegment[] {
  const parsed = parseReference(script.passage);
  if (!parsed.ok) return [];
  const range = parsed.passage;
  const first = chapter === range.startChapter ? range.startVerse : 1;
  const last = chapter === range.endChapter ? range.endVerse : Number.POSITIVE_INFINITY;
  // Single-chapter scripts store verse numbers only. Cross-chapter scripts do too,
  // so we keep segments whose verse numbers fall in this chapter's slice of the passage.
  const out: SpeechSegment[] = [];
  for (const segment of script.segments) {
    const bits = segment.verses.split("-").map((v) => Number(v.trim()));
    const start = bits[0];
    const end = bits[1] ?? bits[0];
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (end < first || start > last) continue;
    // For a cross-chapter passage, verses restart at 1 in the later chapter, so a
    // "1-9" segment belongs to the end chapter. The range filter above handles that.
    out.push({ ...segment });
  }
  return out;
}

export function narrationScriptForChapter(chapter: number): NarrationScript | undefined {
  const scripts = scriptsCoveringChapter(chapter);
  if (!scripts.length) return undefined;
  if (scripts.length === 1) return scripts[0];
  const segments = scripts.flatMap((script) => segmentsForChapterFromScript(script, chapter));
  return {
    sceneId: scripts.map((s) => s.sceneId).join("+"),
    passage: `Genesis ${chapter}`,
    segments,
  };
}

/**
 * Speaker-marked lines for a Genesis chapter page. Uses official BSB narration
 * scripts (never guessed). If a script covers only part of the chapter, leftover
 * verses are appended as narrator so official BSB text still lines up for read-along layout.
 */
export function speakerSegmentsForChapter(
  chapter: number,
  verses: { number: number; text: string }[],
  book: string = "Genesis",
): SpeechSegment[] | undefined {
  const script =
    book === "John"
      ? johnScriptForChapter(chapter)
      : book === "Luke"
        ? lukeScriptForChapter(chapter)
        : narrationScriptForChapter(chapter);
  if (!script?.segments.length) return undefined;
  const segments = script.segments.map((segment) => ({ ...segment }));
  // Empty verses (John 5:4 in the BSB) carry no text and are skipped in scripts.
  const joined = verses
    .filter((verse) => verse.text)
    .map((verse) => verse.text)
    .join(" ");
  if (reconstructBsbText(segments) === joined) return segments;

  const last = lastMarkedVerse(segments);
  const remaining = verses.filter((verse) => verse.number > last);
  if (!remaining.length) return segments;
  const first = remaining[0].number;
  const end = remaining[remaining.length - 1].number;
  const padded: SpeechSegment[] = [
    ...segments,
    {
      speaker: "narrator",
      verses: first === end ? String(first) : `${first}-${end}`,
      quoted: false,
      text: remaining.map((verse) => verse.text).join(" "),
    },
  ];
  if (reconstructBsbText(padded) === joined) return padded;
  return segments;
}
