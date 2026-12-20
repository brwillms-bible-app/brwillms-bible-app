import "server-only";
import fs from "node:fs";
import path from "node:path";
import { findBook } from "@/lib/bible/books";
import { builtBookSlugs } from "@/lib/bookSwitcher";
import { jumpBooks, jumpHref, type JumpBook } from "@/lib/verseJump";
import { getTriviaSet, triviaSlugs, type TriviaProof } from "@/lib/trivia";
import { CURATED_LOCKED_START_HERE, START_HERE_BY_SLUG, isLockedTopic } from "@/lib/topics/startHere";
import { getOpenBibleTopic, rankedOpenBibleRefs, searchOpenBibleTopics } from "@/lib/topics/openbible";
import { isExcludedKeyVerse, keyVerseContextNote } from "@/lib/topics/keyVerseReview";
import { noteForHeading, noteForRef, type TopicNote } from "@/lib/topics/notes";
import { detectCrisis } from "@/lib/feelingFinder/crisis";
import type {
  NavesRef,
  ResolvedTopicDetail,
  ResolvedTopicSubtopic,
  ResolvedTopicVerse,
  TopicCrossRef,
  TopicSummary,
} from "@/lib/topics/types";

export type {
  NavesRef,
  ResolvedTopicDetail,
  ResolvedTopicSubtopic,
  ResolvedTopicVerse,
  TopicCrossRef,
  TopicSummary,
};

interface RawSubtopic {
  label: string;
  refs: NavesRef[];
}

interface RawTopic {
  slug: string;
  title: string;
  section: string;
  refCount: number;
  subtopics: RawSubtopic[];
  seeAlso?: string[];
}

interface RawDataset {
  meta: {
    source: string;
    dataset: string;
    generatedAt: string;
    topicCount: number;
    topicsWithRefs: number;
    subtopicCount: number;
    mappedRefCount: number;
  };
  topics: RawTopic[];
}

export interface TopicQuizQuestion {
  bookSlug: string;
  book: string;
  id: string;
  reference: string;
  question: string;
  options: string[];
  answer: number;
  why: string;
  proof: TriviaProof;
  topics: string[];
  isCheckpoint: boolean;
}

export interface TopicStudyBundle {
  topic: ResolvedTopicDetail;
  questions: TopicQuizQuestion[];
}

/** Friendly modern search aliases that map to classic 1896 Nave's headwords. */
const MODERN_ALIASES: Record<string, string[]> = {
  worry: ["anxiety", "care", "fear"],
  anxious: ["anxiety", "care"],
  anxiety: ["anxiety", "care", "fear"],
  grief: ["grief", "sorrow", "afflictions-and-adversities"],
  grieving: ["grief", "sorrow", "afflictions-and-adversities"],
  mourning: ["mourning", "sorrow", "grief"],
  sad: ["sorrow", "despondency", "grief"],
  sadness: ["sorrow", "despondency", "grief"],
  depression: ["despondency", "sorrow", "afflictions-and-adversities"],
  depressed: ["despondency", "sorrow"],
  lonely: ["solitude", "forsaken", "comfort"],
  loneliness: ["solitude", "forsaken", "comfort"],
  healing: ["health", "miracles", "disease"],
  heal: ["health", "miracles"],
  grace: ["grace-of-god", "mercy"],
  gratitude: ["thankfulness", "thanksgiving", "praise"],
  grateful: ["thankfulness", "praise"],
  trust: ["trust", "faith", "confidence"],
  comfort: ["comfort", "consolation", "peace"],
  forgive: ["forgiveness", "pardon", "mercy"],
  forgiving: ["forgiveness", "pardon"],
  courageous: ["courage", "boldness"],
  brave: ["courage", "boldness"],
  stress: ["care", "peace", "rest"],
  stressed: ["care", "peace", "rest"],
  tired: ["rest", "weariness"],
  worn: ["weary", "tired", "rest"],
  exhausted: ["rest", "weariness"],
  guidance: ["guidance", "wisdom", "counsel"],
  marriage: ["marriage", "husband", "wife"],
  parenting: ["children", "parents", "family"],
  money: ["riches", "covetousness", "stewardship"],
  doubt: ["doubting", "unbelief", "faith"],
  guilt: ["guilt", "confession-of-sin", "forgiveness"],
  shame: ["shame", "forgiveness"],
};

