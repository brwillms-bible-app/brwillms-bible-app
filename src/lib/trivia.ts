import chronicles1Trivia from "@/data/trivia/1-chronicles.json";
import kings1Trivia from "@/data/trivia/1-kings.json";
import samuel1Trivia from "@/data/trivia/1-samuel.json";
import chronicles2Trivia from "@/data/trivia/2-chronicles.json";
import kings2Trivia from "@/data/trivia/2-kings.json";
import samuel2Trivia from "@/data/trivia/2-samuel.json";
import actsTrivia from "@/data/trivia/acts.json";
import amosTrivia from "@/data/trivia/amos.json";
import danielTrivia from "@/data/trivia/daniel.json";
import deuteronomyTrivia from "@/data/trivia/deuteronomy.json";
import ecclesiastesTrivia from "@/data/trivia/ecclesiastes.json";
import estherTrivia from "@/data/trivia/esther.json";
import exodusTrivia from "@/data/trivia/exodus.json";
import ezekielTrivia from "@/data/trivia/ezekiel.json";
import ezraTrivia from "@/data/trivia/ezra.json";
import genesisTrivia from "@/data/trivia/genesis.json";
import habakkukTrivia from "@/data/trivia/habakkuk.json";
import hoseaTrivia from "@/data/trivia/hosea.json";
import isaiahTrivia from "@/data/trivia/isaiah.json";
import jeremiahTrivia from "@/data/trivia/jeremiah.json";
import jobTrivia from "@/data/trivia/job.json";
import joelTrivia from "@/data/trivia/joel.json";
import johnTrivia from "@/data/trivia/john.json";
import jonahTrivia from "@/data/trivia/jonah.json";
import joshuaTrivia from "@/data/trivia/joshua.json";
import judgesTrivia from "@/data/trivia/judges.json";
import lamentationsTrivia from "@/data/trivia/lamentations.json";
import leviticusTrivia from "@/data/trivia/leviticus.json";
import lukeTrivia from "@/data/trivia/luke.json";
import markTrivia from "@/data/trivia/mark.json";
import matthewTrivia from "@/data/trivia/matthew.json";
import micahTrivia from "@/data/trivia/micah.json";
import nahumTrivia from "@/data/trivia/nahum.json";
import nehemiahTrivia from "@/data/trivia/nehemiah.json";
import numbersTrivia from "@/data/trivia/numbers.json";
import obadiahTrivia from "@/data/trivia/obadiah.json";
import proverbsTrivia from "@/data/trivia/proverbs.json";
import psalmsTrivia from "@/data/trivia/psalms.json";
import ruthTrivia from "@/data/trivia/ruth.json";
import songOfSolomonTrivia from "@/data/trivia/song-of-solomon.json";

import zephaniahTrivia from "@/data/trivia/zephaniah.json";
import haggaiTrivia from "@/data/trivia/haggai.json";
import zechariahTrivia from "@/data/trivia/zechariah.json";
import malachiTrivia from "@/data/trivia/malachi.json";
import romansTrivia from "@/data/trivia/romans.json";
import corinthians1Trivia from "@/data/trivia/1-corinthians.json";
import corinthians2Trivia from "@/data/trivia/2-corinthians.json";
import galatiansTrivia from "@/data/trivia/galatians.json";
import ephesiansTrivia from "@/data/trivia/ephesians.json";
import philippiansTrivia from "@/data/trivia/philippians.json";
import colossiansTrivia from "@/data/trivia/colossians.json";
import thessalonians1Trivia from "@/data/trivia/1-thessalonians.json";
import thessalonians2Trivia from "@/data/trivia/2-thessalonians.json";
import timothy1Trivia from "@/data/trivia/1-timothy.json";
import timothy2Trivia from "@/data/trivia/2-timothy.json";
import titusTrivia from "@/data/trivia/titus.json";
import philemonTrivia from "@/data/trivia/philemon.json";
import hebrewsTrivia from "@/data/trivia/hebrews.json";
import jamesTrivia from "@/data/trivia/james.json";
import peter1Trivia from "@/data/trivia/1-peter.json";
import peter2Trivia from "@/data/trivia/2-peter.json";
import john1Trivia from "@/data/trivia/1-john.json";
import john2Trivia from "@/data/trivia/2-john.json";
import john3Trivia from "@/data/trivia/3-john.json";
import judeTrivia from "@/data/trivia/jude.json";
import revelationTrivia from "@/data/trivia/revelation.json";
export interface TriviaProof {
  chapter: number;
  verseStart: number;
  verseEnd: number;
  /** Exact BSB wording (a substring of the cited verses). */
  quote: string;
}

