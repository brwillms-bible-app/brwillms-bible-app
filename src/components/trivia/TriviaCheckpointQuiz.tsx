"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { TriviaQuestionCard } from "@/components/trivia/TriviaQuiz";
import {
  buildPlan,
  checkpointAsSet,
  isFinished,
  nextQuestion,
  numberWordCapitalized,
  pickOption,
  quizScore,
  readTriviaRecord,
  saveSectionPractice,
  startQuiz,
  type QuizState,
  type TriviaBookRecord,
  type TriviaCheckpoint,
  type TriviaSet,
} from "@/lib/trivia";

type Phase = "intro" | "quiz" | "done";

/**
 * Optional section practice (Genesis: Primeval, Patriarchs, Joseph in Egypt). It runs the after-reading quiz flow
 * unchanged (one pick, answer and why revealed, no retry, reshuffled every time, unlimited retakes), but it has no
 * locked before-quiz and never feeds the book score or Challenge a Friend.
 */
export function TriviaCheckpointQuiz({
  set,
  checkpoint,
  bookHref,
  backHref,
  backLabel,
}: {
  set: TriviaSet;
  checkpoint: TriviaCheckpoint;
  bookHref: string;
  backHref?: string;
  backLabel?: string;
}) {
  const resolvedBackHref = backHref ?? bookHref;
  const resolvedBackLabel = backLabel ?? `Back to ${set.book}`;
  const cpSet = useMemo(() => checkpointAsSet(set, checkpoint), [set, checkpoint]);
  const total = cpSet.questions.length;
  const [record, setRecord] = useState<TriviaBookRecord>({});
  const [phase, setPhase] = useState<Phase>("intro");
  const [state, setState] = useState<QuizState | null>(null);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const eyebrow = `${set.book} · ${checkpoint.title} practice`;
  const sectionRecord = record.sections?.[checkpoint.id];

  useEffect(() => {
    setRecord(readTriviaRecord(set.slug));
  }, [set.slug]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [phase, state?.current]);

  const begin = () => {
    setState(startQuiz(buildPlan(cpSet, "after")));
    setFinalScore(null);
    setPhase("quiz");
  };

  const onNext = () => {
    if (!state) return;
    const next = nextQuestion(state);
    if (isFinished(next)) {
      const score = quizScore(cpSet, next);
      setRecord(saveSectionPractice(set.slug, checkpoint.id, score, total));
      setFinalScore(score);
      setPhase("done");
    }
    setState(next);
  };

  return (
    <div className="trivia" data-testid="trivia-checkpoint" data-section={checkpoint.id} data-phase={phase}>
      {phase === "intro" && (
        <section className="card trivia-card" aria-labelledby="trivia-title">
          <p className="trivia-eyebrow">{eyebrow}</p>
          <h1 id="trivia-title" className="trivia-title" tabIndex={-1} ref={headingRef}>
            {checkpoint.title} practice
          </h1>
          <p className="trivia-lede">
            {numberWordCapitalized(total)} short questions on {set.book} {checkpoint.chapterStart}–{checkpoint.chapterEnd}. This is optional. It is not part of your book score or Challenge a Friend.
          </p>
          <ul className="trivia-rules">
            <li>One pick per question. No second tries; just move on.</li>
            <li>Retake as often as you like. Questions and answers reshuffle each time.</li>
            <li>Reading and your card album are never locked behind this.</li>
          </ul>
          {sectionRecord?.best && (
            <p className="trivia-locked" data-testid="trivia-section-best">
              Best practice score so far: {sectionRecord.best.score} of {sectionRecord.best.total}.
            </p>
          )}
          <div className="trivia-actions">
            <button type="button" className="trivia-btn trivia-btn-primary" onClick={begin} data-testid="trivia-start">
              {sectionRecord?.best ? "Practice again" : "Start practice"}
            </button>
            <Link href={resolvedBackHref} className="trivia-btn trivia-btn-ghost" data-testid="trivia-skip" data-back-link="">
              {resolvedBackLabel}
            </Link>
          </div>
        </section>
      )}
      {phase === "quiz" && state && !isFinished(state) && (
        <TriviaQuestionCard
          set={cpSet}
          state={state}
          kind="after"
          eyebrow={eyebrow}
          headingRef={headingRef}
          onPick={(i) => setState((s) => (s ? pickOption(s, i) : s))}
          onNext={onNext}
        />
      )}
      {phase === "done" && finalScore !== null && (
        <section className="card trivia-card" aria-labelledby="trivia-score" data-testid="trivia-results">
          <p className="trivia-eyebrow">{eyebrow}</p>
          <h1 id="trivia-score" className="trivia-title" tabIndex={-1} ref={headingRef}>
            You scored {finalScore} of {total}
          </h1>
          {sectionRecord?.best && (
            <p className="trivia-lede" data-testid="trivia-section-summary">
              Best practice score so far: {sectionRecord.best.score} of {sectionRecord.best.total}. Practice tries: {sectionRecord.attempts}.
            </p>
          )}
          <p className="trivia-share-note">
            Practice is not part of your book score or Challenge a Friend, so nothing here changes your before and after results.
          </p>
          <div className="trivia-actions">
            <Link href={resolvedBackHref} className="trivia-btn trivia-btn-primary" data-back-link="">
              {resolvedBackLabel}
            </Link>
            <button type="button" className="trivia-btn trivia-btn-ghost" onClick={begin} data-testid="trivia-retake">
              Practice again, reshuffled
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