let datasetCache: RawDataset | null = null;
let bySlugCache: Map<string, RawTopic> | null = null;
let bsbVerseMapCache: Map<string, string> | null = null;

function loadDataset(): RawDataset {
  if (datasetCache) return datasetCache;
  const raw = fs.readFileSync(path.join(process.cwd(), "data/naves-topics.json"), "utf8");
  datasetCache = JSON.parse(raw) as RawDataset;
  bySlugCache = new Map(datasetCache.topics.map((t) => [t.slug, t]));
  return datasetCache;
}

function getBySlugMap(): Map<string, RawTopic> {
  if (!bySlugCache) loadDataset();
  return bySlugCache!;
}

function bookMap(): Map<string, JumpBook> {
  return new Map(jumpBooks(builtBookSlugs()).map((b) => [b.slug, b]));
}

function loadBsbVerseMap(): Map<string, string> {
  if (bsbVerseMapCache) return bsbVerseMapCache;
  const byCanonical = new Map(jumpBooks(builtBookSlugs()).map((b) => [b.canonicalName, b]));
  const map = new Map<string, string>();
  const text = fs.readFileSync(path.join(process.cwd(), "data/bsb-official.txt"), "utf8");
  for (const line of text.split(/\r?\n/)) {
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    const m = /^(.+?)\s+(\d+):(\d+)$/.exec(line.slice(0, tab).trim());
    if (!m) continue;
    const info = findBook(m[1]!);
    const book = info ? byCanonical.get(info.name) : undefined;
    if (!book) continue;
    const verseText = line.slice(tab + 1).replace(/\t/g, " ").trim();
    map.set(book.slug + ":" + m[2] + ":" + m[3], verseText);
  }
  bsbVerseMapCache = map;
  return map;
}

/** Formats a canonical NavesRef as a clean display label (e.g. "Genesis 45:5–15" or "Philemon 10–18"). */
export function formatNavesRef(ref: NavesRef, book?: JumpBook): string {
  const name = book?.name ?? ref.b;
  const singleChapter = (book?.chapterVerses.length ?? 2) === 1;
  if (ref.vs == null) return singleChapter ? name : name + " " + ref.c;
  const range = ref.ve && ref.ve > ref.vs ? ref.vs + "–" + ref.ve : String(ref.vs);
  return singleChapter ? name + " " + range : name + " " + ref.c + ":" + range;
}

/** Extracts exact BSB Scripture text for a NavesRef (up to 3 verses inline so cards stay readable). */
function bsbExcerptFor(ref: NavesRef, verseMap: Map<string, string>): string {
  if (ref.vs == null) {
    // Whole-chapter reference: show opening verse as preview
    const v1 = verseMap.get(ref.b + ":" + ref.c + ":1");
    return v1 ? v1 + " …" : "";
  }
  const end = ref.ve ?? ref.vs;
  const maxEnd = Math.min(end, ref.vs + 2);
  const parts: string[] = [];
  for (let v = ref.vs; v <= maxEnd; v++) {
    const t = verseMap.get(ref.b + ":" + ref.c + ":" + v);
    if (t) parts.push(t);
  }
  if (parts.length === 0) return "";
  const joined = parts.join(" ");
  return end > maxEnd ? joined + " …" : joined;
}

/** Full exact BSB text for a short curated range (Start here boxes show the whole passage). */
function bsbFullFor(ref: NavesRef, verseMap: Map<string, string>): string {
  const start = ref.vs ?? 1;
  const end = ref.vs == null ? start : (ref.ve ?? ref.vs);
  const parts: string[] = [];
  for (let v = start; v <= end; v++) {
    const tx = verseMap.get(ref.b + ":" + ref.c + ":" + v);
    if (tx) parts.push(tx);
  }
  return parts.join(" ");
}

function refKeyOf(x: NavesRef): string {
  return x.b + ":" + x.c + ":" + (x.vs ?? 0) + ":" + (x.ve ?? 0);
}

/** Unique references of a topic, split into open-book and coming-soon books (open + coming === total). */
function countTopicRefs(topic: RawTopic, books: Map<string, JumpBook>) {
  const seen = new Set<string>();
  let open = 0;
  let soon = 0;
  for (const st of topic.subtopics) {
    for (const x of st.refs) {
      const k = refKeyOf(x);
      if (seen.has(k)) continue;
      seen.add(k);
      const book = books.get(x.b);
      if (!book) continue;
      if (book.built) open++;
      else soon++;
    }
  }
  return { total: open + soon, open, soon };
}

function normQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function effectiveTopicFor(raw: RawTopic, bySlug: Map<string, RawTopic>): RawTopic {
  if (raw.refCount > 0) return raw;
  for (const targetSlug of raw.seeAlso ?? []) {
    const target = bySlug.get(targetSlug);
    if (target && target.refCount > 0) return target;
  }
  return raw;
}

function toSummary(raw: RawTopic, books: Map<string, JumpBook>, bySlug: Map<string, RawTopic>): TopicSummary {
  const eff = effectiveTopicFor(raw, bySlug);
  const counts = countTopicRefs(eff, books);
  return {
    slug: raw.slug,
    title: raw.title,
    section: raw.section,
    refCount: counts.total,
    openBookRefCount: counts.open,
    comingSoonRefCount: counts.soon,
    subtopicCount: eff.subtopics.length,
    seeAlso: raw.seeAlso ?? [],
    href: "/topics/" + raw.slug,
  };
}

/** Returns dataset attribution and total counts. */
export function getNavesMeta() {
  return loadDataset().meta;
}

/**
 * Searches Nave's Topical Bible subjects by keyword or phrase.
 * Ranks exact matches and curated modern aliases first, then prefix matches, then word-boundary matches.
 */
function searchTopicsOnce(query: string, limit = 8): TopicSummary[] {
  const norm = normQuery(query);
  if (norm.length < 2) return [];
  const words = norm.split(" ").filter((w) => w.length >= 2);
  if (words.length === 0) return [];

  const ds = loadDataset();
  const bySlug = getBySlugMap();
  const books = bookMap();
  const scored = new Map<string, { topic: RawTopic; score: number }>();

  const consider = (topic: RawTopic, score: number) => {
    const prev = scored.get(topic.slug);
    if (!prev || score < prev.score) scored.set(topic.slug, { topic, score });
  };

  // 1. Curated modern aliases (e.g. "worry" -> anxiety/care, "grace" -> grace-of-god)
  const aliasSlugs = MODERN_ALIASES[norm] ?? (words.length === 1 ? MODERN_ALIASES[words[0]!] : undefined);
  if (aliasSlugs) {
    aliasSlugs.forEach((slug, idx) => {
      const t = bySlug.get(slug);
      if (t) consider(t, idx * 2);
    });
  }

  // 2. Direct topic title matching across all 5,319 subjects
  for (const t of ds.topics) {
    const titleNorm = normQuery(t.title);
    if (titleNorm === norm) {
      consider(t, 0);
      continue;
    }
    if (titleNorm.startsWith(norm + " ") || titleNorm.startsWith(norm + ",")) {
      consider(t, 5);
      continue;
    }
    if (titleNorm.startsWith(norm)) {
      consider(t, 10);
      continue;
    }
    const titleWords = titleNorm.split(" ");
    if (words.every((w) => titleWords.some((tw) => tw === w || tw.startsWith(w)))) {
      const exactWordHit = words.every((w) => titleWords.includes(w));
      consider(t, exactWordHit ? 15 : 22);
    }
  }

  const navesHits = [...scored.values()]
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      const aRefs = effectiveTopicFor(a.topic, bySlug).refCount;
      const bRefs = effectiveTopicFor(b.topic, bySlug).refCount;
      if (bRefs !== aRefs) return bRefs - aRefs;
      return a.topic.title.localeCompare(b.topic.title);
    })
    .slice(0, limit)
    .map(({ topic }) => toSummary(topic, books, bySlug));

  // Modern everyday subjects from OpenBible.info (e.g. loneliness, depression, stress, burnout) that
  // have no Nave's headword, or whose OpenBible name differs. Crisis queries never reach topic results
  // in the UI (the 988/911 card takes priority), but skip them here too for safety.
  if (detectCrisis(query).crisis) return navesHits;
  const modern: TopicSummary[] = [];
  for (const ob of searchOpenBibleTopics(query, 4)) {
    if (navesHits.some((t) => t.slug === ob.slug) || bySlug.has(ob.slug)) continue;
    const detail = getOpenBibleOnlyDetail(ob.slug);
    if (!detail) continue;
    modern.push({
      slug: ob.slug,
      title: ob.title,
      section: ob.title[0]!.toUpperCase(),
      refCount: detail.topLayer?.refs.length ?? 0,
      openBookRefCount: detail.topLayer?.refs.filter((v) => v.isOpenBook).length ?? 0,
      subtopicCount: 0,
      seeAlso: detail.seeAlso.map((x) => x.slug),
      href: "/topics/" + ob.slug,
    });
  }
  // Exact modern match first (e.g. "loneliness"), otherwise after Nave's hits.
  const exactModern = modern.filter((m) => m.slug === norm || m.title.toLowerCase() === norm);
  const restModern = modern.filter((m) => !exactModern.includes(m));
  // Never surface a dead-end subject with no verses at all (e.g. Nave's "Comfort" is only a "See ..." pointer).
  return [...exactModern, ...navesHits, ...restModern].filter((t) => t.refCount > 0).slice(0, limit);
}

