import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import bsbRuth from "@/data/bsb-ruth.json";
import bsbJohn from "@/data/bsb-john.json";
import { getRawBookIndex } from "@/lib/books";
import { OT_REGISTRY_ALL } from "@/lib/otRegistry";
import { isProgressKey } from "@/lib/resetProgress";
import {
  TRIVIA_MAX_QUESTIONS,
  TRIVIA_OPTION_COUNT,
  TRIVIA_STORAGE_KEY,
  buildPlan,
  challengeFromUrl,
  challengePath,
  challengeUrl,
  getTriviaSet,
  isBeforeLocked,
  recordAttempt,
  hasTrivia,
  isFinished,
  isRevealed,
  nextAttemptKind,
  nextQuestion,
  parseChallenge,
  pickOption,
  quizScore,
  readTriviaRecord,
  saveTriviaAttempt,
  startQuiz,
  triviaEntryLabel,
  triviaSlugs,
  type TriviaSet,
} from "@/lib/trivia";
import { TriviaEntry } from "@/components/trivia/TriviaEntry";
import { TriviaIntro, TriviaQuestionCard, TriviaQuiz, TriviaResults } from "@/components/trivia/TriviaQuiz";

const root = path.resolve(__dirname, "..");
const src = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
const ruth = getTriviaSet("ruth") as TriviaSet;
const john = getTriviaSet("john") as TriviaSet;

