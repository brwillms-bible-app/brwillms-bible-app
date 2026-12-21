import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import QuizzesPage from "@/app/quizzes/page";
import { TriviaEntry } from "@/components/trivia/TriviaEntry";
import { TriviaCheckpointQuiz } from "@/components/trivia/TriviaCheckpointQuiz";
import { LandingDoors } from "@/components/book/landing/LandingDoors";
import { getBookIndex, listBookSlugs } from "@/lib/books";
import { endOfBookCardData } from "@/lib/endOfBook";
import { listQuizHubEntries } from "@/lib/quizHub";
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
  getTriviaSet,
  hasTrivia,
  quizScore,
  startQuiz,
  triviaHref,
  type TriviaQuestion,
  type TriviaSet,
} from "@/lib/trivia";

const root = path.resolve(__dirname, "..");

type BsbBook = { chapters: { chapter: number; verses: { verse: number; text: string }[] }[] };
function loadBsb(slug: string): BsbBook {
  return JSON.parse(fs.readFileSync(path.join(root, "src/data/bsb-" + slug + ".json"), "utf8")) as BsbBook;
}
function bsbVerses(book: BsbBook, chapter: number, from: number, to: number): string {
  const ch = book.chapters.find((c) => c.chapter === chapter);
  const verses = (ch?.verses ?? []).filter((v) => v.verse >= from && v.verse <= to);
  expect(verses.length).toBe(to - from + 1);
  return verses.map((v) => v.text).join(" ");
}

/** Every book a reader can open must have a quiz. A newly enabled book fails here until its trivia set exists. */
describe("every available book has a quiz", () => {
  const available = listBookSlugs();

  it("the available books are the eight readers can open, and Numbers and the paused books stay off", () => {
    expect([...available].sort()).toEqual(["1-chronicles","1-corinthians","1-john","1-kings","1-peter","1-samuel","1-thessalonians","1-timothy","2-chronicles","2-corinthians","2-john","2-kings","2-peter","2-samuel","2-thessalonians","2-timothy","3-john","acts","amos","colossians","daniel","deuteronomy","ecclesiastes","ephesians","esther","exodus","ezekiel","ezra","galatians","genesis","habakkuk","haggai","hebrews","hosea","isaiah","james","jeremiah","job","joel","john","jonah","joshua","jude","judges","lamentations","leviticus","luke","malachi","mark","matthew","micah","nahum","nehemiah","numbers","obadiah","philemon","philippians","proverbs","psalms","revelation","romans","ruth","song-of-solomon","titus","zechariah","zephaniah"]);
  });

  it.each(available.map((s) => [s] as const))("%s has a trivia set with at least one question", (slug) => {
    expect(hasTrivia(slug)).toBe(true);
    const set = getTriviaSet(slug) as TriviaSet;
    expect(set.slug).toBe(slug);
    expect(set.book).toBe(getBookIndex(slug)!.name);
    expect(set.questions.length).toBeGreaterThan(0);
    expect(set.questions.length).toBeLessThanOrEqual(TRIVIA_MAX_QUESTIONS);
  });

  it("/quizzes lists exactly the available books, each linking to its quiz", () => {
    const html = renderToStaticMarkup(createElement(QuizzesPage));
    expect(listQuizHubEntries().map((q) => q.slug).sort()).toEqual([...available].sort());
    for (const slug of available) {
      expect(html).toContain('data-testid="quiz-hub-card-' + slug + '"');
      expect(html).toContain('href="' + triviaHref(slug) + '"');
    }
  });

  it("each book's landing Learn door and intro button open its own quiz, and its end-of-book card links it", () => {
    for (const slug of available) {
      const set = getTriviaSet(slug) as TriviaSet;
      const doors = renderToStaticMarkup(createElement(LandingDoors, { slug, bookName: set.book, quiz: { total: set.questions.length }, lookDetail: "x" }));
      expect(doors).toContain('href="/trivia/' + slug + '"');
      expect(doors).toContain(set.questions.length + " questions");
      expect(renderToStaticMarkup(createElement(TriviaEntry, { slug }))).toContain('href="/trivia/' + slug + '"');
      const card = endOfBookCardData(slug).quiz;
      expect(card.ownQuiz).toBe(true);
      expect(card.href).toBe("/trivia/" + slug);
    }
    const landing = fs.readFileSync(path.join(root, "src/components/book/landing/BookLanding.tsx"), "utf8");
    expect(landing).toMatch(/getTriviaSet|hasTrivia/);
  });
});

/** The five sets written or brought in on Dec 12, 2026 (Exodus came from the Exodus audio worktree). */
const NEW_SETS = ["exodus", "leviticus", "deuteronomy", "joshua", "luke"] as const;