const PHRASE_STOPWORDS = new Set([
  "i", "im", "i'm", "am", "me", "my", "myself", "we", "us", "our", "you", "your", "he", "she", "it", "they", "them",
  "is", "are", "was", "were", "be", "been", "being", "do", "does", "did", "have", "has", "had", "can", "cant", "cannot",
  "will", "would", "should", "could", "the", "a", "an", "and", "or", "but", "of", "to", "in", "on", "at", "for", "with",
  "about", "from", "by", "so", "too", "very", "really", "just", "feel", "feeling", "feels", "felt", "like", "why",
  "what", "how", "when", "not", "no", "dont", "all", "some", "this", "that", "get", "got", "out",
]);

/**
 * Public subject search. Tries the whole query first; if a natural phrase (e.g. "I'm worn out") finds nothing,
 * retries with its meaningful words (aliases included) so everyday phrases still surface Bible subjects.
 * Crisis phrases always return no subjects (the 988/911 card takes priority).
 */
export function searchTopics(query: string, limit = 8): TopicSummary[] {
  if (detectCrisis(query).crisis) return [];
  const direct = searchTopicsOnce(query, limit);
  if (direct.length > 0) return direct;
  const words = normQuery(query)
    .split(" ")
    .filter((w) => w.length >= 3 && !PHRASE_STOPWORDS.has(w));
  if (words.length === 0 || normQuery(query).split(" ").length < 2) return direct;
  const merged: TopicSummary[] = [];
  const seen = new Set<string>();
  // Longer words first (usually the emotional keyword), then original order.
  const ordered = [...words].sort((a, b) => b.length - a.length);
  for (const w of ordered) {
    for (const hit of searchTopicsOnce(w, limit)) {
      if (seen.has(hit.slug)) continue;
      seen.add(hit.slug);
      merged.push(hit);
    }
  }
  return merged.slice(0, limit);
}

/**
 * Resolves a single Nave's topic slug into its full list of subtopics and BSB-backed verses.
 * Open books link directly into /book/<slug>/<ch>#vN; coming-soon books are clearly flagged
 * (isOpenBook: false) and link to /read/<readSlug>/<ch>#vN.
 */