type BsbBook = { chapters: { chapter: number; verses: { verse: number; text: string }[] }[] };
const BSB: Record<string, BsbBook> = {
  ruth: bsbRuth as BsbBook,
  john: bsbJohn as BsbBook,
};
function bsbVerses(book: BsbBook, chapter: number, from: number, to: number): string {
  const ch = book.chapters.find((c) => c.chapter === chapter);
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

describe("Ruth trivia data", () => {
  it("has 12–15 questions, each with exactly 3 distinct options and a valid answer", () => {
    expect(ruth.book).toBe("Ruth");
    expect(ruth.translation).toBe("BSB");
    expect(ruth.questions.length).toBeGreaterThanOrEqual(12);
    expect(ruth.questions.length).toBeLessThanOrEqual(TRIVIA_MAX_QUESTIONS);
    const ids = new Set<string>();
    for (const q of ruth.questions) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
      expect(new Set(q.options).size).toBe(TRIVIA_OPTION_COUNT);
      expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < TRIVIA_OPTION_COUNT).toBe(true);
      expect(q.why.trim().length).toBeGreaterThan(0);
    }
  });

  it.each(ruth.questions.map((q) => [q.id, q] as const))("%s proof quote is an exact substring of the BSB verse it cites", (_id, q) => {
    const { chapter, verseStart, verseEnd, quote } = q.proof;
    expect(quote.length).toBeGreaterThan(10);
    expect(bsbVerses(BSB.ruth, chapter, verseStart, verseEnd)).toContain(quote);
    const ref = verseEnd === verseStart ? `Ruth ${chapter}:${verseStart}` : `Ruth ${chapter}:${verseStart}–${verseEnd}`;
    expect(q.reference).toBe(ref);
    expect(q.chapter).toBe(chapter);
  });

  it("covers all four chapters and spreads the correct answer across positions", () => {
    expect(new Set(ruth.questions.map((q) => q.chapter))).toEqual(new Set([1, 2, 3, 4]));
    const counts = [0, 0, 0];
    for (const q of ruth.questions) counts[q.answer] += 1;
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  it("includes Barry's three approved sample cards as worded", () => {
    const byQ = new Map(ruth.questions.map((q) => [q.question, q]));
    const vow = byQ.get("When Naomi urged her to go back to Moab, what did Ruth say?")!;
    expect(vow.options).toEqual([
      "Let me stay until the harvest, then I will return to my mother’s house.",
      "Your people will be my people, and your God will be my God.",
      "Bless me, my mother, and let me go back to my own people.",
    ]);
    expect(vow.options[vow.answer]).toBe("Your people will be my people, and your God will be my God.");
    expect(vow.reference).toBe("Ruth 1:16");
    expect(vow.why).toBe("Ruth doesn’t just stay with Naomi; she takes Naomi’s people and Naomi’s God as her own.");

    const field = byQ.get("How did Ruth end up gleaning in Boaz’s field?")!;
    expect(field.options[field.answer]).toBe("She happened to come to the part of the field that belonged to him.");
    expect(field.options).toContain("Naomi sent her there because Boaz was family.");
    expect(field.options).toContain("Boaz invited her after meeting her at the city gate.");
    expect(field.reference).toBe("Ruth 2:3");

    const redeem = byQ.get("Why did the nearer relative turn down the right to redeem?")!;
    expect(redeem.options[redeem.answer]).toBe("He would jeopardize his own inheritance.");
    expect(redeem.options).toContain("He refused to marry a Moabite woman.");
    expect(redeem.options).toContain("He couldn’t afford the price of the land.");
    expect(redeem.reference).toBe("Ruth 4:6");
  });
});


describe("John trivia data", () => {
  it("has 12–15 questions, each with exactly 3 distinct options and a valid answer", () => {
    expect(john.book).toBe("John");
    expect(john.translation).toBe("BSB");
    expect(john.bsbSource).toBe("bsb-john.json");
    expect(john.questions.length).toBeGreaterThanOrEqual(12);
    expect(john.questions.length).toBeLessThanOrEqual(TRIVIA_MAX_QUESTIONS);
    const ids = new Set<string>();
    for (const q of john.questions) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
      expect(new Set(q.options).size).toBe(TRIVIA_OPTION_COUNT);
      expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < TRIVIA_OPTION_COUNT).toBe(true);
      expect(q.why.trim().length).toBeGreaterThan(0);
    }
  });

  it.each(john.questions.map((q) => [q.id, q] as const))("%s proof quote is an exact substring of the BSB verse it cites", (_id, q) => {
    const { chapter, verseStart, verseEnd, quote } = q.proof;
    expect(quote.length).toBeGreaterThan(10);
    expect(bsbVerses(BSB.john, chapter, verseStart, verseEnd)).toContain(quote);
    const ref = verseEnd === verseStart ? `John ${chapter}:${verseStart}` : `John ${chapter}:${verseStart}–${verseEnd}`;
    expect(q.reference).toBe(ref);
    expect(q.chapter).toBe(chapter);
  });

  it("spreads questions across the whole book and spreads the correct answer across positions", () => {
    const chapters = [...new Set(john.questions.map((q) => q.chapter))].sort((a, b) => a - b);
    expect(chapters[0]).toBe(1);
    expect(chapters[chapters.length - 1]).toBe(21);
    expect(chapters.length).toBeGreaterThanOrEqual(12);
    const counts = [0, 0, 0];
    for (const q of john.questions) counts[q.answer] += 1;
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  it("does not skip hard passages in the bread of life discourse or Jesus’ I am claim", () => {
    const refs = new Set(john.questions.map((q) => q.reference));
    expect(refs.has("John 6:53")).toBe(true);
    expect(refs.has("John 8:58")).toBe(true);
  });
});

describe("trivia button placement", () => {
  it("shows on every available book page: Genesis, Exodus, Leviticus, Deuteronomy, Joshua, Ruth, Luke and John", () => {
    expect(triviaSlugs().sort()).toEqual(["1-chronicles","1-corinthians","1-john","1-kings","1-peter","1-samuel","1-thessalonians","1-timothy","2-chronicles","2-corinthians","2-john","2-kings","2-peter","2-samuel","2-thessalonians","2-timothy","3-john","acts","amos","colossians","daniel","deuteronomy","ecclesiastes","ephesians","esther","exodus","ezekiel","ezra","galatians","genesis","habakkuk","haggai","hebrews","hosea","isaiah","james","jeremiah","job","joel","john","jonah","joshua","jude","judges","lamentations","leviticus","luke","malachi","mark","matthew","micah","nahum","nehemiah","numbers","obadiah","philemon","philippians","proverbs","psalms","revelation","romans","ruth","song-of-solomon","titus","zechariah","zephaniah"]);
    expect(hasTrivia("ruth")).toBe(true);
    expect(hasTrivia("john")).toBe(true);
    expect(hasTrivia("genesis")).toBe(true);
    // Books that are not enabled for readers have no quiz yet.
    // 1 Samuel has a quiz set (built to its non-audio Definition of Done) but stays disabled for readers.
    expect(hasTrivia("1-samuel")).toBe(true);
    expect(hasTrivia("numbers")).toBe(true);
    expect(hasTrivia("judges")).toBe(true);
    for (const slug of ["2-samuel", "1-kings"]) expect(hasTrivia(slug)).toBe(true);
    for (const slug of ["romans", "revelation"]) expect(hasTrivia(slug)).toBe(true);
    expect(getRawBookIndex("ruth")).toBeTruthy();
    expect(getRawBookIndex("john")).toBeTruthy();
    expect(getRawBookIndex("genesis")).toBeTruthy();

    const bookPage = src("src/app/book/[slug]/page.tsx");
    expect(bookPage).toContain("{hasTrivia(book.slug) && <TriviaEntry slug={book.slug} />}");
    // Not on the home or app intro screens.
    expect(src("src/app/page.tsx")).not.toContain("TriviaEntry");
    expect(src("src/app/layout.tsx")).not.toContain("TriviaEntry");

    const html = renderToStaticMarkup(createElement(TriviaEntry, { slug: "ruth" }));
    expect(html).toContain('href="/trivia/ruth"');
    expect(html).toContain("Try the Ruth quiz before you read");
    expect(html).toContain("never locked");
    const johnHtml = renderToStaticMarkup(createElement(TriviaEntry, { slug: "john" }));
    expect(johnHtml).toContain('href="/trivia/john"');
    expect(johnHtml).toContain("Try the John quiz before you read");
    expect(johnHtml).toContain("never locked");
    const genesisHtml = renderToStaticMarkup(createElement(TriviaEntry, { slug: "genesis" }));
    expect(genesisHtml).toContain('href="/trivia/genesis"');
    expect(genesisHtml).toContain("Try the Genesis quiz before you read");
    expect(genesisHtml).toContain("never locked");
    expect(renderToStaticMarkup(createElement(TriviaEntry, { slug: "luke" }))).toContain('href="/trivia/luke"');
    expect(renderToStaticMarkup(createElement(TriviaEntry, { slug: "numbers" }))).toContain("href=\"/trivia/numbers\"");
    expect(renderToStaticMarkup(createElement(TriviaEntry, { slug: "judges" }))).toContain("Try the Judges quiz before you read");
    expect(renderToStaticMarkup(createElement(TriviaEntry, { slug: "romans" }))).toContain('href="/trivia/romans"');
  });

  it("labels the attempt before vs after reading", () => {
    expect(triviaEntryLabel("Ruth", 15, {}).kind).toBe("before");
    const after = triviaEntryLabel("Ruth", 15, { before: { score: 6, total: 15, at: 1 } });
    expect(after.kind).toBe("after");
    expect(after.label).toBe("Take the Ruth quiz now that you’ve read it");
    expect(after.locked).toBe("Before reading: 6 of 15. Taken once, now locked.");
    const both = triviaEntryLabel("Ruth", 15, {
      before: { score: 6, total: 15, at: 1 },
      after: { best: { score: 13, total: 15, at: 2 }, last: { score: 11, total: 15, at: 3 }, attempts: 2 },
    });
    expect(both.label).toBe("Retake the Ruth quiz");
    expect(both.detail).toContain("Best after reading: 13 of 15 (2 tries)");
  });

  it("the quiz page starts on an intro with a skip back to the book", () => {
    const html = renderToStaticMarkup(createElement(TriviaQuiz, { set: ruth, challenge: null, bookHref: "/book/ruth" }));
    expect(html).toContain('data-phase="intro"');
    expect(html).toContain("Start the quiz");
    expect(html).toContain('href="/book/ruth"');
    expect(html).toContain("Skip, go to the story");
  });
});

describe("trivia flow", () => {
  it("one pick reveals the answer, verse and why; there is no retry", () => {
    let s = startQuiz(buildPlan(ruth, "before"));
    expect(isRevealed(s)).toBe(false);
    // Cannot move on before answering.
    expect(nextQuestion(s)).toBe(s);

    const q0 = ruth.questions[s.plan[0].q];
    const wrong = [0, 1, 2].find((i) => i !== q0.answer)!;
    s = pickOption(s, wrong);
    expect(isRevealed(s)).toBe(true);
    // A second pick (even the right one) is ignored.
    const again = pickOption(s, q0.answer);
    expect(again).toBe(s);
    expect(again.picks[0]).toBe(wrong);

    const html = renderToStaticMarkup(createElement(TriviaQuestionCard, {
      set: ruth, state: s, kind: "before", headingRef: { current: null }, onPick: () => {}, onNext: () => {},
    }));
    expect(html).toContain("Not quite.");
    expect(html).toContain("Correct answer");
    expect(html).toContain("Your pick");
    expect(html).toContain(`“${q0.proof.quote}”`);
    expect(html).toContain(`${q0.reference} (BSB)`);
    expect(html).toContain("Why:");
    expect((html.match(/aria-disabled="true"/g) ?? []).length).toBe(3);
    expect(html).toContain("Next question");
    expect(html).not.toMatch(/Try again/i);

    // Unanswered question: no reveal, no Next.
    const fresh = renderToStaticMarkup(createElement(TriviaQuestionCard, {
      set: ruth, state: startQuiz(buildPlan(ruth, "before")), kind: "before", headingRef: { current: null }, onPick: () => {}, onNext: () => {},
    }));
    expect(fresh).not.toContain("trivia-reveal\"");
    expect(fresh).not.toContain("Next question");
    expect(fresh).not.toContain("aria-disabled");

    // Wrong answer still advances; score counts only right picks.
    s = nextQuestion(s);
    expect(s.current).toBe(1);
    while (!isFinished(s)) {
      const q = ruth.questions[s.plan[s.current].q];
      s = nextQuestion(pickOption(s, q.answer));
    }
    expect(quizScore(ruth, s)).toBe(ruth.questions.length - 1);
  });

  it("the after-reading retake uses the same questions with question and option order shuffled", () => {
    const before = buildPlan(ruth, "before");
    expect(before.map((p) => p.q)).toEqual(ruth.questions.map((_, i) => i));
    expect(before.every((p) => p.options.join() === "0,1,2")).toBe(true);
    for (const seed of [1, 2, 3, 42, 2026]) {
      const after = buildPlan(ruth, "after", seeded(seed));
      expect([...after.map((p) => p.q)].sort((a, b) => a - b)).toEqual(before.map((p) => p.q));
      expect(after.map((p) => p.q)).not.toEqual(before.map((p) => p.q));
      for (const p of after) expect([...p.options].sort()).toEqual([0, 1, 2]);
      expect(after.some((p) => p.options.join() !== "0,1,2")).toBe(true);
    }
    // Even a degenerate RNG still produces a shuffled retake.
    const stubborn = buildPlan(ruth, "after", () => 0.999999);
    expect(stubborn.map((p) => p.q)).not.toEqual(before.map((p) => p.q));
    expect(stubborn.some((p) => p.options.join() !== "0,1,2")).toBe(true);
    // Scoring follows the authored answer, not the displayed position.
    let s = startQuiz(buildPlan(ruth, "after", seeded(7)));
    while (!isFinished(s)) s = nextQuestion(pickOption(s, ruth.questions[s.plan[s.current].q].answer));
    expect(quizScore(ruth, s)).toBe(ruth.questions.length);
  });

  it("stores attempts in localStorage: first before, then after; the after score shows the before score beside it", () => {
    const store = install();
    expect(nextAttemptKind(readTriviaRecord("ruth"))).toBe("before");
    saveTriviaAttempt("ruth", "before", 6, 15, 100);
    expect(nextAttemptKind(readTriviaRecord("ruth"))).toBe("after");
    const rec = saveTriviaAttempt("ruth", "after", 13, 15, 200);
    expect(JSON.parse(store.getItem(TRIVIA_STORAGE_KEY)!)).toEqual({
      ruth: {
        before: { score: 6, total: 15, at: 100 },
        after: { best: { score: 13, total: 15, at: 200 }, last: { score: 13, total: 15, at: 200 }, attempts: 1 },
      },
    });
    expect(isProgressKey(TRIVIA_STORAGE_KEY)).toBe(true);
    const html = renderToStaticMarkup(createElement(TriviaResults, {
      set: ruth, kind: "after", score: 13, record: rec, challenge: null, bookHref: "/book/ruth", headingRef: { current: null }, onRetake: () => {},
    }));
    expect(html).toContain("You scored 13 of 15");
    expect(html).toMatch(/Before reading<\/span><span class="trivia-compare-score">6 <span>of 15/);
    expect(html).toMatch(/Best after reading<\/span><span class="trivia-compare-score">13 <span>of 15/);
    expect(html).toContain("Send your score to a friend");
  });
});

describe("before quiz locks, after quiz retakes, best score", () => {
  it("the before-reading quiz can be taken only once and then shows the locked score instead of a start button", () => {
    const store = install();
    expect(isBeforeLocked(readTriviaRecord("ruth"))).toBe(false);
    saveTriviaAttempt("ruth", "before", 5, 15, 100);
    expect(isBeforeLocked(readTriviaRecord("ruth"))).toBe(true);
    // A second before attempt is ignored: the first score is kept.
    saveTriviaAttempt("ruth", "before", 14, 15, 200);
    expect(readTriviaRecord("ruth").before).toEqual({ score: 5, total: 15, at: 100 });
    expect(JSON.parse(store.getItem(TRIVIA_STORAGE_KEY)!).ruth.before.score).toBe(5);
    expect(nextAttemptKind(readTriviaRecord("ruth"))).toBe("after");

    const rec = readTriviaRecord("ruth");
    const intro = renderToStaticMarkup(createElement(TriviaIntro, {
      set: ruth, kind: "after", challenge: null, record: rec, bookHref: "/book/ruth", headingRef: { current: null },
      onStart: () => {}, onStartAfter: () => {},
    }));
    expect(intro).toContain("Before reading: 5 of 15. Taken once, now locked.");
    expect(intro).toContain("Start the after-reading quiz");
    expect(intro).not.toContain(">Start the quiz<");
    expect(intro).not.toContain("Take it as your after-reading quiz");

    // Going straight to the after quiz also locks the before quiz (it would mean nothing after reading).
    expect(isBeforeLocked(recordAttempt({}, "after", 9, 15, 1))).toBe(true);
    expect(recordAttempt(recordAttempt({}, "after", 9, 15, 1), "before", 3, 15, 2).before).toBeUndefined();
    // The guard lives in the component too.
    expect(src("src/components/trivia/TriviaQuiz.tsx")).toContain('requested === "before" && isBeforeLocked(readTriviaRecord(set.slug)) ? "after" : requested');
    // Same logic for every book: keyed by slug.
    expect(recordAttempt(undefined, "before", 1, 12, 1)).toEqual({ before: { score: 1, total: 12, at: 1 } });
  });

  it("the after-reading quiz retakes without limit and reshuffles every attempt", () => {
    const orders = new Set<string>();
    let rec = recordAttempt({ before: { score: 4, total: 15, at: 1 } }, "after", 8, 15, 2);
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const plan = buildPlan(ruth, nextAttemptKind(rec), seeded(100 + attempt));
      expect([...plan.map((p) => p.q)].sort((a, b) => a - b)).toEqual(ruth.questions.map((_, i) => i));
      orders.add(plan.map((p) => `${p.q}:${p.options.join("")}`).join("|"));
      rec = recordAttempt(rec, "after", 7 + attempt, 15, 10 + attempt);
    }
    expect(orders.size).toBe(6);
    expect(rec.after!.attempts).toBe(7);
    expect(rec.before).toEqual({ score: 4, total: 15, at: 1 });
  });

  it("keeps the best after-reading score and shows it beside the before score", () => {
    install();
    saveTriviaAttempt("ruth", "before", 6, 15, 1);
    saveTriviaAttempt("ruth", "after", 10, 15, 2);
    saveTriviaAttempt("ruth", "after", 14, 15, 3);
    const rec = saveTriviaAttempt("ruth", "after", 12, 15, 4);
    expect(rec.after).toEqual({ best: { score: 14, total: 15, at: 3 }, last: { score: 12, total: 15, at: 4 }, attempts: 3 });
    const html = renderToStaticMarkup(createElement(TriviaResults, {
      set: ruth, kind: "after", score: 12, record: rec, challenge: null, bookHref: "/book/ruth", headingRef: { current: null }, onRetake: () => {},
    }));
    expect(html).toContain("You scored 12 of 15");
    expect(html).toMatch(/Before reading<\/span><span class="trivia-compare-score">6 <span>of 15/);
    expect(html).toMatch(/Best after reading<\/span><span class="trivia-compare-score">14 <span>of 15/);
    expect(html).toContain("This try: 12 of 15. After-reading tries so far: 3.");
    expect(html).not.toContain("A new best");
    expect(html).toContain("Retake, reshuffled");
    // Sharing sends the best after-reading score.
    expect(html).toContain("Send your best after-reading score (14 of 15).");
    // A new best is announced.
    const best = recordAttempt(rec, "after", 15, 15, 5);
    const html2 = renderToStaticMarkup(createElement(TriviaResults, {
      set: ruth, kind: "after", score: 15, record: best, challenge: null, bookHref: "/book/ruth", headingRef: { current: null }, onRetake: () => {},
    }));
    expect(html2).toContain("A new best.");
    // Before results: locked note, no retake.
    const beforeHtml = renderToStaticMarkup(createElement(TriviaResults, {
      set: ruth, kind: "before", score: 6, record: { before: { score: 6, total: 15, at: 1 } }, challenge: null, bookHref: "/book/ruth", headingRef: { current: null }, onRetake: () => {},
    }));
    expect(beforeHtml).toContain("this quiz is now locked");
    expect(beforeHtml).not.toContain("Retake");
  });
});