export interface TriviaQuestion {
  id: string;
  chapter: number;
  question: string;
  /** Exactly three options. */
  options: string[];
  /** Index into `options` of the correct answer. */
  answer: number;
  /** Display reference, e.g. "Ruth 1:16". */
  reference: string;
  proof: TriviaProof;
  /** One line on why the answer is right (team-written, not Scripture). */
  why: string;
  /** Canonical Nave’s Topical Bible topic slugs for subject-based study and quiz building. */
  topics?: string[];
}

export interface TriviaSet {
  slug: string;
  book: string;
  translation: "BSB";
  bsbSource: string;
  questions: TriviaQuestion[];
  /** Long books only: optional, unscored after-reading section practice (see the bottom of this file). */
  checkpoints?: TriviaCheckpoint[];
}

const SETS: Record<string, TriviaSet> = {
  "1-chronicles": chronicles1Trivia as TriviaSet,
  "1-kings": kings1Trivia as TriviaSet,
  "1-samuel": samuel1Trivia as TriviaSet,
  "2-chronicles": chronicles2Trivia as TriviaSet,
  "2-kings": kings2Trivia as TriviaSet,
  "2-samuel": samuel2Trivia as TriviaSet,
  acts: actsTrivia as TriviaSet,
  amos: amosTrivia as TriviaSet,
  daniel: danielTrivia as TriviaSet,
  deuteronomy: deuteronomyTrivia as TriviaSet,
  ecclesiastes: ecclesiastesTrivia as TriviaSet,
  esther: estherTrivia as TriviaSet,
  exodus: exodusTrivia as TriviaSet,
  ezekiel: ezekielTrivia as TriviaSet,
  ezra: ezraTrivia as TriviaSet,
  genesis: genesisTrivia as TriviaSet,
  habakkuk: habakkukTrivia as TriviaSet,
  hosea: hoseaTrivia as TriviaSet,
  isaiah: isaiahTrivia as TriviaSet,
  jeremiah: jeremiahTrivia as TriviaSet,
  job: jobTrivia as TriviaSet,
  joel: joelTrivia as TriviaSet,
  john: johnTrivia as TriviaSet,
  jonah: jonahTrivia as TriviaSet,
  joshua: joshuaTrivia as TriviaSet,
  judges: judgesTrivia as TriviaSet,
  lamentations: lamentationsTrivia as TriviaSet,
  leviticus: leviticusTrivia as TriviaSet,
  luke: lukeTrivia as TriviaSet,
  mark: markTrivia as TriviaSet,
  matthew: matthewTrivia as TriviaSet,
  micah: micahTrivia as TriviaSet,
  nahum: nahumTrivia as TriviaSet,
  nehemiah: nehemiahTrivia as TriviaSet,
  numbers: numbersTrivia as TriviaSet,
  obadiah: obadiahTrivia as TriviaSet,
  proverbs: proverbsTrivia as TriviaSet,
  psalms: psalmsTrivia as TriviaSet,
  ruth: ruthTrivia as TriviaSet,
  "song-of-solomon": songOfSolomonTrivia as TriviaSet,
  "zephaniah": zephaniahTrivia as TriviaSet,
  "haggai": haggaiTrivia as TriviaSet,
  "zechariah": zechariahTrivia as TriviaSet,
  "malachi": malachiTrivia as TriviaSet,
  "romans": romansTrivia as TriviaSet,
  "1-corinthians": corinthians1Trivia as TriviaSet,
  "2-corinthians": corinthians2Trivia as TriviaSet,
  "galatians": galatiansTrivia as TriviaSet,
  "ephesians": ephesiansTrivia as TriviaSet,
  "philippians": philippiansTrivia as TriviaSet,
  "colossians": colossiansTrivia as TriviaSet,
  "1-thessalonians": thessalonians1Trivia as TriviaSet,
  "2-thessalonians": thessalonians2Trivia as TriviaSet,
  "1-timothy": timothy1Trivia as TriviaSet,
  "2-timothy": timothy2Trivia as TriviaSet,
  "titus": titusTrivia as TriviaSet,
  "philemon": philemonTrivia as TriviaSet,
  "hebrews": hebrewsTrivia as TriviaSet,
  "james": jamesTrivia as TriviaSet,
  "1-peter": peter1Trivia as TriviaSet,
  "2-peter": peter2Trivia as TriviaSet,
  "1-john": john1Trivia as TriviaSet,
  "2-john": john2Trivia as TriviaSet,
  "3-john": john3Trivia as TriviaSet,
  "jude": judeTrivia as TriviaSet,
  "revelation": revelationTrivia as TriviaSet,
};