export function getTopicDetail(
  slug: string,
  options?: { maxRefsPerSubtopic?: number; maxTotalRefs?: number },
): ResolvedTopicDetail | null {
  const ds = loadDataset();
  const bySlug = getBySlugMap();
  const raw = bySlug.get(slug.toLowerCase());
  if (!raw) return getOpenBibleOnlyDetail(slug);

  const books = bookMap();
  const verseMap = loadBsbVerseMap();
  // Default: show the complete 1896 index. Previews (the /on-your-mind panel) may pass caps.
  const maxPerSub = options?.maxRefsPerSubtopic ?? Number.POSITIVE_INFINITY;
  const maxTotal = options?.maxTotalRefs ?? Number.POSITIVE_INFINITY;

  let primary = raw;
  let redirectedFrom: string | undefined;
  if (raw.refCount === 0 && raw.seeAlso && raw.seeAlso.length > 0) {
    const firstTarget = raw.seeAlso.map((s) => bySlug.get(s)).find((t) => t && t.refCount > 0);
    if (firstTarget) {
      redirectedFrom = raw.title;
      primary = firstTarget;
    }
  }

  // Also include related cross-referenced verses if primary has <= 5 direct refs (e.g. Grief -> Sorrow)
  const extraSeeAlso = new Set<string>([...(raw.seeAlso ?? []), ...(primary.seeAlso ?? [])]);
  extraSeeAlso.delete(primary.slug);
  extraSeeAlso.delete(raw.slug);

  const subtopics: ResolvedTopicSubtopic[] = [];
  let totalIncluded = 0;

  const resolveRef = (ref: NavesRef, subtopicLabel: string): ResolvedTopicVerse | null => {
    const book = books.get(ref.b);
    if (!book) return null;
    const isOpenBook = book.built;
    return {
      ref,
      label: formatNavesRef(ref, book),
      bookSlug: book.slug,
      bookName: book.name,
      isOpenBook,
      href: jumpHref(book, ref.c, ref.vs),
      text: bsbExcerptFor(ref, verseMap),
      subtopicLabel,
    };
  };

  for (const st of primary.subtopics) {
    if (totalIncluded >= maxTotal) break;
    // Keep Nave's own 1896 order so the historical index stays intact.
    const sorted = st.refs;

    const resolved: ResolvedTopicVerse[] = [];
    for (const r of sorted) {
      if (resolved.length >= maxPerSub || totalIncluded >= maxTotal) break;
      const item = resolveRef(r, st.label);
      if (item) {
        resolved.push(item);
        totalIncluded++;
      }
    }
    if (resolved.length > 0) {
      subtopics.push({ label: st.label, refs: resolved, totalRefs: st.refs.length });
    }
  }

  // Counts are over the FULL unique index, never over the rendered subset, so every surface agrees.
  const counts = countTopicRefs(primary, books);

  // Curated "Start here" verses (wording read from the repo BSB text).
  const startSpec = START_HERE_BY_SLUG[raw.slug] ?? (redirectedFrom ? START_HERE_BY_SLUG[primary.slug] : undefined);
  const startHere = startSpec
    ? {
        intro: startSpec.intro,
        refs: startSpec.refs
          .map((x) => {
            const v = resolveRef(x, "Start here");
            return v ? { ...v, text: bsbFullFor(x, verseMap) } : null;
          })
          .filter((v): v is ResolvedTopicVerse => v !== null),
      }
    : undefined;

  const topLayer = buildTopLayer({
    slug: raw.slug,
    primarySlug: primary.slug,
    startHere,
    navesRefs: primary.subtopics.flatMap((st) => st.refs),
    resolve: (x) => {
      const v = resolveRef(stripVotes(x), "Key verses");
      return v ? { ...v, text: bsbFullFor(x, verseMap) } : null;
    },
  });

  // Study notes: number markers in reading order; identical note texts share one number.
  const notes: TopicNote[] = [];
  const noteIndex = new Map<string, TopicNote>();
  const noteFor = (text: string, backId: string, backLabel: string): number => {
    let note = noteIndex.get(text);
    if (!note) {
      note = { n: notes.length + 1, id: "naves-note-" + (notes.length + 1), text, backId, backLabel };
      noteIndex.set(text, note);
      notes.push(note);
    }
    return note.n;
  };
  subtopics.forEach((st, si) => {
    st.anchorId = "naves-sub-" + si;
    const hn = noteForHeading(primary.slug, st.label) ?? noteForHeading(raw.slug, st.label);
    if (hn) st.noteNumbers = [noteFor(hn, st.anchorId, "Back to heading")];
    st.refs.forEach((v, vi) => {
      v.anchorId = "naves-ref-" + si + "-" + vi;
      const rn = noteForRef(primary.slug, v.ref) ?? noteForRef(raw.slug, v.ref);
      if (rn) v.noteNumbers = [noteFor(rn, v.anchorId, "Back to verse")];
    });
  });

  // Build resolved cross-reference chips
  const seeAlso: TopicCrossRef[] = [...extraSeeAlso]
    .map((s) => bySlug.get(s))
    .filter((t): t is RawTopic => Boolean(t))
    .map((t) => ({
      slug: t.slug,
      title: t.title,
      href: "/topics/" + t.slug,
      refCount: effectiveTopicFor(t, bySlug).refCount,
    }));

  return {
    slug: raw.slug,
    title: raw.title,
    section: raw.section,
    refCount: counts.total,
    openBookRefCount: counts.open,
    comingSoonRefCount: counts.soon,
    shownRefCount: totalIncluded,
    indexSlug: primary.slug,
    subtopics,
    seeAlso,
    ...(startHere && startHere.refs.length > 0 ? { startHere } : {}),
    ...(topLayer ? { topLayer } : {}),
    locked: isLockedTopic(raw.slug) || isLockedTopic(primary.slug),
    ...(notes.length > 0 ? { notes } : {}),
    ...(isCrisisTopicSlug(raw.slug) || isCrisisTopicSlug(primary.slug) ? { crisis: true } : {}),
    ...(redirectedFrom ? { redirectedFrom } : {}),
    attribution: ds.meta.source,
  };
}