describe("challenge a friend", () => {
  it("the share link round-trips the self-reported score and opens the same Ruth quiz", () => {
    const total = ruth.questions.length;
    const url = challengeUrl("https://example.test/", "ruth", 11, total);
    expect(url).toBe(`https://example.test/trivia/ruth?challenge=11-${total}`);
    expect(challengePath("ruth", 11, total)).toBe(`/trivia/ruth?challenge=11-${total}`);
    expect(challengeFromUrl(url, total)).toEqual({ score: 11, total });
    for (let score = 0; score <= total; score += 1) {
      expect(challengeFromUrl(challengeUrl("http://localhost:3000", "ruth", score, total), total)).toEqual({ score, total });
    }
    expect(parseChallenge(`${total + 1}-${total}`, total)).toBeNull();
    expect(parseChallenge("5-12", total)).toBeNull();
    expect(parseChallenge("abc", total)).toBeNull();
    expect(parseChallenge(undefined, total)).toBeNull();
    expect(parseChallenge([`3-${total}`], total)).toEqual({ score: 3, total });

    const page = src("src/app/trivia/[slug]/page.tsx");
    expect(page).toContain("parseChallenge(query[CHALLENGE_PARAM], set.questions.length)");
    expect(page).toContain("notFound()");
  });

  it("the friend's results show both scores and don't overwrite their own before/after", () => {
    install();
    const total = ruth.questions.length;
    const challenge = { score: 11, total };
    const intro = renderToStaticMarkup(createElement(TriviaQuiz, { set: ruth, challenge, bookHref: "/book/ruth" }));
    expect(intro).toContain(`A friend scored 11 of ${total}`);
    expect(intro).toContain('data-attempt="challenge"');
    const rec = saveTriviaAttempt("ruth", "challenge", 9, total, 1, 11);
    expect(rec.before).toBeUndefined();
    expect(nextAttemptKind(readTriviaRecord("ruth"))).toBe("before");
    const html = renderToStaticMarkup(createElement(TriviaResults, {
      set: ruth, kind: "challenge", score: 9, record: rec, challenge, bookHref: "/book/ruth", headingRef: { current: null }, onRetake: () => {},
    }));
    expect(html).toMatch(/Your friend<\/span><span class="trivia-compare-score">11 <span>of 15/);
    expect(html).toMatch(/You<\/span><span class="trivia-compare-score">9 <span>of 15/);
    expect(html).not.toMatch(/leaderboard</i);
  });

  it("shares through the Web Share API with a copy-link fallback", () => {
    const quiz = src("src/components/trivia/TriviaQuiz.tsx");
    expect(quiz).toContain("nav.share({");
    expect(quiz).toContain("nav.clipboard.writeText(url)");
    expect(quiz).toContain('aria-label="Challenge link"');
  });
});

describe("trivia styling", () => {
  it("keeps 44px tap targets and has night-mode colors", () => {
    const css = src("src/app/trivia.css");
    expect(css).toMatch(/\.trivia-btn \{[^}]*min-height: 48px/);
    expect(css).toMatch(/\.trivia-option \{[^}]*min-height: 56px/);
    expect(css).toMatch(/\.trivia-link-btn \{[^}]*min-height: 44px/);
    expect(css).toMatch(/\.trivia-share-link \{[^}]*min-height: 44px/);
    expect(css).toContain('html[data-theme="night"]');
    expect(src("src/app/layout.tsx")).toContain('import "./trivia.css";');
  });
});
