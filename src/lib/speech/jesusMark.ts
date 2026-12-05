import type { LaidOutVerse } from "@/lib/speech/sync";

/** Speaker id for Jesus in John narration scripts. */
export const JESUS_SPEAKER = "jesus";

/** Portrait used for the inline avatar, the char-jesus card, and the John cast list. */
export const JESUS_PORTRAIT = "/art/portraits/jesus.jpg";
export const JESUS_AVATAR = "/art/portraits/jesus-avatar.webp";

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

function key(verse: number, partIndex: number): string {
  return `${verse}:${partIndex}`;
}

/** Where each run of Jesus' words begins (one gold cross and avatar per run, not per fragment). */
export function jesusRunStarts(verses: LaidOutVerse[]): Map<string, JesusRunStart> {
  const starts = new Map<string, JesusRunStart>();
  let inRun = false;
  let bridge = 0;
  for (const verse of verses) {
    verse.parts.forEach((part, partIndex) => {
      if (part.speaker === JESUS_SPEAKER) {
        if (!inRun) {
          starts.set(key(verse.number, partIndex), { verse: verse.number, partIndex, first: starts.size === 0 });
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

export function jesusRunStartAt(
  starts: Map<string, JesusRunStart>,
  verse: number,
  partIndex: number,
): JesusRunStart | undefined {
  return starts.get(key(verse, partIndex));
}

export function passageHasSpeaker(verses: LaidOutVerse[] | undefined, speaker: string): boolean {
  return Boolean(verses?.some((verse) => verse.parts.some((part) => part.speaker === speaker)));
}
