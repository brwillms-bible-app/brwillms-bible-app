import type { LaidOutVerse } from "@/lib/speech/sync";

/** Speaker id for Jesus in John narration scripts. */
export const JESUS_SPEAKER = "jesus";
/** Speaker id for Jesus as a boy (Luke 2:49): bold blue and a gold cross, but no adult portrait. */
export const CHILD_JESUS_SPEAKER = "child_jesus";
/** God the Father speaking: the LORD, and the voice from heaven at the baptism and transfiguration. */
export const LORD_SPEAKER = "the_lord";
export const HEAVEN_VOICE_SPEAKER = "voice_from_heaven";
export const GOD_SPEAKERS = [LORD_SPEAKER, HEAVEN_VOICE_SPEAKER] as const;

/** Portrait used for the inline avatar, the char-jesus card, and the John cast list. */
export const JESUS_PORTRAIT = "/art/portraits/jesus.webp";
export const JESUS_AVATAR = "/art/portraits/jesus-avatar.webp";
/** Light cropped from the LORD card art (char-the_lord): no figure, only light. */
export const LORD_LIGHT = "/art/portraits/the-lord-light.webp";

/** The one verse where the cross and the light appear together: "The Word became flesh" (John 1:14). */
export const WORD_BECAME_FLESH_VERSE = 14;

/**
 * Short narrator links such as `said Jesus,` between two quotes do not end a speech run, so the
 * mark is not repeated on every fragment. Longer narration, or any other speaker, ends the run.
 */
const MAX_BRIDGE_CHARS = 40;

export interface JesusRunStart {
  verse: number;
  partIndex: number;
  /** True for the first run in the passage: its avatar carries alt="Jesus"; later ones are aria-hidden. */
  first: boolean;
}

export interface SpeakerRunStart extends JesusRunStart {
  /** Speaker of the first fragment in the run. */
  speaker: string;
}

function key(verse: number, partIndex: number): string {
  return `${verse}:${partIndex}`;
}

/** Where each run of one speaker group's words begins (one mark per run, not per fragment). */
export function speakerRunStarts(verses: LaidOutVerse[], speakers: readonly string[]): Map<string, SpeakerRunStart> {
  const starts = new Map<string, SpeakerRunStart>();
  let inRun = false;
  let bridge = 0;
  for (const verse of verses) {
    verse.parts.forEach((part, partIndex) => {
      if (speakers.includes(part.speaker)) {
        if (!inRun) {
          starts.set(key(verse.number, partIndex), {
            verse: verse.number,
            partIndex,
            first: starts.size === 0,
            speaker: part.speaker,
          });
        }
        inRun = true;
        bridge = 0;
        return;
      }
      if (!inRun) return;
      if (part.speaker === "narrator" && !part.quoted) {
        bridge += part.text.trim().length;
        if (bridge > MAX_BRIDGE_CHARS) inRun = false;
        return;
      }
      inRun = false;
    });
  }
  return starts;
}

/** Where each run of Jesus' words begins (one gold cross and avatar per run, not per fragment). */
export function jesusRunStarts(verses: LaidOutVerse[]): Map<string, JesusRunStart> {
  const starts = new Map<string, JesusRunStart>();
  for (const [k, s] of speakerRunStarts(verses, [JESUS_SPEAKER])) {
    starts.set(k, { verse: s.verse, partIndex: s.partIndex, first: s.first });
  }
  return starts;
}

/** Where each run of the Father's words (the LORD or the voice from heaven) begins. */
export function godRunStarts(verses: LaidOutVerse[]): Map<string, SpeakerRunStart> {
  return speakerRunStarts(verses, GOD_SPEAKERS);
}

/** Where each run of the boy Jesus' words begins (Luke 2:49). */
export function childJesusRunStarts(verses: LaidOutVerse[]): Map<string, SpeakerRunStart> {
  return speakerRunStarts(verses, [CHILD_JESUS_SPEAKER]);
}

export function jesusRunStartAt(
  starts: Map<string, JesusRunStart>,
  verse: number,
  partIndex: number,
): JesusRunStart | undefined {
  return starts.get(key(verse, partIndex));
}

export function runStartAt<T extends JesusRunStart>(starts: Map<string, T>, verse: number, partIndex: number): T | undefined {
  return starts.get(key(verse, partIndex));
}

export function passageHasSpeaker(verses: LaidOutVerse[] | undefined, speaker: string): boolean {
  return Boolean(verses?.some((verse) => verse.parts.some((part) => part.speaker === speaker)));
}

/** True when the passage is John 1 and carries verse 14, so the Word-became-flesh mark applies. */
export function showsWordBecameFlesh(verses: LaidOutVerse[] | undefined, referencePrefix: string | undefined): boolean {
  if (!verses || !referencePrefix) return false;
  if (!/^John\s+1$/.test(referencePrefix.trim())) return false;
  return verses.some((verse) => verse.number === WORD_BECAME_FLESH_VERSE);
}

/** Which legend lines a passage needs: the Father's light, Christ's cross and picture, the Word mark. */
export function divineLegendFlags(verses: LaidOutVerse[] | undefined, referencePrefix: string | undefined) {
  return {
    hasLord: GOD_SPEAKERS.some((speaker) => passageHasSpeaker(verses, speaker)),
    hasJesus: passageHasSpeaker(verses, JESUS_SPEAKER) || passageHasSpeaker(verses, CHILD_JESUS_SPEAKER),
    hasWord: showsWordBecameFlesh(verses, referencePrefix),
  };
}
