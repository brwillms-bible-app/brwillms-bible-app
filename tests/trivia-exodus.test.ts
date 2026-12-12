import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import exodusBook from "@/data/books/exodus.json";
import bsbExodus from "@/data/bsb-exodus.json";
import {
  CHECKPOINT_MAX_QUESTIONS,
  CHECKPOINT_MIN_QUESTIONS,
  TRIVIA_MAX_QUESTIONS,
  TRIVIA_OPTION_COUNT,
  buildPlan,
  checkpointAsSet,
  checkpointEndingAt,
  checkpointHref,
  checkpointsOf,
  finishedCheckpoints,
  getCheckpoint,
  getTriviaSet,
  hasTrivia,
  quizScore,
  sectionCardCopy,
  startQuiz,
  type TriviaQuestion,
  type TriviaSet,
} from "@/lib/trivia";
import { TriviaEntry } from "@/components/trivia/TriviaEntry";
import { TriviaCheckpointQuiz } from "@/components/trivia/TriviaCheckpointQuiz";

const root = path.resolve(__dirname, "..");
const exodus = getTriviaSet("exodus") as TriviaSet;
const checkpoints = checkpointsOf(exodus);

type BsbBook = { chapters: { chapter: number; verses: { verse: number; text: string }[] }[] };
const BSB = bsbExodus as unknown as BsbBook;
function bsbVerses(chapter: number, from: number, to: number): string {
  const ch = BSB.chapters.find((c) => c.chapter === chapter);
  const verses = (ch?.verses ?? []).filter((v) => v.verse >= from && v.verse <= to);
  expect(verses.length).toBe(to - from + 1);
  return verses.map((v) => v.text).join(" ");
}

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
  const ref = verseEnd === verseStart ? "Exodus " + chapter + ":" + verseStart : "Exodus " + chapter + ":" + verseStart + "–" + verseEnd;
  expect(q.reference).toBe(ref);
  expect(q.chapter).toBe(chapter);
}

const allQuestions: [string, TriviaQuestion][] = [
  ...exodus.questions.map((q) => ["main", q] as [string, TriviaQuestion]),
  ...checkpoints.flatMap((c) => c.questions.map((q) => [c.id, q] as [string, TriviaQuestion])),
];

describe("Exodus trivia data (main quiz)", () => {
  it("has 12–15 questions, each with exactly 3 distinct options and a valid answer", () => {
    expect(exodus.book).toBe("Exodus");
    expect(exodus.slug).toBe("exodus");
    expect(exodus.translation).toBe("BSB");
    expect(hasTrivia("exodus")).toBe(true);
    expect(exodus.questions.length).toBeGreaterThanOrEqual(12);
    expect(exodus.questions.length).toBeLessThanOrEqual(TRIVIA_MAX_QUESTIONS);
    checkQuestionShape(exodus.questions);
  });

  it("spreads the correct answer across positions and the questions across the whole book", () => {
    const counts = [0, 0, 0];
    for (const q of exodus.questions) counts[q.answer] += 1;
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    const chapters = exodus.questions.map((q) => q.chapter);
    expect(Math.min(...chapters)).toBeLessThanOrEqual(3);
    expect(Math.max(...chapters)).toBe(40);
    for (const c of checkpoints) {
      expect(exodus.questions.some((q) => q.chapter >= c.chapterStart && q.chapter <= c.chapterEnd)).toBe(true);
    }
    for (const ch of [12, 32]) expect(exodus.questions.some((q) => q.chapter === ch)).toBe(true);
  });
});

