import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import scenesData from "@/data/scenes.json";
import bsbGenesis13 from "@/data/bsb-genesis-1-3.json";
import bsbGenesis410 from "@/data/bsb-genesis-4-10.json";
import bsbGenesis1125 from "@/data/bsb-genesis-11-25.json";
import bsbGenesis2636 from "@/data/bsb-genesis-26-36.json";
import bsbGenesis3739 from "@/data/bsb-genesis-37-39.json";
import bsbGenesis4050 from "@/data/bsb-genesis-40-50.json";
import {
  CHECKPOINT_MAX_QUESTIONS,
  CHECKPOINT_MIN_QUESTIONS,
  SECTION_PRACTICE_NOTE,
  SECTION_PRACTICE_NOTE_SR,
  TRIVIA_MAX_QUESTIONS,
  TRIVIA_OPTION_COUNT,
  TRIVIA_STORAGE_KEY,
  buildPlan,
  challengeUrl,
  checkpointAsSet,
  checkpointEndingAt,
  checkpointHref,
  checkpointsOf,
  dismissSectionCard,
  dismissSectionPractice,
  finishedCheckpoints,
  getCheckpoint,
  getTriviaSet,
  hasTrivia,
  isFinished,
  isSectionCardVisible,
  nextAttemptKind,
  nextQuestion,
  parseChallenge,
  parseTriviaRecords,
  pickOption,
  quizScore,
  readTriviaRecord,
  recordAttempt,
  recordSectionPractice,
  saveSectionPractice,
  saveTriviaAttempt,
  sectionCardCopy,
  startQuiz,
  type TriviaQuestion,
  type TriviaSet,
} from "@/lib/trivia";
import { TriviaEntry } from "@/components/trivia/TriviaEntry";
import { TriviaCheckpointQuiz } from "@/components/trivia/TriviaCheckpointQuiz";
import { TriviaQuiz } from "@/components/trivia/TriviaQuiz";

const root = path.resolve(__dirname, "..");
const src = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
const genesis = getTriviaSet("genesis") as TriviaSet;
const checkpoints = checkpointsOf(genesis);

type BsbBook = { chapters: { chapter: number; verses: { verse: number; text: string }[] }[] };
const GENESIS_FILES = [bsbGenesis13, bsbGenesis410, bsbGenesis1125, bsbGenesis2636, bsbGenesis3739, bsbGenesis4050] as unknown as BsbBook[];
function bsbVerses(chapter: number, from: number, to: number): string {
  const ch = GENESIS_FILES.flatMap((f) => f.chapters).find((c) => c.chapter === chapter);
  const verses = (ch?.verses ?? []).filter((v) => v.verse >= from && v.verse <= to);
  expect(verses.length).toBe(to - from + 1);
  return verses.map((v) => v.text).join(" ");
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    get length() { return store.size; },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(key: string) { return store.has(key) ? store.get(key)! : null; },
    setItem(key: string, value: string) { store.set(key, String(value)); },
    removeItem(key: string) { store.delete(key); },
    clear() { store.clear(); },
  };
}
function install() {
  const localStorage = memoryStorage();
  (globalThis as unknown as { window: unknown }).window = { localStorage, dispatchEvent() {}, location: { origin: "http://localhost:3000" } };
  (globalThis as unknown as { localStorage: unknown }).localStorage = localStorage;
  return localStorage;
}
afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

function checkQuestionShape(questions: TriviaQuestion[]) {
  const ids = new Set<string>();
  for (const q of questions) {
    expect(ids.has(q.id)).toBe(false);
    ids.add(q.id);
    expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
    expect(new Set(q.options).size).toBe(TRIVIA_OPTION_COUNT);
    expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < TRIVIA_OPTION_COUNT).toBe(true);
    expect(q.why.trim().length).toBeGreaterThan(0);
  }
}

function checkProof(q: TriviaQuestion) {
  const { chapter, verseStart, verseEnd, quote } = q.proof;
  expect(quote.length).toBeGreaterThan(10);
  expect(bsbVerses(chapter, verseStart, verseEnd)).toContain(quote);
  const ref = verseEnd === verseStart ? `Genesis ${chapter}:${verseStart}` : `Genesis ${chapter}:${verseStart}–${verseEnd}`;
  expect(q.reference).toBe(ref);
  expect(q.chapter).toBe(chapter);
}