describe.each(NEW_SETS.map((s) => [s] as const))("%s trivia is exact BSB, in the shared schema", (slug) => {
  const set = getTriviaSet(slug) as TriviaSet;
  const bsb = loadBsb(slug);
  const book = JSON.parse(fs.readFileSync(path.join(root, "src/data/books/" + slug + ".json"), "utf8")) as {
    scenes: { id: string; reference: string }[];
  };
  const checkpoints = checkpointsOf(set);
  const all: [string, TriviaQuestion][] = [
    ...set.questions.map((q) => ["main", q] as [string, TriviaQuestion]),
    ...checkpoints.flatMap((c) => c.questions.map((q) => [c.id, q] as [string, TriviaQuestion])),
  ];

  function shape(questions: TriviaQuestion[]) {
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

  it("is a 15-question BSB set with 3 options each and the answers spread evenly", () => {
    expect(set.translation).toBe("BSB");
    expect(set.bsbSource).toBe("bsb-" + slug + ".json");
    expect(set.questions.length).toBe(15);
    shape(set.questions);
    const counts = [0, 0, 0];
    for (const q of set.questions) counts[q.answer] += 1;
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    const chapters = set.questions.map((q) => q.chapter);
    expect(Math.min(...chapters)).toBeLessThanOrEqual(4);
    expect(Math.max(...chapters)).toBeGreaterThanOrEqual(bsb.chapters.length - 1);
  });

  it.each(all.map(([section, q]) => [section + "/" + q.id, q] as const))("%s quotes the verse it cites, exactly", (_id, q) => {
    const { chapter, verseStart, verseEnd, quote } = q.proof;
    expect(quote.length).toBeGreaterThan(10);
    expect(quote).not.toMatch(/["']/);
    expect(bsbVerses(bsb, chapter, verseStart, verseEnd)).toContain(quote);
    const ref = verseEnd === verseStart ? set.book + " " + chapter + ":" + verseStart : set.book + " " + chapter + ":" + verseStart + "–" + verseEnd;
    expect(q.reference).toBe(ref);
    expect(q.chapter).toBe(chapter);
  });

  it("has three section checkpoints that cover the book, 5–8 questions each, and repeat no question", () => {
    expect(checkpoints).toHaveLength(3);
    expect(checkpoints[0].chapterStart).toBe(1);
    expect(checkpoints[2].chapterEnd).toBe(bsb.chapters.length);
    for (let i = 1; i < 3; i += 1) expect(checkpoints[i].chapterStart).toBe(checkpoints[i - 1].chapterEnd + 1);
    for (const c of checkpoints) {
      expect(c.questions.length).toBeGreaterThanOrEqual(CHECKPOINT_MIN_QUESTIONS);
      expect(c.questions.length).toBeLessThanOrEqual(CHECKPOINT_MAX_QUESTIONS);
      shape(c.questions);
      for (const q of c.questions) {
        expect(q.chapter).toBeGreaterThanOrEqual(c.chapterStart);
        expect(q.chapter).toBeLessThanOrEqual(c.chapterEnd);
      }
      const counts = [0, 0, 0];
      for (const q of c.questions) counts[q.answer] += 1;
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
    for (const pick of [(q: TriviaQuestion) => q.question, (q: TriviaQuestion) => q.id, (q: TriviaQuestion) => q.reference]) {
      const values = all.map(([, q]) => pick(q));
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it("ends each section on the book's real last scene for those chapters", () => {
    const first = (ref: string) => Number(/ (\d+):/.exec(ref)![1]);
    const last = (ref: string) => {
      const end = /-(\d+):/.exec(ref);
      return end ? Number(end[1]) : first(ref);
    };
    for (const c of checkpoints) {
      const i = book.scenes.findIndex((s) => s.id === c.lastSceneId);
      expect(i, c.lastSceneId).toBeGreaterThanOrEqual(0);
      expect(last(book.scenes[i].reference)).toBe(c.chapterEnd);
      const next = book.scenes[i + 1];
      if (next) expect(first(next.reference)).toBeGreaterThan(c.chapterEnd);
      expect(checkpointEndingAt(c.lastSceneId)?.slug).toBe(slug);
      expect(checkpointHref(slug, c.id)).toBe("/trivia/" + slug + "?section=" + c.id);
    }
    expect(book.scenes[book.scenes.length - 1].id).toBe(checkpoints[2].lastSceneId);
  });

  it("runs as a reshuffled after-reading quiz, and each checkpoint runs unscored on its own", () => {
    const plan = buildPlan(set, "after");
    expect(plan).toHaveLength(15);
    expect(quizScore(set, startQuiz(plan))).toBe(0);
    for (const c of checkpoints) {
      const cs = checkpointAsSet(set, c);
      expect(buildPlan(cs, "after")).toHaveLength(c.questions.length);
      const html = renderToStaticMarkup(createElement(TriviaCheckpointQuiz, { set, checkpoint: c, bookHref: "/book/" + slug }));
      expect(html).toContain(c.title);
    }
  });
});
