"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { QuizHubEntry } from "@/lib/quizHub";
import { QuizHubScore } from "@/components/quizzes/QuizHubScore";
import { bookNumberForSlug } from "@/lib/bookSections";
import {
  getTriviaSet,
  isBeforeLocked,
  nextAttemptKind,
  readTriviaRecord,
  saveTriviaAttempt,
  shuffled,
  TRIVIA_MAX_QUESTIONS,
  type TriviaAttemptKind,
  type TriviaQuestion,
  type TriviaSet,
} from "@/lib/trivia";

interface LiveQuestion {
  q: TriviaQuestion;
  optionOrder: number[];
}

function buildDeterministicRun(set: TriviaSet, reshuffle: boolean): LiveQuestion[] {
  const pool = reshuffle ? shuffled(set.questions) : [...set.questions];
  const picked = pool.slice(0, Math.min(TRIVIA_MAX_QUESTIONS, pool.length));
  return picked.map((q) => {
    const idxs = q.options.map((_, i) => i);
    return { q, optionOrder: reshuffle ? shuffled(idxs) : idxs };
  });
}

type QuizFilter = "all" | "ot" | "nt";

export function QuizzesWorkspace({ quizzes }: { quizzes: QuizHubEntry[] }) {
  const defaultSlug = useMemo(() => {
    const gen = quizzes.find((q) => q.slug === "genesis");
    return gen?.slug ?? quizzes[0]?.slug ?? "genesis";
  }, [quizzes]);

  const [activeSlug, setActiveSlug] = useState<string>(defaultSlug);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<QuizFilter>("all");
  const [mobileListOpen, setMobileListOpen] = useState(false);

  const activeSet = useMemo(() => getTriviaSet(activeSlug), [activeSlug]);
  const [kind, setKind] = useState<TriviaAttemptKind>("before");
  const [run, setRun] = useState<LiveQuestion[]>(() => (activeSet ? buildDeterministicRun(activeSet, false) : []));
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [savedScore, setSavedScore] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const bookParam = new URLSearchParams(window.location.search).get("book");
    if (bookParam && quizzes.some((q) => q.slug === bookParam)) {
      setActiveSlug(bookParam);
    }
  }, [quizzes]);

  useEffect(() => {
    const set = getTriviaSet(activeSlug);
    if (!set) return;
    const rec = readTriviaRecord(set.slug);
    const nextKind = nextAttemptKind(rec);
    setKind(nextKind);
    setRun(buildDeterministicRun(set, false));
    setStep(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
    setSavedScore(null);
  }, [activeSlug]);

  const filteredQuizzes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return quizzes.filter((entry) => {
      const num = bookNumberForSlug(entry.slug) ?? 1;
      if (filter === "ot" && num > 39) return false;
      if (filter === "nt" && num <= 39) return false;
      if (!q) return true;
      return entry.book.toLowerCase().includes(q) || entry.slug.includes(q);
    });
  }, [quizzes, query, filter]);

  const activeEntry = useMemo(
    () => quizzes.find((q) => q.slug === activeSlug) ?? quizzes[0],
    [quizzes, activeSlug],
  );

  const currentItem = run[step];
  const total = run.length;

  const selectBook = (slug: string) => {
    setActiveSlug(slug);
    setMobileListOpen(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("book", slug);
      window.history.replaceState(window.history.state, "", url);
    }
  };

  const handlePick = (displayIdx: number) => {
    if (picked !== null || !currentItem) return;
    setPicked(displayIdx);
    const origIdx = currentItem.optionOrder[displayIdx];
    if (origIdx === currentItem.q.answer) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (!activeSet) return;
    if (step + 1 >= total) {
      const attemptKind: TriviaAttemptKind =
        kind === "before" && isBeforeLocked(readTriviaRecord(activeSet.slug)) ? "after" : kind;
      saveTriviaAttempt(activeSet.slug, attemptKind, score, total, Date.now());
      setSavedScore(score);
      setFinished(true);
    } else {
      setStep((s) => s + 1);
      setPicked(null);
    }
  };

  const handleRetake = () => {
    if (!activeSet) return;
    const rec = readTriviaRecord(activeSet.slug);
    setKind(nextAttemptKind(rec));
    setRun(buildDeterministicRun(activeSet, true));
    setStep(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
    setSavedScore(null);
  };

  const nextBook = useMemo(() => {
    const idx = quizzes.findIndex((q) => q.slug === activeSlug);
    if (idx < 0 || quizzes.length < 2) return undefined;
    return quizzes[(idx + 1) % quizzes.length];
  }, [quizzes, activeSlug]);

  const letters = ["A", "B", "C", "D"];
  const pct = Math.round(((step + (picked !== null ? 1 : 0)) / Math.max(total, 1)) * 100);

  return (
    <div className="ws-shell ws-quizzes" data-testid="quizzes-workspace">
      <div className="ws-mobile-picker-bar">
        <button
          type="button"
          className="ws-mobile-picker-btn"
          aria-expanded={mobileListOpen}
          onClick={() => setMobileListOpen((v) => !v)}
          data-testid="quizzes-mobile-picker-toggle"
        >
          <span>
            <strong>{activeEntry ? activeEntry.book : "Choose a book"}</strong>
            <span className="ws-mobile-picker-sub"> · {total} questions</span>
          </span>
          <span aria-hidden="true">{mobileListOpen ? "Close ▲" : "Switch book ▾"}</span>
        </button>
      </div>

      <div className="ws-grid ws-grid-2col">
        <aside
          className={"ws-rail" + (mobileListOpen ? " is-mobile-open" : "")}
          aria-label="Book quizzes"
          data-testid="quizzes-rail"
        >
          <div className="ws-rail-controls">
            <label className="sr-only" htmlFor="quizzes-rail-search">Search book quizzes</label>
            <input
              id="quizzes-rail-search"
              type="search"
              className="ws-search-input"
              placeholder="Search 66 books…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              data-testid="quizzes-search-input"
            />
            <div className="ws-filter-pills" role="group" aria-label="Filter quizzes by Testament" data-testid="quizzes-jump-chips">
              {(
                [
                  ["all", "All (" + quizzes.length + ")"],
                  ["ot", "Old T."],
                  ["nt", "New T."],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={"ws-filter-pill" + (filter === id ? " is-active" : "")}
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <ul className="ws-rail-items ws-quiz-rail-list quiz-hub-list" data-testid="quiz-hub-list">
            {filteredQuizzes.length === 0 ? (
              <li className="ws-empty">No books match “{query}”.</li>
            ) : (
              filteredQuizzes.map((q) => {
                const isActive = q.slug === activeSlug;
                return (
                  <li key={q.slug}>
                    <Link href={q.href} className="sr-only">Open {q.book} quiz page</Link>
                    <button
                      type="button"
                      className={"ws-rail-item ws-quiz-rail-btn" + (isActive ? " is-active" : "")}
                      aria-current={isActive ? "true" : undefined}
                      data-testid={"quiz-hub-card-" + q.slug}
                      onClick={() => selectBook(q.slug)}
                    >
                      <span className="ws-quiz-rail-top">
                        <span className="ws-rail-item-title">{q.book}</span>
                        <span className="ws-rail-count">{q.questions} Qs</span>
                      </span>
                      <span className="ws-quiz-rail-score">
                        <QuizHubScore slug={q.slug} />
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </aside>

        <section className="ws-stage ws-quiz-stage" aria-label="Live book quiz" data-testid="quizzes-live-stage">
          {activeSet && currentItem ? (
            <>
              <div className="ws-stage-bar">
                <div className="ws-stage-heading">
                  <span className="ws-badge">
                    {kind === "before" ? "Before you read" : "After reading"}
                  </span>
                  <h2 className="ws-stage-title">{activeSet.book} Quiz</h2>
                </div>
                <div className="ws-stage-actions">
                  <span className="ws-score-pill" data-testid="quiz-live-score">
                    Score: {score} / {finished ? total : step + (picked !== null ? 1 : 0)}
                  </span>
                  <Link href={"/book/" + activeSet.slug + "?from=quizzes"} className="ws-action-link">
                    Read {activeSet.book} →
                  </Link>
                </div>
              </div>

              {!finished ? (
                <div className="ws-quiz-card" data-testid="quiz-live-runner">
                  <div className="ws-quiz-progress-row">
                    <span className="ws-quiz-step-label">
                      Question {step + 1} of {total}
                    </span>
                    <div className="ws-quiz-progress-track" aria-hidden="true">
                      <div
                        className="ws-quiz-progress-fill"
                        style={{ width: String(pct) + "%" }}
                      />
                    </div>
                  </div>

                  <h3 className="ws-quiz-question" data-testid="quiz-live-question">
                    {currentItem.q.question}
                  </h3>

                  <div className="ws-quiz-options" role="group" aria-label="Answer choices">
                    {currentItem.optionOrder.map((origIdx, displayIdx) => {
                      const text = currentItem.q.options[origIdx];
                      const isPicked = picked === displayIdx;
                      const isRight = origIdx === currentItem.q.answer;
                      let stateClass = "";
                      if (picked !== null) {
                        if (isRight) stateClass = " is-correct";
                        else if (isPicked) stateClass = " is-wrong";
                        else stateClass = " is-muted";
                      }
                      return (
                        <button
                          key={origIdx}
                          type="button"
                          className={"ws-quiz-option" + stateClass}
                          disabled={picked !== null}
                          onClick={() => handlePick(displayIdx)}
                          data-testid={"quiz-option-" + displayIdx}
                        >
                          <span className="ws-quiz-letter" aria-hidden="true">
                            {letters[displayIdx] ?? displayIdx + 1}
                          </span>
                          <span className="ws-quiz-option-text">{text}</span>
                        </button>
                      );
                    })}
                  </div>

                  {picked !== null ? (
                    <div className="ws-quiz-feedback" role="status" data-testid="quiz-live-feedback">
                      <p className="ws-quiz-feedback-verdict">
                        {currentItem.optionOrder[picked] === currentItem.q.answer
                          ? "Correct!"
                          : "Not quite — here is what Scripture says:"}
                      </p>
                      <p className="ws-quiz-feedback-why">{currentItem.q.why}</p>
                      {currentItem.q.proof ? (
                        <p className="ws-quiz-feedback-ref">
                          <strong>Scripture:</strong> {activeSet.book} {currentItem.q.proof.chapter}:{currentItem.q.proof.verseStart}
                          {currentItem.q.proof.verseEnd > currentItem.q.proof.verseStart ? "–" + String(currentItem.q.proof.verseEnd) : ""}
                          {currentItem.q.proof.quote ? <> — “{currentItem.q.proof.quote}”</> : null}
                        </p>
                      ) : null}
                      <div className="ws-quiz-next-row">
                        <button
                          type="button"
                          className="ws-primary-btn"
                          onClick={handleNext}
                          data-testid="quiz-live-next"
                        >
                          {step + 1 >= total ? "See final score →" : "Next question →"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="ws-quiz-hint">
                      Tap an answer to check it right away with its Scripture reference.
                    </p>
                  )}
                  <div className="ws-quiz-session-strip" data-testid="quiz-session-strip">
                    <span>
                      Run score: <strong>{score} / {total}</strong>
                    </span>
                    <div className="ws-quiz-session-links">
                      <Link href={"/book/" + activeSet.slug + "?from=quizzes"} className="ws-inline-mini-link">
                        Read {activeSet.book} →
                      </Link>
                      {nextBook ? (
                        <button
                          type="button"
                          className="ws-inline-mini-btn"
                          onClick={() => selectBook(nextBook.slug)}
                        >
                          Skip to {nextBook.book} →
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="ws-quiz-done" data-testid="quiz-live-done">
                  <p className="ws-eyebrow">Quiz Complete</p>
                  <h3 className="ws-quiz-done-score">
                    You scored {savedScore ?? score} out of {total} on {activeSet.book}
                  </h3>
                  <p className="muted">
                    Your best score is saved on this device. Retakes reshuffle the questions so you can keep growing.
                  </p>
                  <div className="ws-quiz-done-actions">
                    <button type="button" className="ws-primary-btn" onClick={handleRetake}>
                      Retake {activeSet.book} (reshuffled)
                    </button>
                    {nextBook ? (
                      <button
                        type="button"
                        className="ws-secondary-btn"
                        onClick={() => selectBook(nextBook.slug)}
                      >
                        Try {nextBook.book} next →
                      </button>
                    ) : null}
                    <Link href={"/trivia/" + activeSet.slug + "?from=quizzes"} className="ws-action-link">
                      Open standalone quiz page
                    </Link>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="ws-empty">Select any book to start its quiz.</p>
          )}
        </section>
      </div>
    </div>
  );
}