export const TRIVIA_OPTION_COUNT = 3;
export const TRIVIA_MAX_QUESTIONS = 15;

export function triviaSlugs(): string[] {
  return Object.keys(SETS);
}

export function hasTrivia(slug: string | null | undefined): boolean {
  return Boolean(slug && Object.prototype.hasOwnProperty.call(SETS, slug));
}

export function getTriviaSet(slug: string | null | undefined): TriviaSet | undefined {
  return slug && hasTrivia(slug) ? SETS[slug] : undefined;
}

export function triviaHref(slug: string): string {
  return `/trivia/${slug}`;
}

/* ------------------------------------------------------------------ attempts & storage */

export type TriviaAttemptKind = "before" | "after" | "challenge";

export interface TriviaScore {
  score: number;
  total: number;
  at: number;
}

/**
 * Per-book record, the same for every book with a trivia set.
 * - before: the one before-reading attempt. Once saved it is locked and never overwritten.
 * - after: unlimited after-reading attempts; we keep the best, the latest and the count.
 * - challenge: the last attempt taken from a friend's link (never touches before/after).
 */
export interface TriviaAfterRecord {
  best: TriviaScore;
  last: TriviaScore;
  attempts: number;
}

export interface TriviaBookRecord {
  before?: TriviaScore;
  after?: TriviaAfterRecord;
  challenge?: TriviaScore & { friendScore: number };
  /** Optional section practice, by checkpoint id. Never part of before/after or the challenge score. */
  sections?: Record<string, TriviaSectionRecord>;
}

export type TriviaRecords = Record<string, TriviaBookRecord>;

export const TRIVIA_STORAGE_KEY = "pba.trivia.v1";
export const TRIVIA_EVENT = "pba:trivia";

function parseScore(raw: unknown): TriviaScore | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { score, total, at } = raw as Record<string, unknown>;
  if (!Number.isInteger(score) || !Number.isInteger(total)) return undefined;
  if ((total as number) <= 0 || (score as number) < 0 || (score as number) > (total as number)) return undefined;
  return { score: score as number, total: total as number, at: typeof at === "number" && Number.isFinite(at) ? at : 0 };
}

function parseAfter(raw: unknown): TriviaAfterRecord | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const best = parseScore(r.best);
  const last = parseScore(r.last) ?? best;
  if (!best || !last) return undefined;
  const attempts = Number.isInteger(r.attempts) && (r.attempts as number) > 0 ? (r.attempts as number) : 1;
  return { best, last, attempts };
}