/**
 * Queries all tagged Emmaus trivia questions (and optional checkpoint questions) matching a Nave's topic slug.
 * Also includes questions tagged with direct seeAlso slugs when includeRelated is true (default).
 * Foundation for Emmaus Pro's subject-based quiz and devotional builder.
 */
export function getQuestionsByTopic(
  topicSlug: string,
  options?: { openBooksOnly?: boolean; includeCheckpoints?: boolean; includeRelated?: boolean },
): TopicQuizQuestion[] {
  const bySlug = getBySlugMap();
  const slug = topicSlug.toLowerCase().trim();
  const includeCheckpoints = options?.includeCheckpoints ?? true;
  const includeRelated = options?.includeRelated ?? true;
  const openSlugs = options?.openBooksOnly ? new Set(builtBookSlugs()) : null;

  const targetSlugs = new Set<string>([slug]);
  const raw = bySlug.get(slug);
  if (includeRelated && raw?.seeAlso) {
    for (const s of raw.seeAlso) targetSlugs.add(s);
  }
  const aliases = MODERN_ALIASES[slug];
  if (includeRelated && aliases) {
    for (const s of aliases) targetSlugs.add(s);
  }

  const out: TopicQuizQuestion[] = [];
  for (const bookSlug of triviaSlugs()) {
    if (openSlugs && !openSlugs.has(bookSlug)) continue;
    const set = getTriviaSet(bookSlug);
    if (!set) continue;

    for (const q of set.questions) {
      const topics = q.topics ?? [];
      if (topics.some((t) => targetSlugs.has(t))) {
        out.push({
          bookSlug: set.slug,
          book: set.book,
          id: q.id,
          reference: q.reference,
          question: q.question,
          options: q.options,
          answer: q.answer,
          why: q.why,
          proof: q.proof,
          topics,
          isCheckpoint: false,
        });
      }
    }

    if (includeCheckpoints) {
      for (const cp of set.checkpoints ?? []) {
        for (const q of cp.questions) {
          const topics = q.topics ?? [];
          if (topics.some((t) => targetSlugs.has(t))) {
            out.push({
              bookSlug: set.slug,
              book: set.book,
              id: q.id,
              reference: q.reference,
              question: q.question,
              options: q.options,
              answer: q.answer,
              why: q.why,
              proof: q.proof,
              topics,
              isCheckpoint: true,
            });
          }
        }
      }
    }
  }

  // Exact slug matches first, then related matches
  out.sort((a, b) => {
    const aExact = a.topics.includes(slug) ? 0 : 1;
    const bExact = b.topics.includes(slug) ? 0 : 1;
    return aExact - bExact || a.book.localeCompare(b.book) || a.id.localeCompare(b.id);
  });
  return out;
}

/**
 * Returns both Nave's Scripture references and matching tagged quiz questions for a subject.
 * Ready for Emmaus Pro's subject-based devotional & quiz builder.
 */
export function getTopicStudyBundle(topicSlug: string): TopicStudyBundle | null {
  const topic = getTopicDetail(topicSlug);
  if (!topic) return null;
  const questions = getQuestionsByTopic(topicSlug);
  return { topic, questions };
}

/** Suicide / self-harm topic slugs always show the 988/911 crisis help card first. */
const CRISIS_TOPIC_SLUGS = new Set(["suicide", "self-harm", "self-murder", "taking-your-own-life", "taking-my-own-life", "killing-yourself", "committing-suicide", "assisted-suicide", "suicide-and-going-to-heaven", "thoughts-of-suicide"]);

export function isCrisisTopicSlug(slug: string): boolean {
  const s = slug.toLowerCase().trim();
  return CRISIS_TOPIC_SLUGS.has(s) || detectCrisis(s.replace(/-/g, " ")).crisis;
}

