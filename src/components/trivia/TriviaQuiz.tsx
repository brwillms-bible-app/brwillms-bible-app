"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  beforeLockedText,
  buildPlan,
  isBeforeLocked,
  challengeUrl,
  isFinished,
  isPickCorrect,
  isRevealed,
  nextAttemptKind,
  nextQuestion,
  pickOption,
  quizScore,
  readTriviaRecord,
  saveTriviaAttempt,
  shareText,
  startQuiz,
  type ChallengeScore,
  type QuizState,
  type TriviaAttemptKind,
  type TriviaBookRecord,
  type TriviaSet,
} from "@/lib/trivia";

type Phase = "intro" | "quiz" | "done";

export function TriviaQuiz({
  set,
  challenge,
  bookHref,
  backHref,
  backLabel,
  introExtra,
}: {
  set: TriviaSet;
  challenge: ChallengeScore | null;
  bookHref: string;
  backHref?: string;
  backLabel?: string;
  /** Optional extra block shown under the intro only (Genesis: finished-section practice). */
  introExtra?: React.ReactNode;
}) {
  const resolvedBackHref = backHref ?? bookHref;
  const resolvedBackLabel = backLabel ?? `Back to ${set.book}`;
  const total = set.questions.length;
  const [record, setRecord] = useState<TriviaBookRecord>({});
  const [kind, setKind] = useState<TriviaAttemptKind>(challenge ? "challenge" : "before");
  const [phase, setPhase] = useState<Phase>("intro");
  const [state, setState] = useState<QuizState | null>(null);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const rec = readTriviaRecord(set.slug);
    setRecord(rec);
    if (!challenge) setKind(nextAttemptKind(rec));
  }, [set.slug, challenge]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [phase, state?.current]);

  const begin = (requested: TriviaAttemptKind) => {
    // The before-reading quiz is one try only; once locked, starting always means an after-reading attempt.
    const as = requested === "before" && isBeforeLocked(readTriviaRecord(set.slug)) ? "after" : requested;
    setKind(as);
    setState(startQuiz(buildPlan(set, as)));
    setFinalScore(null);
    setPhase("quiz");
  };

  const onNext = () => {
    if (!state) return;
    const next = nextQuestion(state);
    if (isFinished(next)) {
      const score = quizScore(set, next);
      setRecord(saveTriviaAttempt(set.slug, kind, score, total, Date.now(), challenge?.score));
      setFinalScore(score);
      setPhase("done");
    }
    setState(next);
  };

  return (
    <div className="trivia" data-testid="trivia" data-attempt={kind} data-phase={phase}>
      {phase === "intro" && (
        <TriviaIntro
          set={set}
          kind={kind}
          challenge={challenge}
          record={record}
          bookHref={bookHref}
          backHref={resolvedBackHref}
          backLabel={resolvedBackLabel}
          headingRef={headingRef}
          onStart={() => begin(kind)}
          onStartAfter={() => begin("after")}
        />
      )}
      {phase === "intro" && introExtra}
      {phase === "quiz" && state && !isFinished(state) && (
        <TriviaQuestionCard
          set={set}
          state={state}
          kind={kind}
          headingRef={headingRef}
          onPick={(i) => setState((s) => (s ? pickOption(s, i) : s))}
          onNext={onNext}
        />
      )}
      {phase === "done" && finalScore !== null && (
        <TriviaResults
          set={set}
          kind={kind}
          score={finalScore}
          record={record}
          challenge={challenge}
          bookHref={bookHref}
          backHref={resolvedBackHref}
          backLabel={resolvedBackLabel}
          headingRef={headingRef}
          onRetake={() => begin("after")}
        />
      )}
    </div>
  );
}

function attemptLabel(kind: TriviaAttemptKind): string {
  if (kind === "after") return "After reading";
  if (kind === "challenge") return "A friend’s challenge";
  return "Before reading";
}