function parseSections(raw: unknown): Record<string, TriviaSectionRecord> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: Record<string, TriviaSectionRecord> = {};
  for (const [id, rec] of Object.entries(raw as Record<string, unknown>)) {
    if (!rec || typeof rec !== "object") continue;
    const r = rec as Record<string, unknown>;
    const best = parseScore(r.best);
    const last = parseScore(r.last) ?? best;
    const attempts = best && Number.isInteger(r.attempts) && (r.attempts as number) > 0 ? (r.attempts as number) : best ? 1 : 0;
    const entry: TriviaSectionRecord = { attempts };
    if (best && last) {
      entry.best = best;
      entry.last = last;
    }
    if (r.dismissed === true) entry.dismissed = true;
    if (entry.best || entry.dismissed) out[id] = entry;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function parseTriviaRecords(raw: unknown): TriviaRecords {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: TriviaRecords = {};
  for (const [slug, rec] of Object.entries(raw as Record<string, unknown>)) {
    if (!rec || typeof rec !== "object") continue;
    const r = rec as Record<string, unknown>;
    const entry: TriviaBookRecord = {};
    const before = parseScore(r.before);
    const after = parseAfter(r.after);
    const challenge = parseScore(r.challenge);
    const friend = (r.challenge as { friendScore?: unknown } | undefined)?.friendScore;
    if (before) entry.before = before;
    if (after) entry.after = after;
    if (challenge && Number.isInteger(friend)) entry.challenge = { ...challenge, friendScore: friend as number };
    const sections = parseSections(r.sections);
    if (sections) entry.sections = sections;
    if (entry.before || entry.after || entry.challenge || entry.sections) out[slug] = entry;
  }
  return out;
}

function storage(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function readTriviaRecords(): TriviaRecords {
  const store = storage();
  if (!store) return {};
  try {
    const raw = store.getItem(TRIVIA_STORAGE_KEY);
    return raw ? parseTriviaRecords(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function readTriviaRecord(slug: string): TriviaBookRecord {
  return readTriviaRecords()[slug] ?? {};
}

/**
 * The before-reading quiz can be taken once. It locks after its first attempt, and also once the reader has taken
 * the after-reading quiz (a "before" score after reading would mean nothing).
 */
export function isBeforeLocked(record: TriviaBookRecord | undefined): boolean {
  return Boolean(record?.before || record?.after);
}

/** Pure update used by saveTriviaAttempt. A locked before attempt is never overwritten. */
export function recordAttempt(
  record: TriviaBookRecord | undefined,
  kind: TriviaAttemptKind,
  score: number,
  total: number,
  at: number,
  friendScore?: number,
): TriviaBookRecord {
  const rec: TriviaBookRecord = { ...(record ?? {}) };
  const entry = { score, total, at };
  if (kind === "challenge") {
    rec.challenge = { ...entry, friendScore: friendScore ?? 0 };
  } else if (kind === "before") {
    if (!isBeforeLocked(rec)) rec.before = entry;
  } else {
    const prev = rec.after;
    const best = !prev || score > prev.best.score || prev.best.total !== total ? entry : prev.best;
    rec.after = { best, last: entry, attempts: (prev?.attempts ?? 0) + 1 };
  }
  return rec;
}

/** Save one finished attempt to localStorage (keyed by book slug). */
export function saveTriviaAttempt(
  slug: string,
  kind: TriviaAttemptKind,
  score: number,
  total: number,
  at: number = Date.now(),
  friendScore?: number,
): TriviaBookRecord {
  const all = readTriviaRecords();
  const rec = recordAttempt(all[slug], kind, score, total, at, friendScore);
  all[slug] = rec;
  const store = storage();
  if (store) {
    try {
      store.setItem(TRIVIA_STORAGE_KEY, JSON.stringify(all));
      window.dispatchEvent?.(new Event(TRIVIA_EVENT));
    } catch {
      /* storage full or blocked: the quiz still works, it just isn't remembered */
    }
  }
  return rec;
}

/** Which attempt the reader is on: the one-time before-reading quiz, then unlimited after-reading retakes. */
export function nextAttemptKind(record: TriviaBookRecord | undefined): "before" | "after" {
  return isBeforeLocked(record) ? "after" : "before";
}

export interface TriviaEntryLabel {
  kind: "before" | "after";
  label: string;
  detail: string;
  /** Shown instead of a before-quiz start button once it has been taken. */
  locked?: string;
}

export function beforeLockedText(record: TriviaBookRecord | undefined): string | undefined {
  if (!isBeforeLocked(record)) return undefined;
  return record?.before
    ? `Before reading: ${record.before.score} of ${record.before.total}. Taken once, now locked.`
    : "Before-reading quiz: not taken (you went straight to the after-reading quiz).";
}

export function triviaEntryLabel(book: string, total: number, record: TriviaBookRecord | undefined): TriviaEntryLabel {
  const kind = nextAttemptKind(record);
  if (kind === "before") {
    return {
      kind,
      label: `Try the ${book} quiz before you read`,
      detail: `${total} questions, one try only. Optional, and you can skip it.`,
    };
  }
  const after = record?.after;
  return {
    kind,
    label: after ? `Retake the ${book} quiz` : `Take the ${book} quiz now that you’ve read it`,
    detail: after
      ? `Best after reading: ${after.best.score} of ${after.best.total} (${after.attempts} ${after.attempts === 1 ? "try" : "tries"}). Retake as often as you like; it reshuffles each time.`
      : `${total} questions, shuffled. Retake as often as you like.`,
    locked: beforeLockedText(record),
  };
}

/* ------------------------------------------------------------------ quiz flow */

export type Rng = () => number;

export function shuffled<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function isIdentity(order: readonly number[]): boolean {
  return order.every((v, i) => v === i);
}

function rotate(order: number[]): number[] {
  return order.length > 1 ? [...order.slice(1), order[0]] : order;
}

export interface PlannedQuestion {
  /** Index into the set's questions. */
  q: number;
  /** Display order of option indexes. */
  options: number[];
}

/**
 * Build the order the reader will see. The before-reading attempt (and a friend's challenge) uses the authored
 * order. The after-reading retake uses the same questions with both the question order and option order shuffled
 * (never left identical to the authored order).
 */
export function buildPlan(set: TriviaSet, kind: TriviaAttemptKind, rng: Rng = Math.random): PlannedQuestion[] {
  const indexes = set.questions.map((_, i) => i);
  const canonical = indexes.map((q) => ({ q, options: set.questions[q].options.map((_, i) => i) }));
  if (kind !== "after") return canonical;
  let order = shuffled(indexes, rng);
  if (isIdentity(order)) order = rotate(order);
  const plan = order.map((q) => ({ q, options: shuffled(set.questions[q].options.map((_, i) => i), rng) }));
  if (plan.every((p) => isIdentity(p.options))) plan[0] = { ...plan[0], options: rotate(plan[0].options) };
  return plan;
}

export interface QuizState {
  plan: PlannedQuestion[];
  current: number;
  /** Option index (into the question's authored options) the reader picked, per plan step. */
  picks: (number | null)[];
}

export function startQuiz(plan: PlannedQuestion[]): QuizState {
  return { plan, current: 0, picks: plan.map(() => null) };
}

export function isRevealed(state: QuizState, step: number = state.current): boolean {
  return state.picks[step] !== null && state.picks[step] !== undefined;
}

/** One pick per question. A second pick on the same question is ignored: there is no retry. */
export function pickOption(state: QuizState, optionIndex: number): QuizState {
  if (isRevealed(state)) return state;
  const step = state.plan[state.current];
  if (!step || !step.options.includes(optionIndex)) return state;
  const picks = state.picks.slice();
  picks[state.current] = optionIndex;
  return { ...state, picks };
}

/** Move on only after the answer is revealed. */
export function nextQuestion(state: QuizState): QuizState {
  if (!isRevealed(state)) return state;
  return { ...state, current: Math.min(state.current + 1, state.plan.length) };
}

export function isFinished(state: QuizState): boolean {
  return state.current >= state.plan.length;
}

export function isPickCorrect(set: TriviaSet, state: QuizState, step: number): boolean {
  const pick = state.picks[step];
  const p = state.plan[step];
  return pick !== null && pick !== undefined && Boolean(p) && set.questions[p.q].answer === pick;
}

export function quizScore(set: TriviaSet, state: QuizState): number {
  return state.plan.reduce((n, _p, step) => n + (isPickCorrect(set, state, step) ? 1 : 0), 0);
}

/* ------------------------------------------------------------------ challenge links */

export const CHALLENGE_PARAM = "challenge";

/** Self-reported until sign-in exists: the link carries "score-total", nothing else. */
export function challengePath(slug: string, score: number, total: number): string {
  return `${triviaHref(slug)}?${CHALLENGE_PARAM}=${score}-${total}`;
}

export function challengeUrl(origin: string, slug: string, score: number, total: number): string {
  return `${origin.replace(/\/+$/, "")}${challengePath(slug, score, total)}`;
}

export interface ChallengeScore {
  score: number;
  total: number;
}

/** Parse the ?challenge= value. Returns null unless it is a sane score for this set's length. */
export function parseChallenge(raw: string | string[] | null | undefined, expectedTotal: number): ChallengeScore | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return null;
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(value.trim());
  if (!m) return null;
  const score = Number(m[1]);
  const total = Number(m[2]);
  if (total !== expectedTotal || score > total) return null;
  return { score, total };
}

export function challengeFromUrl(url: string, expectedTotal: number): ChallengeScore | null {
  try {
    return parseChallenge(new URL(url).searchParams.get(CHALLENGE_PARAM), expectedTotal);
  } catch {
    return null;
  }
}

export function shareText(book: string, score: number, total: number): string {
  return `I scored ${score} of ${total} on the ${book} quiz in Emmaus. Take the same quiz and see how you do.`;
}

/* ------------------------------------------------------------------ optional section practice (long books)
 * Genesis (and any later long book) may carry 5–8 question "checkpoints" per section. They reuse the after-reading quiz
 * component and rules (one pick, no retry, unlimited retakes, reshuffled), but have no locked before-quiz and never
 * count toward the book score or Challenge a Friend. The reader is offered one once, in context, and can refuse.
 */

export interface TriviaCheckpoint {
  id: string;
  title: string;
  chapterStart: number;
  chapterEnd: number;
  /** The scene that ends the section: finishing it is what brings up the end-of-section card. */
  lastSceneId: string;
  /** 5–8 questions, same shape as the book quiz. */
  questions: TriviaQuestion[];
}

export interface TriviaSectionRecord {
  best?: TriviaScore;
  last?: TriviaScore;
  attempts: number;
  /** "Not now" was chosen on the end-of-section card: never offer it again. */
  dismissed?: boolean;
}

export const CHECKPOINT_PARAM = "section";
export const CHECKPOINT_MIN_QUESTIONS = 5;
export const CHECKPOINT_MAX_QUESTIONS = 8;

/** The muted line under the quiz button on a book that has checkpoints (screen readers get the spelled-out version). */
export const SECTION_PRACTICE_NOTE = "Short optional practice is offered after each section. It isn’t scored.";
export const SECTION_PRACTICE_NOTE_SR = "Short optional practice is offered after each section. It is not scored.";

export function checkpointsOf(set: TriviaSet | undefined): TriviaCheckpoint[] {
  return set?.checkpoints ?? [];
}

export function getCheckpoint(set: TriviaSet | undefined, id: string | string[] | null | undefined): TriviaCheckpoint | undefined {
  const value = Array.isArray(id) ? id[0] : id;
  return typeof value === "string" ? checkpointsOf(set).find((c) => c.id === value) : undefined;
}

/** A checkpoint as a quiz set, so the after-reading quiz flow (plan, picks, score) runs on it unchanged. */
export function checkpointAsSet(set: TriviaSet, checkpoint: TriviaCheckpoint): TriviaSet {
  return { slug: set.slug, book: set.book, translation: set.translation, bsbSource: set.bsbSource, questions: checkpoint.questions };
}

export function checkpointHref(slug: string, id: string): string {
  return `${triviaHref(slug)}?${CHECKPOINT_PARAM}=${id}`;
}

/** The checkpoint (and its book slug) that a scene ends, if any. */
export function checkpointEndingAt(sceneId: string): { slug: string; set: TriviaSet; checkpoint: TriviaCheckpoint } | undefined {
  for (const [slug, set] of Object.entries(SETS)) {
    const checkpoint = checkpointsOf(set).find((c) => c.lastSceneId === sceneId);
    if (checkpoint) return { slug, set, checkpoint };
  }
  return undefined;
}

/** Checkpoints whose closing scene the reader has finished (never lists a section still ahead). */
export function finishedCheckpoints(set: TriviaSet | undefined, completedSceneIds: readonly string[]): TriviaCheckpoint[] {
  return checkpointsOf(set).filter((c) => completedSceneIds.includes(c.lastSceneId));
}

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

export function numberWordCapitalized(n: number): string {
  const word = numberWord(n);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function sectionCardCopy(checkpoint: TriviaCheckpoint): { title: string; body: string; label: string } {
  const count = numberWordCapitalized(checkpoint.questions.length);
  return {
    title: `${checkpoint.title} practice (optional)`,
    body: `${count} short questions on what you just read. This is not part of your book score or Challenge a Friend.`,
    label: `${checkpoint.title} practice, optional. ${count} questions. Not part of your book score. Practice, or Not now.`,
  };
}

/** Offer the card once: only after the section is finished, never after Not now, and not once the reader has practiced. */
export function isSectionCardVisible(record: TriviaBookRecord | undefined, id: string, sectionFinished: boolean): boolean {
  if (!sectionFinished) return false;
  const rec = record?.sections?.[id];
  return !rec?.dismissed && !rec?.attempts;
}

/** Pure update: one finished practice attempt. Keeps the best, the latest and the count (never touches before/after). */
export function recordSectionPractice(
  record: TriviaBookRecord | undefined,
  id: string,
  score: number,
  total: number,
  at: number,
): TriviaBookRecord {
  const prev = record?.sections?.[id];
  const entry: TriviaScore = { score, total, at };
  const best = !prev?.best || score > prev.best.score || prev.best.total !== total ? entry : prev.best;
  const next: TriviaSectionRecord = { ...prev, best, last: entry, attempts: (prev?.attempts ?? 0) + 1 };
  return { ...(record ?? {}), sections: { ...(record?.sections ?? {}), [id]: next } };
}

/** Pure update: "Not now". Remembered so the card never comes back; the practice stays on the quiz screen. */
export function dismissSectionPractice(record: TriviaBookRecord | undefined, id: string): TriviaBookRecord {
  const prev = record?.sections?.[id];
  return { ...(record ?? {}), sections: { ...(record?.sections ?? {}), [id]: { attempts: 0, ...prev, dismissed: true } } };
}

function saveBookRecord(slug: string, update: (record: TriviaBookRecord | undefined) => TriviaBookRecord): TriviaBookRecord {
  const all = readTriviaRecords();
  const rec = update(all[slug]);
  all[slug] = rec;
  const store = storage();
  if (store) {
    try {
      store.setItem(TRIVIA_STORAGE_KEY, JSON.stringify(all));
      window.dispatchEvent?.(new Event(TRIVIA_EVENT));
    } catch {
      /* storage full or blocked: practice still works, it just isn't remembered */
    }
  }
  return rec;
}

export function saveSectionPractice(slug: string, id: string, score: number, total: number, at: number = Date.now()): TriviaBookRecord {
  return saveBookRecord(slug, (rec) => recordSectionPractice(rec, id, score, total, at));
}

export function dismissSectionCard(slug: string, id: string): TriviaBookRecord {
  return saveBookRecord(slug, (rec) => dismissSectionPractice(rec, id));
}