describe("Exodus proof quotes are exact BSB", () => {
  it.each(allQuestions.map(([section, q]) => [section + "/" + q.id, q] as const))("%s quotes the verse it cites, exactly", (_id, q) => {
    checkProof(q);
  });

  it("never alters the BSB text: no straight quotes in any quote", () => {
    for (const [, q] of allQuestions) expect(q.proof.quote).not.toMatch(/["']/);
  });
});

describe("Exodus section checkpoints", () => {
  it("are Egypt and the Sea 1–15, Wilderness and Sinai 16–24 and The Tabernacle 25–40, with 5–8 questions each", () => {
    expect(checkpoints.map((c) => [c.id, c.title, c.chapterStart, c.chapterEnd])).toEqual([
      ["egypt", "Egypt and the Sea", 1, 15],
      ["sinai", "Wilderness and Sinai", 16, 24],
      ["tabernacle", "The Tabernacle", 25, 40],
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

  it("repeat no question, id or proof verse from the main quiz or each other", () => {
    for (const pick of [(q: TriviaQuestion) => q.question, (q: TriviaQuestion) => q.id, (q: TriviaQuestion) => q.reference]) {
      const values = allQuestions.map(([, q]) => pick(q));
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it("end on the last scene of each section, in the book's own scene order", () => {
    const scenes = (exodusBook as { scenes: { id: string; reference: string }[] }).scenes;
    const first = (ref: string) => Number(/Exodus (\d+)/.exec(ref)![1]);
    const last = (ref: string) => {
      const end = /-(\d+):/.exec(ref);
      return end ? Number(end[1]) : first(ref);
    };
    for (const c of checkpoints) {
      const i = scenes.findIndex((s) => s.id === c.lastSceneId);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(last(scenes[i].reference)).toBe(c.chapterEnd);
      const next = scenes[i + 1];
      if (next) expect(first(next.reference)).toBeGreaterThan(c.chapterEnd);
    }
    expect(scenes[scenes.length - 1].id).toBe(checkpoints[2].lastSceneId);
    expect(checkpointEndingAt("exodus-the-waters-of-marah")?.checkpoint.id).toBe("egypt");
    expect(checkpointEndingAt("exodus-the-covenant-confirmed")?.checkpoint.id).toBe("sinai");
    expect(checkpointEndingAt("exodus-the-glory-fills-the-tabernacle")?.checkpoint.id).toBe("tabernacle");
    expect(checkpointEndingAt("exodus-the-passover")).toBeUndefined();
  });

  it("offer the section card only once the section's last scene is finished", () => {
    expect(finishedCheckpoints(exodus, []).length).toBe(0);
    expect(finishedCheckpoints(exodus, ["exodus-the-passover"]).length).toBe(0);
    expect(finishedCheckpoints(exodus, ["exodus-the-waters-of-marah"]).map((c) => c.id)).toEqual(["egypt"]);
    expect(sectionCardCopy(checkpoints[1]).title).toBe("Wilderness and Sinai practice (optional)");
    expect(sectionCardCopy(checkpoints[0]).body).toMatch(/^Six short questions on what you just read\./);
    expect(checkpointHref("exodus", "sinai")).toBe("/trivia/exodus?section=sinai");
    expect(getCheckpoint(exodus, "tabernacle")?.title).toBe("The Tabernacle");
    expect(getCheckpoint(exodus, "nope")).toBeUndefined();
  });

  it("run as an unscored after-reading quiz of their own length", () => {
    for (const c of checkpoints) {
      const set = checkpointAsSet(exodus, c);
      const plan = buildPlan(set, "after");
      expect(plan).toHaveLength(c.questions.length);
      let state = startQuiz(plan);
      expect(quizScore(set, state)).toBe(0);
    }
    const html = renderToStaticMarkup(createElement(TriviaCheckpointQuiz, { set: exodus, checkpoint: checkpoints[0], bookHref: "/book/exodus" }));
    expect(html).toContain("Egypt and the Sea");
  });

  it("show the quiz entry on the Exodus book", () => {
    const html = renderToStaticMarkup(createElement(TriviaEntry, { slug: "exodus" }));
    expect(html).toContain('href="/trivia/exodus"');
    expect(fs.existsSync(path.join(root, "src/data/trivia/exodus.json"))).toBe(true);
  });
});
