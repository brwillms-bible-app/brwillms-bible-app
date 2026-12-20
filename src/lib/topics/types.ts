/** Client-safe types for Nave's Topical Bible subject lookup and Emmaus Pro quiz/devotional queries. */

export interface NavesRef {
  /** Canonical Emmaus book slug (e.g. "genesis", "psalms", "song-of-songs", "john"). */
  b: string;
  /** 1-based chapter number. */
  c: number;
  /** Optional 1-based start verse (omitted for whole-chapter references). */
  vs?: number;
  /** Optional 1-based end verse (omitted for single-verse or whole-chapter references). */
  ve?: number;
}

export interface TopicSummary {
  slug: string;
  title: string;
  section: string;
  /** Total mapped Scripture references (including cross-referenced topics when direct refs are 0). */
  refCount: number;
  /** References in open Emmaus books (with full chapter reader, audio, and art). */
  openBookRefCount: number;
  subtopicCount: number;
  seeAlso: string[];
  href: string;
}

export interface ResolvedTopicVerse {
  ref: NavesRef;
  /** Display reference, e.g. "Genesis 45:5–15" or "Ephesians 4:32". */
  label: string;
  bookSlug: string;
  bookName: string;
  /** True when the book is open in Emmaus (/book/<slug>/<ch>); false for coming-soon books (/read/<slug>/<ch>). */
  isOpenBook: boolean;
  /** Direct link into the Emmaus chapter reader (open books) or plain BSB reader (coming-soon books). */
  href: string;
  /** Exact BSB Scripture excerpt for the referenced verse(s), when available. */
  text: string;
  subtopicLabel: string;
}

export interface ResolvedTopicSubtopic {
  label: string;
  refs: ResolvedTopicVerse[];
}

export interface TopicCrossRef {
  slug: string;
  title: string;
  href: string;
  refCount: number;
}

export interface ResolvedTopicDetail {
  slug: string;
  title: string;
  section: string;
  refCount: number;
  openBookRefCount: number;
  comingSoonRefCount: number;
  subtopics: ResolvedTopicSubtopic[];
  seeAlso: TopicCrossRef[];
  /** When this headword is a cross-reference pointer (e.g. "Anxiety" -> "Care"), names the resolved primary topic. */
  redirectedFrom?: string;
  attribution: string;
}

export interface FeaturedSubjectChip {
  slug: string;
  label: string;
}

/** Everyday subjects surfaced as one-tap chips on "What's on your mind today?". */
export const FEATURED_SUBJECT_CHIPS: FeaturedSubjectChip[] = [
  { slug: "forgiveness", label: "Forgiveness" },
  { slug: "grief", label: "Grief & Sorrow" },
  { slug: "prayer", label: "Prayer" },
  { slug: "courage", label: "Courage" },
  { slug: "faith", label: "Faith" },
  { slug: "peace", label: "Peace" },
  { slug: "fear", label: "Fear" },
  { slug: "hope", label: "Hope" },
  { slug: "love", label: "Love" },
  { slug: "wisdom", label: "Wisdom" },
  { slug: "patience", label: "Patience" },
  { slug: "thankfulness", label: "Gratitude" },
  { slug: "humility", label: "Humility" },
  { slug: "anger", label: "Anger" },
  { slug: "mercy", label: "Mercy" },
  { slug: "joy", label: "Joy" },
];
