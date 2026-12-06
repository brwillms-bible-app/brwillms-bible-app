/**
 * Book trivia: an optional, skippable multiple-choice quiz. Per book: the before-reading quiz can be taken once
 * (then it locks), and the after-reading quiz can be retaken without limit, reshuffled each time (best score kept).
 * All logic is keyed by book slug, so every book with a set inherits it.
 * It never gates reading or the card album. Attempts live on this device only (localStorage, no accounts).
 *
 * To add a book: drop a set in src/data/trivia/<slug>.json (same shape as ruth.json) and register it below.
 * tests/trivia.test.ts checks every proof quote is an exact substring of that book's BSB text.
 */
import ruthTrivia from "@/data/trivia/ruth.json";
import johnTrivia from "@/data/trivia/john.json";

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
}

export interface TriviaSet {
  slug: string;
  book: string;
  translation: "BSB";
  bsbSource: string;
  questions: TriviaQuestion[];
}

const SETS: Record<string, TriviaSet> = {
  ruth: ruthTrivia as TriviaSet,
  john: johnTrivia as TriviaSet,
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
    if (entry.before || entry.after || entry.challenge) out[slug] = entry;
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
