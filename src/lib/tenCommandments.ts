/**
 * The Ten Commandments set (approved by Barry, Dec 11, 2026; preview build).
 *
 * A card set of its own that opens when the reader reaches Mount Sinai in the Exodus story.
 * Scripture is never gated: Exodus 19 and 20 are open to read any time. Only this keepsake set,
 * in My Album and on the Exodus dashboard, waits for Sinai.
 *
 * The Scripture on every card is read straight from the bundled BSB pack (src/data/bsb-exodus.json)
 * and never retyped, so it cannot drift from the text. Titles and the "In plain words" notes are the
 * app's own words and are labelled as background, not Scripture. No figure of God is ever drawn:
 * the set is typographic, with light, cloud and fire only as ornament.
 */
import exodusBsb from "@/data/bsb-exodus.json";
import exodusScenes from "@/data/ot-scenes/exodus.json";

export const TEN_COMMANDMENTS_PATH = "/ten-commandments";
export const TEN_COMMANDMENTS_BOOK = "exodus";
/** Reaching Sinai: finishing this scene (Exodus 19) opens the set. */
export const SINAI_SCENE_ID = "exodus-at-mount-sinai";
/** Or finishing Exodus 19 in the chapter reader, or anything after it. */
export const SINAI_CHAPTER = 19;
export const SINAI_SCENE_TITLE = "At Mount Sinai";
export const SINAI_SCENE_HREF = "/scene/" + SINAI_SCENE_ID;

export interface Commandment {
  number: number;
  roman: string;
  /** Short heading in the app's own words (not Scripture). */
  title: string;
  /** Exodus 20 verse range (inclusive) whose BSB text is the commandment. */
  exodus: readonly [number, number];
  /** Deuteronomy 5 verse range (inclusive) for the retelling of the same commandment. */
  deuteronomy: readonly [number, number];
  /** One or two sentences in the app's own words. Background, not Scripture. */
  plain: string;
}

export const COMMANDMENTS: readonly Commandment[] = [
  {
    number: 1,
    roman: "I",
    title: "No other gods",
    exodus: [3, 3],
    deuteronomy: [7, 7],
    plain:
      "The LORD comes first. Verse 2 tells who is speaking: the God who had just brought Israel out of slavery in Egypt.",
  },
  {
    number: 2,
    roman: "II",
    title: "No idols",
    exodus: [4, 6],
    deuteronomy: [8, 10],
    plain:
      "Israel is not to make an image of God to bow down to. At Sinai they heard a voice from the fire and saw no form (Deuteronomy 4:12).",
  },
  {
    number: 3,
    roman: "III",
    title: "God\u2019s name",
    exodus: [7, 7],
    deuteronomy: [11, 11],
    plain: "God\u2019s name is to be spoken with honor, never carelessly and never to back up a lie.",
  },
  {
    number: 4,
    roman: "IV",
    title: "The Sabbath",
    exodus: [8, 11],
    deuteronomy: [12, 15],
    plain:
      "One day in seven is set apart for rest, for the whole household, the foreigner and the animals. Exodus gives creation as the reason; Deuteronomy 5:15 gives the rescue from Egypt.",
  },
  {
    number: 5,
    roman: "V",
    title: "Father and mother",
    exodus: [12, 12],
    deuteronomy: [16, 16],
    plain: "Parents are to be honored. This commandment comes with a promise of long life in the land.",
  },
  {
    number: 6,
    roman: "VI",
    title: "No murder",
    exodus: [13, 13],
    deuteronomy: [17, 17],
    plain: "Human life belongs to God and is protected. The word means the unlawful taking of life.",
  },
  {
    number: 7,
    roman: "VII",
    title: "Faithfulness",
    exodus: [14, 14],
    deuteronomy: [18, 18],
    plain: "Marriage is to be guarded and kept faithful.",
  },
  {
    number: 8,
    roman: "VIII",
    title: "No stealing",
    exodus: [15, 15],
    deuteronomy: [19, 19],
    plain: "What belongs to a neighbor, and the work behind it, is to be respected.",
  },
  {
    number: 9,
    roman: "IX",
    title: "Truthful words",
    exodus: [16, 16],
    deuteronomy: [20, 20],
    plain: "Speak truly about your neighbor, above all where a testimony could cost someone their name, goods or life.",
  },
  {
    number: 10,
    roman: "X",
    title: "No coveting",
    exodus: [17, 17],
    deuteronomy: [21, 21],
    plain:
      "This one is about wanting, not doing. It reaches the desire behind stealing and adultery. Deuteronomy 5:21 lists the neighbor\u2019s wife first, then the house.",
  },
];

