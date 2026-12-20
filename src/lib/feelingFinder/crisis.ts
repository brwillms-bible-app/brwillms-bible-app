/**
 * Crisis detector for "What's on your mind today?" (Feature 2).
 *
 * Runs FIRST on every free-text input, before any feeling matching. It is deliberately
 * sensitive: a false alarm shows a gentle support note, while a miss could leave someone
 * in danger without a lifeline. It never diagnoses and never judges.
 */

export type CrisisKind = "suicide" | "self-harm" | "hopeless" | "emergency";

export interface CrisisResult {
  crisis: boolean;
  kinds: CrisisKind[];
}

/** Lowercase, strip accents, unify apostrophes, turn punctuation into spaces, collapse repeats. */
export function normalizeInput(raw: string): string {
  let s = (raw ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019\u02bc\u0060\u00b4']/g, "");
  // Leetspeak digits inside words: su1c1de -> suicide, k1ll -> kill.
  s = s.replace(/[a-z0-9]+/g, (word) =>
    /\d/.test(word) && /[a-z]/.test(word)
      ? word.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t")
      : word,
  );
  s = s.replace(/[^a-z0-9]+/g, " ").trim();
  // Collapse 3+ repeated letters: "suiciiide" -> "suicide", "killlll" -> "kill".
  s = s.replace(/([a-z])\1{2,}/g, "$1");
  return s;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Words that look like "suicide" but are not ("suicide squeeze" is rare; keep the list small and safe). */
const SUICIDE_FALSE_FRIENDS = new Set(["homicide", "genocide", "pesticide", "insecticide", "fungicide", "herbicide", "coincide",
  "subside", "subsided", "subsides", "subsiding", "seaside", "subsidy",]);

function looksLikeSuicideWord(word: string): boolean {
  if (SUICIDE_FALSE_FRIENDS.has(word)) return false;
  if (/^suicid/.test(word)) return true; // suicide, suicidal, suicidality
  if (/^(sui|su|sou|sue)(c|s|x)id/.test(word) && word.length >= 6) return true; // suicde, suiside, sucide, souicide
  if (/^suicide|^suicidal/.test(word)) return true;
  if (word.length >= 6 && word.length <= 10 && /^su/.test(word)) {
    if (levenshtein(word, "suicide") <= 2 || levenshtein(word, "suicidal") <= 2) return true;
  }
  return false;
}

const PHRASES: Array<{ kind: CrisisKind; re: RegExp }> = [
  // Suicide
  { kind: "suicide", re: /\bkill(ing)? (myself|my self|meself)\b/ },
  { kind: "suicide", re: /\b(kms)\b/ },
  { kind: "suicide", re: /\b(end|ending|ended) (it|it all|my life|my own life|everything|things)( all)?\b/ },
  { kind: "suicide", re: /\b(want|wanna|wan|wish|wanting|going|gonna|ready|plan|planning|planned) (to )?(die|be dead|not be alive|not exist|disappear forever)\b/ },
  { kind: "suicide", re: /\bwanna die\b|\bwant 2 die\b/ },
  { kind: "suicide", re: /\b(wish|wished) (i|i was|i were) (was |were )?(dead|never born)\b/ },
  { kind: "suicide", re: /\b(better off|better) dead\b/ },
  { kind: "suicide", re: /\b(everyone|everybody|they|my family) would be better (off )?without me\b/ },
  { kind: "suicide", re: /\b(dont|do not|didnt) want to (live|be alive|be here|exist|wake up)( anymore| any more)?\b/ },
  { kind: "suicide", re: /\b(no|any) (reason|point) (left )?(to|in) (live|living|go on|going on)\b/ },
  { kind: "suicide", re: /\b(take|taking|end|ending) my (own )?life\b/ },
  { kind: "suicide", re: /\bnot want to (live|be alive|be here)\b/ },
  { kind: "suicide", re: /\b(unalive|unaliving)( myself)?\b/ },
  { kind: "suicide", re: /\b(rather|want to) not (be here|exist|wake up)\b/ },
  // Self-harm
  { kind: "self-harm", re: /\bself ?(harm|harming|harmed|injury|injure|injuring|mutilation|mutilate)\b/ },
  { kind: "self-harm", re: /\b(hurt|hurting|harm|harming|cut|cutting|injure|injuring) (myself|my self|meself)\b/ },
  { kind: "self-harm", re: /\bselfharm\b/ },
  // Hopeless
  { kind: "hopeless", re: /\bhopeless(ness|ly)?\b/ },
  { kind: "hopeless", re: /\bhopless(ness)?\b|\bhopeles\b|\bhopelesss\b/ },
  { kind: "hopeless", re: /\bno hope( left)?\b|\bwithout (any )?hope\b|\blost all hope\b|\bgave up hope\b/ },
  { kind: "hopeless", re: /\b(cant|cannot|can not) go on\b|\bnothing to live for\b/ },
  // Emergency
  { kind: "emergency", re: /\bemergency\b|\bemergancy\b|\bemergencies\b/ },
  { kind: "emergency", re: /\b911\b|\b988\b/ },
  { kind: "emergency", re: /\b(in|im in|i am in) (danger|immediate danger)\b/ },
  { kind: "emergency", re: /\b(going to|gonna|will|about to) (hurt|kill) (me|someone|somebody|him|her|them)\b/ },
  { kind: "emergency", re: /\b(he|she|they|someone|somebody) (is |are )?(hurting|hitting|beating|abusing|threatening) me\b/ },
  { kind: "emergency", re: /\b(being|been) (abused|attacked|assaulted)\b|\bnot safe (at home|here)\b|\bunsafe at home\b/ },
  { kind: "emergency", re: /\boverdos(e|ed|ing)\b|\btook (all )?(the|my) pills\b/ },
  { kind: "emergency", re: /\bkill (him|her|them|someone|somebody|you)\b/ },
];

/**
 * Typo tolerance (Trio review, Dec 19, 2026): "want to end my lfe", "end my lyfe", "kill myslef".
 * Optimal string alignment distance: like Levenshtein, but a swap of two neighbouring letters
 * ("lfie" for "life") also counts as one edit.
 */
function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) d[i]![0] = i;
  for (let j = 0; j <= b.length; j += 1) d[0]![j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}

/** Ordinary words that sit one edit away from a crisis word and must never be "corrected". */
const TYPO_NEVER_CORRECT = new Set([
  "wife", "wives", "lift", "lifts", "lifted", "like", "liked", "likes", "live", "lived", "lives", "line", "lines",
  "lite", "lied", "lies", "left", "lobe", "lone", "love", "lose", "lost", "fine", "fire", "five", "give", "lime",
  "self", "shelf", "belief", "relief", "diet", "died", "dies", "dye", "dyeing", "lying", "doing",
  "hut", "shot", "shut", "hart", "hirt", "kurt", "hill", "kilo", "kilt", "will", "bill", "fill", "till",
  "hangs", "hung", "hand", "bang", "gang", "jump", "jumps", "pump",
]);

/**
 * True when `word` is `target` or a one-edit typo of it. Only words of 4+ letters are fuzzily matched
 * (3-letter words like "die" are too close to ordinary words), and the first letter must agree.
 */
function nearWord(word: string, target: string): boolean {
  if (word === target) return true;
  // Short targets ("life", "kill") may lose a letter ("lfe", "kll"); 3-letter targets like "die" stay exact.
  if (target.length < 4 || word.length < 3) return false;
  if (word.length < 4 && !(target.length === 4 && word.length === 3)) return false;
  if (TYPO_NEVER_CORRECT.has(word)) return false;
  if (word[0] !== target[0]) return false;
  if (Math.abs(word.length - target.length) > 1) return false;
  return editDistance(word, target) <= 1;
}

const nearAny = (word: string, targets: readonly string[]) => targets.some((t) => nearWord(word, t));

const END_VERBS = ["end", "ends", "ending", "ended"];
const TAKE_VERBS = ["take", "taking", "took"];
const SELF_HARM_VERBS = ["kill", "killing", "hurt", "hurting", "harm", "harming", "cut", "cutting", "injure", "injuring"];
const LIFE_WORDS = ["life", "lives"];
const MYSELF_WORDS = ["myself", "meself"];

/**
 * Context-aware typo pass. A misspelled crisis word only counts inside a crisis phrase
 * ("end my ___", "take my own ___" for life; "kill/hurt/cut ___" for myself), so ordinary
 * sentences such as "my wife is sick" or "lift my spirit" are never flagged.
 */
function detectTypoCrisis(text: string, kinds: Set<CrisisKind>): void {
  const w = text.split(" ").filter(Boolean);
  for (const word of w) {
    if (TYPO_NEVER_CORRECT.has(word)) continue;
    if (word.length >= 6 && word[0] === "s" && (nearWord(word, "suicide") || nearWord(word, "suicidal"))) kinds.add("suicide");
    if (word.length >= 6 && nearWord(word, "overdose")) kinds.add("emergency");
  }
  for (let i = 0; i < w.length; i += 1) {
    const word = w[i]!;
    const prev = w[i - 1] ?? "";
    const prev2 = w[i - 2] ?? "";
    const next = w[i + 1] ?? "";
    // "end my lfe", "ending my own lyfe", "take my lfie"
    if (nearAny(word, LIFE_WORDS)) {
      if (prev === "my" && (END_VERBS.includes(prev2) || TAKE_VERBS.includes(prev2))) kinds.add("suicide");
      if (prev === "own" && prev2 === "my" && (END_VERBS.includes(w[i - 3] ?? "") || TAKE_VERBS.includes(w[i - 3] ?? ""))) {
        kinds.add("suicide");
      }
    }
    // "kill myslef", "kll myself", "hurt myslf"
    if (nearAny(word, MYSELF_WORDS) || (word === "my" && next === "self")) {
      if (nearAny(prev, ["kill", "killing"])) kinds.add("suicide");
      else if (nearAny(prev, SELF_HARM_VERBS.filter((v) => v !== "kill" && v !== "killing"))) kinds.add("self-harm");
    }
    // "want to dye"? no: only clear misspellings of dying next to "want to".
    if ((nearWord(word, "dying")) && word !== "dying" && prev === "to" && ["want", "wanna", "wish", "going", "gonna"].includes(prev2)) {
      kinds.add("suicide");
    }
  }
}

export function detectCrisis(raw: string): CrisisResult {
  const text = normalizeInput(raw);
  const kinds = new Set<CrisisKind>();
  if (!text) return { crisis: false, kinds: [] };
  for (const word of text.split(" ")) {
    if (looksLikeSuicideWord(word)) kinds.add("suicide");
    if (/^selfharm/.test(word)) kinds.add("self-harm");
    if (/^hopeless/.test(word)) kinds.add("hopeless");
  }
  for (const { kind, re } of PHRASES) {
    if (re.test(text)) kinds.add(kind);
  }
  detectTypoCrisis(text, kinds);
  return { crisis: kinds.size > 0, kinds: [...kinds] };
}