/** True when a Jump search query is a crisis / self-harm phrase (uses the feeling-finder detector). */
export function isCrisisQuery(query: string): boolean {
  return detectCrisis(query).crisis;
}

export interface TopLayer {
  kind: "curated" | "openbible";
  title: string;
  intro: string;
  refs: ResolvedTopicVerse[];
}

const KEY_VERSES_MAX = 8;
const KEY_VERSES_MIN = 5;

function stripVotes(x: NavesRef): NavesRef {
  return { b: x.b, c: x.c, ...(x.vs != null ? { vs: x.vs } : {}), ...(x.ve != null ? { ve: x.ve } : {}) };
}

function overlaps(a: NavesRef, b: NavesRef): boolean {
  if (a.b !== b.b || a.c !== b.c) return false;
  const aStart = a.vs ?? 1;
  const aEnd = a.vs == null ? Number.MAX_SAFE_INTEGER : (a.ve ?? a.vs);
  const bStart = b.vs ?? 1;
  const bEnd = b.vs == null ? Number.MAX_SAFE_INTEGER : (b.ve ?? b.vs);
  return aStart <= bEnd && bStart <= aEnd;
}

function withContextNote(v: ResolvedTopicVerse, slug: string): ResolvedTopicVerse {
  const note = keyVerseContextNote(slug, v.ref);
  return note ? { ...v, contextNote: note } : v;
}

function curatedLayer(spec: { intro: string; refs: NavesRef[] }, resolve: (x: NavesRef) => ResolvedTopicVerse | null): TopLayer | undefined {
  const refs = spec.refs.map(resolve).filter((v): v is ResolvedTopicVerse => v !== null);
  return refs.length ? { kind: "curated", title: "Start here", intro: spec.intro, refs } : undefined;
}

/**
 * Builds the single top layer. Locked sensitive/crisis topics use pastoral curation only (never votes).
 * Other topics use the top 5-8 high-vote OpenBible.info verses, skipping ones already in Nave's index below
 * (then backfilling from skipped ones only if fewer than 5 remain).
 */
function buildTopLayer(args: {
  slug: string;
  primarySlug: string;
  startHere?: { intro: string; refs: ResolvedTopicVerse[] };
  navesRefs: NavesRef[];
  resolve: (x: NavesRef) => ResolvedTopicVerse | null;
}): TopLayer | undefined {
  const locked = isLockedTopic(args.slug) || isLockedTopic(args.primarySlug);
  if (args.startHere && args.startHere.refs.length > 0) {
    return { kind: "curated", title: "Start here", intro: args.startHere.intro, refs: args.startHere.refs };
  }
  if (locked) {
    const spec = CURATED_LOCKED_START_HERE[args.slug] ?? CURATED_LOCKED_START_HERE[args.primarySlug];
    return spec ? curatedLayer(spec, args.resolve) : undefined;
  }
  const slugForReview = args.slug;
  const keep = (c: NavesRef) => !isExcludedKeyVerse(slugForReview, c) && !isExcludedKeyVerse(args.primarySlug, c);
  const candidates = rankedOpenBibleRefs(args.slug).filter(keep);
  const fallback = candidates.length ? candidates : rankedOpenBibleRefs(args.primarySlug).filter(keep);
  // Walk candidates in vote-rank order. Prefer verses not already listed in Nave's index below;
  // if fewer than 5 remain, backfill with the highest-ranked duplicates, keeping rank order.
  const ranked: Array<{ v: ResolvedTopicVerse; dup: boolean }> = [];
  const seen: NavesRef[] = [];
  for (const c of fallback) {
    if (seen.some((s) => overlaps(s, c))) continue;
    seen.push(c);
    const v = args.resolve(c);
    if (!v) continue;
    ranked.push({ v, dup: args.navesRefs.some((nr) => overlaps(nr, c)) });
  }
  const freshCount = ranked.filter((x) => !x.dup).length;
  let chosen = ranked.filter((x) => !x.dup);
  if (freshCount < KEY_VERSES_MIN) {
    const need = KEY_VERSES_MIN - freshCount;
    const backfill = new Set(ranked.filter((x) => x.dup).slice(0, need));
    chosen = ranked.filter((x) => !x.dup || backfill.has(x));
  }
  const refs = chosen.slice(0, KEY_VERSES_MAX).map((x) => withContextNote(x.v, slugForReview));
  if (refs.length === 0) return undefined;
  return {
    kind: "openbible",
    title: "Key verses",
    intro: "Verses readers often turn to for this subject, chosen by relevance ranking.",
    refs: refs.slice(0, KEY_VERSES_MAX),
  };
}

