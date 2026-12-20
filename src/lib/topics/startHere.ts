/**
 * Curated "Start here" verses for the core feeling topics (Fab Five hybrid polish, approved by Barry Dec 20, 2026).
 * Only references live here. The wording shown to readers is always read from the repo's own BSB text
 * (data/bsb-official.txt) at request time, never typed by hand.
 */
import type { NavesRef } from "@/lib/topics/types";

export interface StartHereSpec {
  /** Short, warm lead-in (team-written, not Scripture). */
  intro: string;
  refs: NavesRef[];
}

const GRIEF: StartHereSpec = {
  intro: "When you are grieving, these verses are a gentle place to begin.",
  refs: [
    { b: "psalms", c: 34, vs: 18 },
    { b: "matthew", c: 5, vs: 4 },
    { b: "john", c: 11, vs: 35 },
    { b: "revelation", c: 21, vs: 4 },
    { b: "2-corinthians", c: 1, vs: 3, ve: 4 },
  ],
};

const FEAR: StartHereSpec = {
  intro: "When you are afraid, these verses remind you that God is with you.",
  refs: [
    { b: "isaiah", c: 41, vs: 10 },
    { b: "psalms", c: 23, vs: 4 },
    { b: "psalms", c: 56, vs: 3 },
    { b: "2-timothy", c: 1, vs: 7 },
    { b: "john", c: 14, vs: 27 },
  ],
};

const ANXIETY: StartHereSpec = {
  intro: "When worry weighs on you, these verses invite you to bring it to God.",
  refs: [
    { b: "philippians", c: 4, vs: 6, ve: 7 },
    { b: "matthew", c: 6, vs: 34 },
    { b: "1-peter", c: 5, vs: 7 },
    { b: "psalms", c: 94, vs: 19 },
  ],
};

const DESPAIR: StartHereSpec = {
  intro: "When hope feels far away, these verses speak of God's faithfulness and love.",
  refs: [
    { b: "psalms", c: 42, vs: 11 },
    { b: "lamentations", c: 3, vs: 22, ve: 23 },
    { b: "romans", c: 8, vs: 38, ve: 39 },
    { b: "isaiah", c: 40, vs: 31 },
  ],
};

const DEPRESSION: StartHereSpec = {
  intro: "When everything feels heavy and dark, these verses are a gentle place to begin.",
  refs: [
    { b: "psalms", c: 34, vs: 18 },
    { b: "psalms", c: 42, vs: 11 },
    { b: "isaiah", c: 41, vs: 10 },
    { b: "matthew", c: 11, vs: 28 },
    { b: "2-corinthians", c: 1, vs: 3, ve: 4 },
  ],
};

const ABUSE: StartHereSpec = {
  intro: "If someone is hurting you, you matter to God. These verses are a gentle place to begin, and please reach out to someone safe.",
  refs: [
    { b: "psalms", c: 9, vs: 9 },
    { b: "psalms", c: 34, vs: 18 },
    { b: "psalms", c: 27, vs: 10 },
    { b: "isaiah", c: 43, vs: 2 },
  ],
};

/** Shown under the 988/911 crisis card on suicide / self-harm topics. */
const CRISIS_COMFORT: StartHereSpec = {
  intro: "You are deeply loved. These verses are here whenever you are ready.",
  refs: [
    { b: "psalms", c: 34, vs: 18 },
    { b: "psalms", c: 46, vs: 1 },
    { b: "romans", c: 8, vs: 38, ve: 39 },
    { b: "matthew", c: 11, vs: 28 },
  ],
};

const FORGIVENESS: StartHereSpec = {
  intro: "Whether you need to be forgiven or to forgive, these verses are a good place to start.",
  refs: [
    { b: "1-john", c: 1, vs: 9 },
    { b: "psalms", c: 103, vs: 12 },
    { b: "ephesians", c: 4, vs: 32 },
    { b: "matthew", c: 6, vs: 14, ve: 15 },
    { b: "luke", c: 23, vs: 34 },
  ],
};

/** Keyed by the topic slug the reader opened (pointer headwords like anxiety/despair included). */
export const START_HERE_BY_SLUG: Record<string, StartHereSpec> = {
  grief: GRIEF,
  sorrow: GRIEF,
  mourning: GRIEF,
  fear: FEAR,
  anxiety: ANXIETY,
  care: ANXIETY,
  despair: DESPAIR,
  discouragement: DESPAIR,
  despondency: DESPAIR,
  forgiveness: FORGIVENESS,
};

/**
 * Sensitive / crisis topics locked to pastoral curation (OpenBible.info votes never choose their top verses).
 * Matched on the slug the reader opened and on the Nave's headword shown.
 */
export const LOCKED_TOPIC_PATTERNS: RegExp[] = [
  /suicid/, /self-harm/, /self-injury/, /self-mutilation/, /self-murder/, /self-destruction/, /cutting/, /kill(ing)?-yourself/,
  /own-life/, /abuse/, /domestic-violence/, /molest/, /rape/,
  /depress/, /grief|griev|mourning/, /despair|desponden|discourag|hopeless/, /anxiety|anxious|worry/, /^fear/, /forgiv/,
  /^care$/,
];

export function isLockedTopic(slug: string): boolean {
  const s = slug.toLowerCase();
  return LOCKED_TOPIC_PATTERNS.some((re) => re.test(s));
}

export const CURATED_LOCKED_START_HERE: Record<string, StartHereSpec> = {
  depression: DEPRESSION,
  depressed: DEPRESSION,
  "being-depressed": DEPRESSION,
  "anxiety-and-depression": DEPRESSION,
  abuse: ABUSE,
  "domestic-abuse": ABUSE,
  "child-abuse": ABUSE,
  "emotional-abuse": ABUSE,
  "physical-abuse": ABUSE,
  suicide: CRISIS_COMFORT,
  "taking-your-own-life": CRISIS_COMFORT,
  "killing-yourself": CRISIS_COMFORT,
  "committing-suicide": CRISIS_COMFORT,
  "self-harm": CRISIS_COMFORT,
  "self-injury": CRISIS_COMFORT,
  "self-murder": CRISIS_COMFORT,
};