export function TriviaIntro({
  set,
  kind,
  challenge,
  record,
  bookHref,
  backHref,
  backLabel,
  headingRef,
  onStart,
  onStartAfter,
}: {
  set: TriviaSet;
  kind: TriviaAttemptKind;
  challenge: ChallengeScore | null;
  record: TriviaBookRecord;
  bookHref: string;
  backHref?: string;
  backLabel?: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onStart: () => void;
  onStartAfter: () => void;
}) {
  const total = set.questions.length;
  return (
    <section className="card trivia-card" aria-labelledby="trivia-title">
      <p className="trivia-eyebrow">{set.book} quiz · {attemptLabel(kind)}</p>
      <h1 id="trivia-title" className="trivia-title" tabIndex={-1} ref={headingRef}>
        {kind === "challenge"
          ? `A friend scored ${challenge?.score} of ${challenge?.total}`
          : kind === "after"
            ? `What did you take from ${set.book}?`
            : `What do you already know about ${set.book}?`}
      </h1>
      <p className="trivia-lede">
        {kind === "challenge"
          ? `Take the same ${total} questions and see how your score compares.`
          : kind === "after"
            ? `The same ${total} questions, in a new order. Your before-reading score sits next to your best.`
            : `${total} questions. Pick one answer and you’ll see the right one, the verse, and why, straight away.`}
      </p>
      <ul className="trivia-rules">
        <li>One pick per question. No second tries; just move on.</li>
        <li>No pass or fail. Reading and your card album are never locked behind this.</li>
        {kind === "before" && <li>You get one try at the before-reading quiz. After reading, retake it as often as you like.</li>}
        {kind === "after" && <li>Retake as often as you like. Questions and answers reshuffle each time, and your best score is kept.</li>}
      </ul>
      {kind === "after" && (
        <p className="trivia-locked" data-testid="trivia-before-locked">
          <span aria-hidden="true">🔒 </span>
          {beforeLockedText(record) ?? "Before-reading quiz: not taken."}
          {record.after && ` Best after reading so far: ${record.after.best.score} of ${record.after.best.total}.`}
        </p>
      )}
      <div className="trivia-actions">
        <button type="button" className="trivia-btn trivia-btn-primary" onClick={onStart} data-testid="trivia-start">
          {kind === "after" ? (record.after ? "Retake the quiz" : "Start the after-reading quiz") : "Start the quiz"}
        </button>
        <Link href={kind === "before" ? bookHref : (backHref ?? bookHref)} className="trivia-btn trivia-btn-ghost" data-testid="trivia-skip" data-back-link={kind === "before" ? undefined : ""}>
          {kind === "before" ? "Skip, go to the story" : (backLabel ?? `Back to ${set.book}`)}
        </Link>
      </div>
      {kind === "before" && (
        <p className="trivia-aside">
          Already read {set.book}?{" "}
          <button type="button" className="trivia-link-btn" onClick={onStartAfter}>
            Take it as your after-reading quiz
          </button>
        </p>
      )}
    </section>
  );
}

export function TriviaQuestionCard({
  set,
  state,
  kind,
  headingRef,
  onPick,
  onNext,
  eyebrow,
}: {
  set: TriviaSet;
  state: QuizState;
  kind: TriviaAttemptKind;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onPick: (optionIndex: number) => void;
  onNext: () => void;
  /** Replaces the default "{book} quiz · {attempt}" label (section practice). */
  eyebrow?: string;
}) {
  const step = state.current;
  const planned = state.plan[step];
  const q = set.questions[planned.q];
  const revealed = isRevealed(state);
  const picked = state.picks[step];
  const correct = isPickCorrect(set, state, step);
  const isLast = step === state.plan.length - 1;

  return (
    <section className="card trivia-card" aria-labelledby="trivia-q" data-testid="trivia-question" data-question-id={q.id}>
      <div className="trivia-progress-row">
        <span className="trivia-eyebrow">{eyebrow ?? `${set.book} quiz · ${attemptLabel(kind)}`}</span>
        <span className="trivia-count">
          Question {step + 1} of {state.plan.length}
        </span>
      </div>
      <ol className="trivia-progress" aria-hidden="true">
        {state.plan.map((p, i) => (
          <li
            key={p.q}
            className={i < step ? (isPickCorrect(set, state, i) ? "is-right" : "is-missed") : i === step ? "is-current" : ""}
          />
        ))}
      </ol>
      <h1 id="trivia-q" className="trivia-question" tabIndex={-1} ref={headingRef}>
        {q.question}
      </h1>
      <div className="trivia-options" role="group" aria-label="Answers">
        {planned.options.map((optIndex, pos) => {
          const isAnswer = optIndex === q.answer;
          const isPick = optIndex === picked;
          const cls = [
            "trivia-option",
            revealed && isAnswer ? "is-answer" : "",
            revealed && isPick && !isAnswer ? "is-wrong" : "",
            revealed && !isAnswer && !isPick ? "is-dim" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={optIndex}
              type="button"
              className={cls}
              data-option={optIndex}
              aria-disabled={revealed ? "true" : undefined}
              aria-pressed={revealed ? isPick : undefined}
              onClick={() => {
                if (!revealed) onPick(optIndex);
              }}
            >
              <span className="trivia-option-letter" aria-hidden="true">
                {"ABC"[pos]}
              </span>
              <span className="trivia-option-text">{q.options[optIndex]}</span>
              {revealed && isAnswer && <span className="trivia-option-tag">Correct answer</span>}
              {revealed && isPick && !isAnswer && <span className="trivia-option-tag">Your pick</span>}
            </button>
          );
        })}
      </div>
      <div className="trivia-reveal-live" aria-live="polite">
        {revealed && (
          <div className={`trivia-reveal ${correct ? "is-right" : "is-missed"}`} data-testid="trivia-reveal">
            <p className="trivia-verdict">
              {correct ? "Right." : "Not quite."} The answer is: {q.options[q.answer]}
            </p>
            <blockquote className="trivia-verse">
              <p>“{q.proof.quote}”</p>
              <cite>
                {q.reference} (BSB)
              </cite>
            </blockquote>
            <p className="trivia-why">
              <strong>Why:</strong> {q.why}
            </p>
          </div>
        )}
      </div>
      {revealed && (
        <div className="trivia-actions">
          <button type="button" className="trivia-btn trivia-btn-primary" onClick={onNext} data-testid="trivia-next">
            {isLast ? "See your score" : "Next question"}
          </button>
        </div>
      )}
    </section>
  );
}