const allQuestions: [string, TriviaQuestion][] = [
  ...genesis.questions.map((q) => ["main", q] as [string, TriviaQuestion]),
  ...checkpoints.flatMap((c) => c.questions.map((q) => [c.id, q] as [string, TriviaQuestion])),
];

describe("Genesis trivia data (main quiz)", () => {
  it("has 12–15 questions, each with exactly 3 distinct options and a valid answer", () => {
    expect(genesis.book).toBe("Genesis");
    expect(genesis.slug).toBe("genesis");
    expect(genesis.translation).toBe("BSB");
    expect(hasTrivia("genesis")).toBe(true);
    expect(genesis.questions.length).toBeGreaterThanOrEqual(12);
    expect(genesis.questions.length).toBeLessThanOrEqual(TRIVIA_MAX_QUESTIONS);
    checkQuestionShape(genesis.questions);
  });

  it("spreads the correct answer across positions and the questions across the whole book", () => {
    const counts = [0, 0, 0];
    for (const q of genesis.questions) counts[q.answer] += 1;
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    const chapters = genesis.questions.map((q) => q.chapter);
    expect(Math.min(...chapters)).toBeLessThanOrEqual(3);
    expect(Math.max(...chapters)).toBe(50);
    // At least one question in each of the three sections, and the hard chapters are not skipped.
    for (const c of checkpoints) {
      expect(genesis.questions.some((q) => q.chapter >= c.chapterStart && q.chapter <= c.chapterEnd)).toBe(true);
    }
    const hard = [22, 38];
    for (const ch of hard) expect(genesis.questions.some((q) => q.chapter === ch)).toBe(true);
  });
});

