/**
 * Pastoral SME review of the OpenBible.info "Key verses" layer (approved by Barry, Dec 20, 2026).
 * - Three proof-text exclusions on topics where the verse would be harmful or misleading.
 * - Ten warm, plain-English one-line context notes shown beneath the verse text in Key verses.
 * - Five well-known verses kept exactly as they are, with no extra note.
 * Notes are team-written guidance, never Scripture. Verse wording always comes from the BSB.
 */
import type { NavesRef } from "@/lib/topics/types";

type Verse = { b: string; c: number; v: number };

function covers(x: NavesRef, t: Verse): boolean {
  if (x.b !== t.b || x.c !== t.c) return false;
  if (x.vs == null) return true; // whole chapter
  return x.vs <= t.v && (x.ve ?? x.vs) >= t.v;
}

const ECCL_7_17: Verse = { b: "ecclesiastes", c: 7, v: 17 };
const COR_3_17: Verse = { b: "1-corinthians", c: 3, v: 17 };
const ISA_53_5: Verse = { b: "isaiah", c: 53, v: 5 };

/** Suicide / self-harm topics, including "taking your own life" style slugs. */
const SUICIDE_SLUG = /suicid|self-harm|self-injury|self-mutilation|self-murder|own-life|kill(ing)?-(yourself|myself|oneself)|early-death|euthanasia|end(ing)?-(your|my|ones)-life/;
/** Body weight, body image, physical health and self-harm topics. */
const BODY_SLUG = /fat|overweight|obes|weight|blood-pressure|bod(y|ies)|healthy|health|eating|glutton|fitness|self-harm|self-abuse|harming|cutting|diet|aids/;
/** Literal medical / physical-illness topics. */
const MEDICAL_SLUG = /allerg|sick|illness|disease|heal|doctor|medic|cancer|pain|asthma|aids|hospital|cure|injur/;
/** Atonement / suffering topics where Isaiah 53:5 stays, with a gentle note. */
const ATONEMENT_SLUG = /atonement|suffer|sacrifice|cross|easter|good-friday|redemption|savior|saviour|jesus|christ|passion|iniquity|communion|stripes|lamb|sin/;

export function isExcludedKeyVerse(topicSlug: string, ref: NavesRef): boolean {
  const s = topicSlug.toLowerCase();
  if (covers(ref, ECCL_7_17) && SUICIDE_SLUG.test(s)) return true;
  if (covers(ref, COR_3_17) && BODY_SLUG.test(s)) return true;
  if (covers(ref, ISA_53_5) && MEDICAL_SLUG.test(s) && !ATONEMENT_SLUG.test(s)) return true;
  return false;
}

const NOTES: Array<{ verse: Verse; note: string }> = [
  { verse: { b: "jeremiah", c: 29, v: 11 }, note: "Spoken to ancient Israelite exiles in Babylon, showing God's faithful care even in hard seasons rather than a promise of instant wealth." },
  { verse: { b: "philippians", c: 4, v: 13 }, note: "Paul wrote this about finding strength in Christ to stay steady in both hard times and good times (Philippians 4:11–13)." },
  { verse: { b: "matthew", c: 7, v: 1 }, note: "Jesus is warning against harsh, hypocritical judgment while still calling for wise discernment (Matthew 7:1–5)." },
  { verse: { b: "romans", c: 8, v: 28 }, note: "God can bring real good even through hardship — this does not mean the pain or hardship itself is good." },
  { verse: { b: "psalms", c: 37, v: 4 }, note: "Finding joy in God gradually shapes our desires around Him, rather than acting like a blank-check wish list." },
  { verse: { b: "mark", c: 11, v: 24 }, note: "Read alongside 1 John 5:14 — Jesus is encouraging bold, trusting prayer aligned with God's good will." },
  { verse: { b: "matthew", c: 21, v: 22 }, note: "Read alongside 1 John 5:14 — Jesus is encouraging bold, trusting prayer aligned with God's good will." },
  { verse: { b: "2-chronicles", c: 7, v: 14 }, note: "Spoken to ancient Israel at the dedication of the Temple, read today as a call to humility and prayer." },
  { verse: { b: "matthew", c: 18, v: 20 }, note: "Jesus said this while teaching people how to work through conflict and reconcile with one another (Matthew 18:15–20)." },
  { verse: { b: "jeremiah", c: 33, v: 3 }, note: "Spoken to Jeremiah while he was in prison about God's promise to restore Jerusalem, inviting readers to call out to God." },
];

export const ISAIAH_53_5_ATONEMENT_NOTE =
  "Isaiah wrote this about the Suffering Servant, whom Christians recognize as Jesus, who suffered for our sins; it is not a promise that every sickness will be cured.";

/** Verses the Pastoral SME kept exactly as they are (no extra note). */
export const KEPT_AS_IS: Verse[] = [
  { b: "proverbs", c: 3, v: 5 },
  { b: "isaiah", c: 41, v: 10 },
  { b: "joshua", c: 1, v: 9 },
  { b: "1-john", c: 5, v: 14 },
  { b: "habakkuk", c: 1, v: 5 },
];

/** Plain-English context note for a Key verse, if the review assigned one. */
export function keyVerseContextNote(topicSlug: string, ref: NavesRef): string | undefined {
  for (const n of NOTES) if (covers(ref, n.verse)) return n.note;
  const s = topicSlug.toLowerCase();
  if (covers(ref, ISA_53_5) && ATONEMENT_SLUG.test(s)) return ISAIAH_53_5_ATONEMENT_NOTE;
  return undefined;
}