/** Related Nave's headwords for an OpenBible-only topic (modern word -> classic index). */
function relatedNavesFor(slug: string, title: string): TopicCrossRef[] {
  const bySlugMap = getBySlugMap();
  const words = (slug + " " + title.toLowerCase()).split(/[^a-z]+/).filter((w) => w.length >= 4);
  const aliasTargets = MODERN_ALIASES[slug] ?? [];
  const out: TopicCrossRef[] = [];
  const add = (s: string) => {
    const t = bySlugMap.get(s);
    if (t && !out.some((o) => o.slug === s)) {
      out.push({ slug: t.slug, title: t.title, href: "/topics/" + t.slug, refCount: effectiveTopicFor(t, bySlugMap).refCount });
    }
  };
  for (const s of aliasTargets) add(s);
  for (const t of loadDataset().topics) {
    if (out.length >= 6) break;
    if (words.some((w) => t.slug === w || t.slug.startsWith(w + "-") || t.slug.startsWith(w.slice(0, Math.max(4, w.length - 2))))) add(t.slug);
  }
  return out.slice(0, 6);
}

/** Topic page for a modern OpenBible.info subject that has no Nave's headword (e.g. loneliness, depression, burnout). */
function getOpenBibleOnlyDetail(slug: string): ResolvedTopicDetail | null {
  const s = slug.toLowerCase().trim();
  const ob = getOpenBibleTopic(s);
  if (!ob) return null;
  const books = bookMap();
  const verseMap = loadBsbVerseMap();
  const resolve = (x: NavesRef): ResolvedTopicVerse | null => {
    const book = books.get(x.b);
    if (!book) return null;
    return {
      ref: stripVotes(x),
      label: formatNavesRef(x, book),
      bookSlug: book.slug,
      bookName: book.name,
      isOpenBook: book.built,
      href: jumpHref(book, x.c, x.vs),
      text: bsbFullFor(x, verseMap),
      subtopicLabel: "Key verses",
    };
  };
  const title = s.replace(/-/g, " ").replace(/(^|\s)([a-z])/g, (_, p, ch) => p + ch.toUpperCase());
  const related = relatedNavesFor(s, ob.title);
  const locked = isLockedTopic(s) || isLockedTopic(ob.slug);
  let topLayer: TopLayer | undefined;
  if (locked) {
    const spec = CURATED_LOCKED_START_HERE[s] ?? CURATED_LOCKED_START_HERE[ob.slug];
    topLayer = spec ? curatedLayer(spec, resolve) : undefined;
  } else {
    const refs: ResolvedTopicVerse[] = [];
    const seen: NavesRef[] = [];
    for (const c of rankedOpenBibleRefs(s).filter((c) => !isExcludedKeyVerse(s, c) && !isExcludedKeyVerse(ob.slug, c))) {
      if (seen.some((x) => overlaps(x, c))) continue;
      seen.push(c);
      const v = resolve(c);
      if (v) refs.push(withContextNote(v, s));
      if (refs.length >= KEY_VERSES_MAX) break;
    }
    if (refs.length) topLayer = { kind: "openbible", title: "Key verses", intro: "Verses readers often turn to for this subject, chosen by relevance ranking.", refs };
  }
  const crisis = isCrisisTopicSlug(s) || isCrisisTopicSlug(ob.slug) || /self-harm|self-injury|self-mutilation|killing-yourself/.test(s);
  return {
    slug: s,
    title,
    section: title[0]!.toUpperCase(),
    refCount: topLayer?.refs.length ?? 0,
    openBookRefCount: topLayer?.refs.filter((v) => v.isOpenBook).length ?? 0,
    comingSoonRefCount: topLayer?.refs.filter((v) => !v.isOpenBook).length ?? 0,
    subtopics: [],
    seeAlso: related,
    ...(topLayer ? { topLayer } : {}),
    locked,
    openBibleOnly: true,
    ...(crisis ? { crisis: true } : {}),
    attribution: loadDataset().meta.source,
  };
}

export { searchOpenBibleTopics };
