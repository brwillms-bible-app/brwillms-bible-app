/**
 * Gentle study notes on surprising or archaic parts of Nave's 1896 index (Fab Five hybrid polish).
 * Notes explain Nave's 1896 framing; they never change or remove any index entry.
 * Client-safe: no Scripture text here.
 */
import type { NavesRef } from "@/lib/topics/types";

export interface TopicNote {
  /** 1-based number shown as the superscript marker. */
  n: number;
  id: string;
  text: string;
  /** Anchor id of the first marker that points here (for "Back to verse"). */
  backId: string;
  backLabel: string;
}

export const NOTE_REVERENCE =
  "In 1896 English, “fear” often meant reverence: awe and honor toward God (“the fear of the LORD”). This section gathers those verses, so it is about worship and trust more than being afraid.";
export const NOTE_HOLY_SPIRIT =
  "The classic 1896 subject index lists only one entry under “Grief”, and it is about grieving the Holy Spirit (Ephesians 4:30) and God being grieved by people (Hebrews 3), not about human sorrow. For comfort in grief, start with the “Start here” verses above, or see Sorrow and Afflictions and Adversities.";
export const NOTE_ENEMY_OX =
  "The classic 1896 subject index placed the command to return an enemy's stray ox or donkey here as an example of kindness toward enemies. It is about doing good to someone who has wronged you, not about animals.";
export const NOTE_MISCELLANY =
  "“Miscellany of Minor Sub-Topics” is a heading in the classic 1896 subject index for a group of smaller related notes that did not fit its other headings.";
export const NOTE_TEMPTATION_JESUS =
  "This 1896 heading refers to the devil urging Jesus to throw himself down from the temple (Matthew 4:5–6; Luke 4:9–11). It is a record of that temptation in the story, not advice.";

function refKey(r: NavesRef): string {
  return r.b + ":" + r.c + ":" + (r.vs ?? 0) + ":" + (r.ve ?? 0);
}

/** Note text for a subtopic heading, if any. */
export function noteForHeading(topicSlug: string, label: string): string | null {
  const l = label.trim();
  if (/^miscellany of minor sub-topics/i.test(l)) return NOTE_MISCELLANY;
  if (topicSlug === "grief" && /^attributed to the holy spirit/i.test(l)) return NOTE_HOLY_SPIRIT;
  if (topicSlug === "fear" && /^reverence\b/i.test(l)) return NOTE_REVERENCE;
  if (topicSlug === "suicide" && /^temptation to,? of jesus/i.test(l)) return NOTE_TEMPTATION_JESUS;
  return null;
}

/** Note text for a specific verse reference inside a topic, if any. */
export function noteForRef(topicSlug: string, ref: NavesRef): string | null {
  if (topicSlug === "forgiveness" && ref.b === "exodus" && ref.c === 23 && (ref.vs === 4 || ref.vs === 5 || (ref.vs != null && ref.vs <= 4 && (ref.ve ?? ref.vs) >= 5))) {
    return NOTE_ENEMY_OX;
  }
  return null;
}

export { refKey as noteRefKey };