/** Exodus 20:1-2, read before the first commandment. */
export const PREFACE_EXODUS: readonly [number, number] = [1, 2];

interface BsbChapter {
  chapter: number;
  verses: { verse: number; text: string }[];
}

function exodus20(): BsbChapter {
  const chapter = (exodusBsb as unknown as { chapters: BsbChapter[] }).chapters.find((c) => c.chapter === 20);
  if (!chapter) throw new Error("bsb-exodus.json has no chapter 20");
  return chapter;
}

/** Verbatim BSB text for an Exodus 20 verse range, verses joined by one space. */
export function exodus20Text(range: readonly [number, number]): string {
  const [from, to] = range;
  return exodus20()
    .verses.filter((v) => v.verse >= from && v.verse <= to)
    .map((v) => v.text)
    .join(" ");
}

export function commandmentText(c: Commandment): string {
  return exodus20Text(c.exodus);
}

export function prefaceText(): string {
  return exodus20Text(PREFACE_EXODUS);
}

function range(from: number, to: number): string {
  return from === to ? String(from) : from + "\u2013" + to;
}

export function exodusRef(c: Commandment): string {
  return "Exodus 20:" + range(c.exodus[0], c.exodus[1]);
}

export function deuteronomyRef(c: Commandment): string {
  return "Deuteronomy 5:" + range(c.deuteronomy[0], c.deuteronomy[1]);
}

/** Chapter-reader link that lands on the first verse of the commandment. */
export function exodusHref(c: Commandment): string {
  return "/book/exodus/20#v" + c.exodus[0];
}

export function deuteronomyHref(c: Commandment): string {
  return "/book/deuteronomy/5#v" + c.deuteronomy[0];
}

export const PREFACE_REF = "Exodus 20:" + range(PREFACE_EXODUS[0], PREFACE_EXODUS[1]);

/** Honest note on numbering: traditions divide the verses differently. Labelled as tradition. */
export const NUMBERING_NOTE =
  "Jewish, Catholic, Lutheran and Protestant traditions divide these verses a little differently. This set follows the common Protestant division.";

const EXODUS_SCENE_IDS: readonly string[] = (exodusScenes as { scenes: { id: string }[] }).scenes.map((s) => s.id);
const SINAI_INDEX = EXODUS_SCENE_IDS.indexOf(SINAI_SCENE_ID);

export interface ReadingProgress {
  completedSceneIds: readonly string[];
  completedChapterKeys: readonly string[];
}

/**
 * The unlock rule. The set is open once the reader has reached Sinai in Exodus:
 *  - finished the scene At Mount Sinai (Exodus 19), or any later Exodus scene, or
 *  - finished Exodus chapter 19 (or any later Exodus chapter) in the chapter reader.
 * Anything else, including scenes from other books, leaves it locked.
 */
export function tenCommandmentsUnlocked(progress: ReadingProgress): boolean {
  if (SINAI_INDEX >= 0) {
    for (const id of progress.completedSceneIds) {
      const at = EXODUS_SCENE_IDS.indexOf(id);
      if (at >= SINAI_INDEX) return true;
    }
  }
  for (const key of progress.completedChapterKeys) {
    const match = /^exodus:(\d+)$/.exec(key);
    if (match && Number(match[1]) >= SINAI_CHAPTER) return true;
  }
  return false;
}

export function hasTenCommandments(slug: string | null | undefined): boolean {
  return slug === TEN_COMMANDMENTS_BOOK;
}

export const LOCKED_TITLE = "Reach Mount Sinai to open the Ten Commandments";
export const LOCKED_BODY =
  "Finish the scene At Mount Sinai (Exodus 19), or finish Exodus 19 in the chapter reader, and the ten cards open. Exodus 20 is open to read any time. Only this card set waits.";