export function TriviaResults({
  set,
  kind,
  score,
  record,
  challenge,
  bookHref,
  backHref,
  backLabel,
  headingRef,
  onRetake,
}: {
  set: TriviaSet;
  kind: TriviaAttemptKind;
  score: number;
  record: TriviaBookRecord;
  challenge: ChallengeScore | null;
  bookHref: string;
  backHref?: string;
  backLabel?: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onRetake: () => void;
}) {
  const total = set.questions.length;
  const shareScore = kind === "after" ? (record.after?.best.score ?? score) : score;
  const [shareState, setShareState] = useState<"idle" | "shared" | "copied" | "manual">("idle");
  const link = useMemo(
    () => (typeof window === "undefined" ? "" : challengeUrl(window.location.origin, set.slug, shareScore, total)),
    [set.slug, shareScore, total],
  );

  const onShare = async () => {
    const url = challengeUrl(window.location.origin, set.slug, shareScore, total);
    const text = shareText(set.book, shareScore, total);
    const nav = window.navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (typeof nav.share === "function") {
      try {
        await nav.share({ title: `${set.book} quiz · Emmaus`, text, url });
        setShareState("shared");
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
      }
    }
    try {
      await nav.clipboard.writeText(url);
      setShareState("copied");
    } catch {
      setShareState("manual");
    }
  };

  const bestAfter = kind === "after" ? record.after?.best : undefined;
  let compare: { label: string; score: number }[] = [];
  if (kind === "after" && bestAfter) {
    compare = [
      { label: record.before ? "Before reading" : "Before reading (not taken)", score: record.before?.score ?? -1 },
      { label: "Best after reading", score: bestAfter.score },
    ];
  }
  if (kind === "challenge" && challenge) compare = [{ label: "Your friend", score: challenge.score }, { label: "You", score }];
  const isNewBest = kind === "after" && record.after && record.after.attempts > 1 && record.after.best.at === record.after.last.at;

  return (
    <section className="card trivia-card" aria-labelledby="trivia-score" data-testid="trivia-results">
      <p className="trivia-eyebrow">{set.book} quiz · {attemptLabel(kind)}</p>
      <h1 id="trivia-score" className="trivia-title" tabIndex={-1} ref={headingRef}>
        You scored {score} of {total}
      </h1>
      {compare.length === 2 ? (
        <div className="trivia-compare" data-testid="trivia-compare">
          {compare.map((c, i) => (
            <div key={c.label} className={`trivia-compare-cell ${i === 1 ? "is-now" : ""}`}>
              <span className="trivia-compare-label">{c.label}</span>
              <span className="trivia-compare-score">
                {c.score < 0 ? "–" : c.score} <span>of {total}</span>
              </span>
            </div>
          ))}
        </div>
      ) : kind === "before" ? (
        <p className="trivia-lede">Come back after you’ve read {set.book}. The same questions, shuffled, will show what you picked up.</p>
      ) : null}

      {kind === "after" && record.after && (
        <p className="trivia-lede" data-testid="trivia-after-summary">
          {isNewBest ? "A new best. " : ""}This try: {score} of {total}. After-reading tries so far: {record.after.attempts}.
        </p>
      )}
      {kind === "before" && (
        <p className="trivia-locked">
          <span aria-hidden="true">🔒 </span>Your before-reading score is saved and this quiz is now locked. After reading,
          retake it as often as you like.
        </p>
      )}
      <div className="trivia-share">
        <h2 className="trivia-share-title">Challenge a friend</h2>
        <p className="trivia-share-note">
          Send your {kind === "after" ? "best after-reading score" : "score"} ({shareScore} of {total}). Your friend takes the same {set.book} quiz and sees both scores. The score travels in the link
          as you report it; there’s no sign-in and no leaderboard.
        </p>
        <button type="button" className="trivia-btn trivia-btn-rust" onClick={onShare} data-testid="trivia-share">
          Send your score to a friend
        </button>
        <p className="trivia-share-status" aria-live="polite">
          {shareState === "shared" && "Sent."}
          {shareState === "copied" && "Link copied. Paste it into a message."}
          {shareState === "manual" && "Copy this link and send it:"}
        </p>
        {(shareState === "manual" || shareState === "copied") && (
          <input
            className="trivia-share-link"
            readOnly
            value={link}
            aria-label="Challenge link"
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
      </div>

      <div className="trivia-actions">
        <Link href={kind === "before" ? bookHref : (backHref ?? bookHref)} className="trivia-btn trivia-btn-primary" data-back-link={kind === "before" ? undefined : ""}>
          {kind === "before" ? `Start reading ${set.book}` : (backLabel ?? `Back to ${set.book}`)}
        </Link>
        {kind === "after" && (
          <button type="button" className="trivia-btn trivia-btn-ghost" onClick={onRetake} data-testid="trivia-retake">
            Retake, reshuffled
          </button>
        )}
      </div>
    </section>
  );
}