describe("Genesis proof quotes are exact BSB", () => {
  it.each(allQuestions.map(([section, q]) => [`${section}/${q.id}`, q] as const))("%s quotes the verse it cites, exactly", (_id, q) => {
    checkProof(q);
  });

  it("never alters the BSB text: the quote is the repo's own wording, with its curly quotes", () => {
    for (const [, q] of allQuestions) {
      expect(q.proof.quote).not.toMatch(/["']/); // straight quotes would mean the BSB punctuation was changed
    }
  });
});

describe("Genesis section checkpoints", () => {
  it("are Primeval 1–11, Patriarchs 12–36 and Joseph in Egypt 37–50, with 5–8 questions each", () => {
    expect(checkpoints.map((c) => [c.id, c.title, c.chapterStart, c.chapterEnd])).toEqual([
      ["primeval", "Primeval", 1, 11],
      ["patriarchs", "Patriarchs", 12, 36],
      ["joseph", "Joseph in Egypt", 37, 50],
    ]);
    for (const c of checkpoints) {
      expect(c.questions.length).toBeGreaterThanOrEqual(CHECKPOINT_MIN_QUESTIONS);
      expect(c.questions.length).toBeLessThanOrEqual(CHECKPOINT_MAX_QUESTIONS);
      checkQuestionShape(c.questions);
      for (const q of c.questions) {
        expect(q.chapter).toBeGreaterThanOrEqual(c.chapterStart);
        expect(q.chapter).toBeLessThanOrEqual(c.chapterEnd);
      }
      const counts = [0, 0, 0];
      for (const q of c.questions) counts[q.answer] += 1;
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
  });

  it("repeat no question and no proof verse from the main quiz or each other", () => {
    const stems = allQuestions.map(([, q]) => q.question);
    expect(new Set(stems).size).toBe(stems.length);
    const ids = allQuestions.map(([, q]) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    const refs = allQuestions.map(([, q]) => q.reference);
    expect(new Set(refs).size).toBe(refs.length);
  });

  it("end on the last scene of each section, in the book's own scene order", () => {
    const scenes = (scenesData as { scenes: { id: string; book: string; passage: string }[] }).scenes.filter((s) => s.book === "Genesis");
    const chapterOf = (passage: string) => Number(/Genesis (\d+)/.exec(passage)![1]);
    const lastChapterOf = (passage: string) => {
      const end = /-(\d+):/.exec(passage);
      return end ? Number(end[1]) : chapterOf(passage);
    };
    for (const c of checkpoints) {
      const i = scenes.findIndex((s) => s.id === c.lastSceneId);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(lastChapterOf(scenes[i].passage)).toBe(c.chapterEnd);
      const next = scenes[i + 1];
      if (next) expect(chapterOf(next.passage)).toBeGreaterThan(c.chapterEnd);
    }
    expect(scenes[scenes.length - 1].id).toBe(checkpoints[2].lastSceneId);
    expect(checkpointEndingAt("ur-to-haran")?.checkpoint.id).toBe("primeval");
    expect(checkpointEndingAt("esaus-line")?.checkpoint.id).toBe("patriarchs");
    expect(checkpointEndingAt("meant-for-good")?.checkpoint.id).toBe("joseph");
    expect(checkpointEndingAt("tower-of-babel")).toBeUndefined();
  });
});

describe("Genesis content rules", () => {
  it("does not describe God with a human body or human acts in any question, option or why line", () => {
    const body = /\b(God|LORD|Lord)\b[^.?;]{0,40}\b(hands?|arms?|faces?|eyes?|beard|walks?|walked|walking|sits?|sat|wrestl\w*|man)\b/i;
    for (const [, q] of allQuestions) {
      for (const text of [q.question, ...q.options, q.why]) expect(text).not.toMatch(body);
    }
  });

  it("is not a kids' Bible: no cartoon or cutesy language", () => {
    const cutesy = /\b(kids?|children’s|fun fact|silly|yummy|cute|adorable|let’s)\b/i;
    for (const [, q] of allQuestions) {
      for (const text of [q.question, ...q.options, q.why]) expect(text).not.toMatch(cutesy);
    }
  });

  it("keeps the hard passages in: Noah’s curse, Sodom, the binding of Isaac, Dinah and Tamar", () => {
    const refs = new Set(allQuestions.map(([, q]) => q.reference));
    for (const ref of ["Genesis 9:25", "Genesis 18:25", "Genesis 22:8", "Genesis 34:25", "Genesis 38:26"]) expect(refs.has(ref)).toBe(true);
  });
});

describe("Genesis quiz rules (same as Ruth)", () => {
  it("the before-reading quiz runs in authored order, locks after one try, and keeps the after-reading best", () => {
    install();
    const total = genesis.questions.length;
    expect(nextAttemptKind(readTriviaRecord("genesis"))).toBe("before");
    const plan = buildPlan(genesis, "before");
    expect(plan.map((p) => p.q)).toEqual(genesis.questions.map((_, i) => i));
    saveTriviaAttempt("genesis", "before", 6, total, 1);
    saveTriviaAttempt("genesis", "before", 14, total, 2);
    expect(readTriviaRecord("genesis").before?.score).toBe(6);
    expect(nextAttemptKind(readTriviaRecord("genesis"))).toBe("after");
    saveTriviaAttempt("genesis", "after", 9, total, 3);
    saveTriviaAttempt("genesis", "after", 12, total, 4);
    saveTriviaAttempt("genesis", "after", 10, total, 5);
    const rec = readTriviaRecord("genesis");
    expect(rec.after?.best.score).toBe(12);
    expect(rec.after?.attempts).toBe(3);
  });

  it("after-reading retakes reshuffle questions and options, with one pick and no retry", () => {
    const a = buildPlan(genesis, "after", seeded(1));
    const b = buildPlan(genesis, "after", seeded(2));
    expect(a.map((p) => p.q)).not.toEqual(genesis.questions.map((_, i) => i));
    expect(a.map((p) => p.q)).not.toEqual(b.map((p) => p.q));
    let state = startQuiz(a);
    const wrong = (state.plan[0].options.find((o) => o !== genesis.questions[state.plan[0].q].answer) ?? 0);
    state = pickOption(state, wrong);
    const locked = pickOption(state, genesis.questions[state.plan[0].q].answer);
    expect(locked.picks[0]).toBe(wrong);
  });

  it("the final score screen's challenge link stays on the 15-question book quiz", () => {
    const total = genesis.questions.length;
    expect(challengeUrl("https://example.test", "genesis", 12, total)).toBe(`https://example.test/trivia/genesis?challenge=12-${total}`);
    expect(parseChallenge(`12-${total}`, total)).toEqual({ score: 12, total });
    expect(parseChallenge("5-6", total)).toBeNull();
  });

  it("the book quiz screen opens on the before-reading intro for a first visit", () => {
    const html = renderToStaticMarkup(createElement(TriviaQuiz, { set: genesis, challenge: null, bookHref: "/book/genesis" }));
    expect(html).toContain("What do you already know about Genesis?");
    expect(html).toContain(`${genesis.questions.length} questions`);
    expect(html).toContain('data-attempt="before"');
  });
});

describe("Genesis muted line under the quiz button", () => {
  it("reads exactly as approved, with a spelled-out version for screen readers, on Genesis only", () => {
    expect(SECTION_PRACTICE_NOTE).toBe("Short optional practice is offered after each section. It isn’t scored.");
    expect(SECTION_PRACTICE_NOTE_SR).toBe("Short optional practice is offered after each section. It is not scored.");
    const html = renderToStaticMarkup(createElement(TriviaEntry, { slug: "genesis" }));
    expect(html).toContain('href="/trivia/genesis"');
    expect(html).toContain("Try the Genesis quiz before you read");
    expect(html).toContain(`<span aria-hidden="true">${SECTION_PRACTICE_NOTE.replace("’", "&#x27;")}</span>`.replace("&#x27;", "’"));
    expect(html).toContain(`<span class="sr-only">${SECTION_PRACTICE_NOTE_SR}</span>`);
    // One quiz door only: a single link, no list of sections on the book page.
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).not.toContain("Primeval");
    // John gained 4 section checkpoints when it was completed to the Definition of Done, so it now shows the same note.
    const john = renderToStaticMarkup(createElement(TriviaEntry, { slug: "john" }));
    expect(john).toContain(`<span aria-hidden="true">${SECTION_PRACTICE_NOTE}</span>`);
    expect(john).toContain(`<span class="sr-only">${SECTION_PRACTICE_NOTE_SR}</span>`);
    // The note only appears for books that have section checkpoints.
    expect(src("src/components/trivia/TriviaEntry.tsx")).toContain("{checkpointsOf(set).length > 0 && (");
  });

  it("sits after the button on the book page through the shared entry component", () => {
    expect(src("src/app/book/[slug]/page.tsx")).toContain("{hasTrivia(book.slug) && <TriviaEntry slug={book.slug} />}");
    const entry = src("src/components/trivia/TriviaEntry.tsx");
    expect(entry.indexOf("trivia-entry-btn")).toBeLessThan(entry.indexOf("trivia-section-note"));
  });
});

describe("end-of-section card", () => {
  it("has the approved wording, with a screen-reader name", () => {
    const [primeval, patriarchs, joseph] = checkpoints;
    expect(sectionCardCopy(primeval)).toEqual({
      title: "Primeval practice (optional)",
      body: "Six short questions on what you just read. This is not part of your book score or Challenge a Friend.",
      label: "Primeval practice, optional. Six questions. Not part of your book score. Practice, or Not now.",
    });
    expect(sectionCardCopy(patriarchs).title).toBe("Patriarchs practice (optional)");
    expect(sectionCardCopy(patriarchs).body).toMatch(/^Eight short questions on what you just read\./);
    expect(sectionCardCopy(joseph).title).toBe("Joseph in Egypt practice (optional)");
    expect(sectionCardCopy(joseph).label).toContain("Practice, or Not now.");
  });

  it("is a quiet in-page card with Practice and Not now, never a modal", () => {
    const card = src("src/components/trivia/TriviaSectionCard.tsx");
    expect(card).toContain("Practice\n");
    expect(card).toContain("Not now");
    expect(card).toContain("dismissSectionCard(");
    expect(card).not.toMatch(/aria-modal|role="dialog"|role="alertdialog"/);
    expect(card).not.toContain("position: fixed");
    expect(src("src/app/trivia.css")).not.toMatch(/\.trivia-section-card[^{]*\{[^}]*position:\s*fixed/);
    const scenePage = src("src/app/scene/[id]/page.tsx");
    expect(scenePage).toContain("<TriviaSectionCard sceneId={scene.id} />");
    // Renders at the end of the reading, after the finish control.
    expect(scenePage.indexOf("<SceneCompletion")).toBeLessThan(scenePage.indexOf("<TriviaSectionCard"));
  });

  it("appears only once the section's last scene is finished, and never nags after Not now or after practicing", () => {
    expect(isSectionCardVisible(undefined, "primeval", false)).toBe(false);
    expect(isSectionCardVisible(undefined, "primeval", true)).toBe(true);
    expect(isSectionCardVisible({}, "primeval", true)).toBe(true);
    const dismissed = dismissSectionPractice(undefined, "primeval");
    expect(isSectionCardVisible(dismissed, "primeval", true)).toBe(false);
    expect(isSectionCardVisible(dismissed, "patriarchs", true)).toBe(true);
    const practiced = recordSectionPractice(undefined, "joseph", 4, 6, 1);
    expect(isSectionCardVisible(practiced, "joseph", true)).toBe(false);
  });

  it("Not now is remembered on this device and Practice links to that section's practice", () => {
    install();
    expect(checkpointHref("genesis", "primeval")).toBe("/trivia/genesis?section=primeval");
    dismissSectionCard("genesis", "primeval");
    const rec = readTriviaRecord("genesis");
    expect(rec.sections?.primeval?.dismissed).toBe(true);
    expect(isSectionCardVisible(rec, "primeval", true)).toBe(false);
    // The main quiz record is untouched by dismissing.
    expect(rec.before).toBeUndefined();
    expect(rec.after).toBeUndefined();
    expect(nextAttemptKind(rec)).toBe("before");
  });
});

describe("section practice runs the after-reading rules and stays out of the book score", () => {
  it("lists only sections the reader has finished, never one still ahead", () => {
    expect(finishedCheckpoints(genesis, []).length).toBe(0);
    expect(finishedCheckpoints(genesis, ["tower-of-babel"]).length).toBe(0);
    expect(finishedCheckpoints(genesis, ["ur-to-haran"]).map((c) => c.id)).toEqual(["primeval"]);
    expect(finishedCheckpoints(genesis, ["ur-to-haran", "meant-for-good"]).map((c) => c.id)).toEqual(["primeval", "joseph"]);
    expect(finishedCheckpoints(getTriviaSet("ruth"), ["ur-to-haran"])).toEqual([]);
  });

  it.each(checkpoints.map((c) => [c.id, c] as const))("%s: reshuffles every retake, one pick, no retry, scores out of its own length", (_id, c) => {
    const set = checkpointAsSet(genesis, c);
    expect(set.questions).toBe(c.questions);
    const a = buildPlan(set, "after", seeded(7));
    const b = buildPlan(set, "after", seeded(8));
    expect(a).toHaveLength(c.questions.length);
    expect(a.map((p) => p.q)).not.toEqual(c.questions.map((_, i) => i));
    expect(a.map((p) => p.q)).not.toEqual(b.map((p) => p.q));
    let state = startQuiz(a);
    let right = 0;
    for (let i = 0; i < a.length; i += 1) {
      const q = c.questions[state.plan[state.current].q];
      const pick = i % 2 === 0 ? q.answer : state.plan[state.current].options.find((o) => o !== q.answer)!;
      if (pick === q.answer) right += 1;
      state = pickOption(state, pick);
      expect(pickOption(state, q.answer).picks[i]).toBe(pick);
      state = nextQuestion(state);
    }
    expect(isFinished(state)).toBe(true);
    expect(quizScore(set, state)).toBe(right);
  });

  it("keeps the best, the latest and the count, and never touches before, after or the challenge score", () => {
    install();
    const total = genesis.questions.length;
    saveTriviaAttempt("genesis", "before", 7, total, 1);
    saveTriviaAttempt("genesis", "after", 11, total, 2);
    saveTriviaAttempt("genesis", "challenge", 9, total, 3, 13);
    const before = readTriviaRecord("genesis");
    saveSectionPractice("genesis", "primeval", 4, 6, 10);
    saveSectionPractice("genesis", "primeval", 6, 6, 11);
    saveSectionPractice("genesis", "primeval", 5, 6, 12);
    const rec = readTriviaRecord("genesis");
    expect(rec.sections?.primeval).toMatchObject({ attempts: 3, best: { score: 6, total: 6 }, last: { score: 5, total: 6 } });
    expect(rec.before).toEqual(before.before);
    expect(rec.after).toEqual(before.after);
    expect(rec.challenge).toEqual(before.challenge);
    // And book attempts after practice keep the section record.
    const again = recordAttempt(rec, "after", 12, total, 20);
    expect(again.sections?.primeval?.attempts).toBe(3);
    expect(again.after?.best.score).toBe(12);
  });

  it("does not lock the before-reading quiz, and is stored under the same pba.trivia.v1 key", () => {
    install();
    saveSectionPractice("genesis", "patriarchs", 5, 8, 1);
    expect(nextAttemptKind(readTriviaRecord("genesis"))).toBe("before");
    const raw = JSON.parse((globalThis as unknown as { localStorage: Storage }).localStorage.getItem(TRIVIA_STORAGE_KEY)!);
    expect(raw.genesis.sections.patriarchs.best.score).toBe(5);
  });

  it("round-trips through storage parsing and drops malformed section data", () => {
    const parsed = parseTriviaRecords({
      genesis: { sections: { primeval: { best: { score: 5, total: 6, at: 1 }, attempts: 2 }, joseph: { dismissed: true }, bogus: { best: { score: 9, total: 6 } }, junk: 4 } },
    });
    expect(parsed.genesis.sections?.primeval?.attempts).toBe(2);
    expect(parsed.genesis.sections?.primeval?.last?.score).toBe(5);
    expect(parsed.genesis.sections?.joseph?.dismissed).toBe(true);
    expect(parsed.genesis.sections?.bogus).toBeUndefined();
    expect(parsed.genesis.sections?.junk).toBeUndefined();
    expect(parseTriviaRecords({ genesis: { sections: "nope" } })).toEqual({});
  });

  it("the practice page is opened with ?section=, ignores an unknown section, and has no share or challenge", () => {
    expect(getCheckpoint(genesis, "joseph")?.title).toBe("Joseph in Egypt");
    expect(getCheckpoint(genesis, ["patriarchs"])?.id).toBe("patriarchs");
    expect(getCheckpoint(genesis, "nope")).toBeUndefined();
    expect(getCheckpoint(getTriviaSet("ruth"), "primeval")).toBeUndefined();
    const page = src("src/app/trivia/[slug]/page.tsx");
    expect(page).toContain("getCheckpoint(set, query[CHECKPOINT_PARAM])");
    expect(page).toContain("<TriviaCheckpointQuiz");
    const html = renderToStaticMarkup(createElement(TriviaCheckpointQuiz, { set: genesis, checkpoint: checkpoints[0], bookHref: "/book/genesis" }));
    expect(html).toContain("Primeval practice");
    expect(html).toContain("Six short questions on Genesis 1–11.");
    expect(html).toContain("not part of your book score or Challenge a Friend");
    expect(html).toContain('href="/book/genesis"');
    expect(html).not.toMatch(/trivia-share|Send your score|Challenge a friend</);
    const quizSrc = src("src/components/trivia/TriviaCheckpointQuiz.tsx");
    expect(quizSrc).toContain("buildPlan(cpSet, \"after\")");
    expect(quizSrc).toContain("saveSectionPractice(");
    expect(quizSrc).not.toContain("saveTriviaAttempt");
  });
});

describe("section practice styling", () => {
  it("keeps 44px tap targets through the shared button class and adds night-safe colors", () => {
    const css = src("src/app/trivia.css");
    expect(css).toMatch(/\.trivia-btn \{[^}]*min-height: 48px/);
    expect(css).toContain(".trivia-section-card");
    expect(css).toContain(".trivia-entry-sections");
    for (const el of ["src/components/trivia/TriviaSectionCard.tsx", "src/components/trivia/TriviaSectionPractice.tsx"]) {
      expect(src(el)).toContain("trivia-btn");
    }
  });
});
