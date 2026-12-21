"use client";

import { useState } from "react";
import Link from "next/link";
import { QuizHubScore } from "@/components/quizzes/QuizHubScore";
import type { QuizHubEntry } from "@/lib/quizHub";
import { OT_BOOKS } from "@/lib/otBooks";

const OT_SLUGS = new Set(OT_BOOKS.map((b) => b.slug));

function QuizCard({ quiz }: { quiz: QuizHubEntry }) {
  return (
    <li className="card quiz-hub-card" data-testid={`quiz-hub-card-${quiz.slug}`}>
      <h3 className="quiz-hub-book">{quiz.book}</h3>
      <p className="quiz-hub-meta">
        {quiz.questions} {quiz.questions === 1 ? "question" : "questions"}
      </p>
      <QuizHubScore slug={quiz.slug} />
      <div className="quiz-hub-actions">
        <Link href={quiz.href} className="hub-btn secondary quiz-hub-open" data-testid={`quiz-hub-open-${quiz.slug}`}>
          Open quiz
        </Link>
        <Link href={quiz.bookHref} className="hub-link quiz-hub-book-link">
          {quiz.book}
        </Link>
      </div>
    </li>
  );
}

export function QuizzesHubList({ quizzes }: { quizzes: QuizHubEntry[] }) {
  const [filter, setFilter] = useState<"all" | "ot" | "nt">("all");
  const ot = quizzes.filter((q) => OT_SLUGS.has(q.slug));
  const nt = quizzes.filter((q) => !OT_SLUGS.has(q.slug));

  return (
    <>
      <nav className="list-jump-chips b2-sticky-chips" aria-label="Filter quizzes by testament" data-testid="quizzes-jump-chips">
        <button
          type="button"
          className={"list-jump-chip" + (filter === "all" ? " is-active" : "")}
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
        >
          All ({quizzes.length})
        </button>
        <button
          type="button"
          className={"list-jump-chip" + (filter === "ot" ? " is-active" : "")}
          aria-pressed={filter === "ot"}
          onClick={() => setFilter("ot")}
        >
          Old Testament ({ot.length})
        </button>
        <button
          type="button"
          className={"list-jump-chip" + (filter === "nt" ? " is-active" : "")}
          aria-pressed={filter === "nt"}
          onClick={() => setFilter("nt")}
        >
          New Testament ({nt.length})
        </button>
      </nav>

      {filter === "all" ? (
        <div className="quiz-hub-groups" data-testid="quiz-hub-list">
          {ot.length > 0 ? (
            <section className="quiz-hub-group" aria-labelledby="quiz-group-ot">
              <h2 id="quiz-group-ot" className="quiz-hub-group-title">
                Old Testament <span className="quiz-hub-group-count">({ot.length})</span>
              </h2>
              <ul className="quiz-hub-list">
                {ot.map((quiz) => (
                  <QuizCard key={quiz.slug} quiz={quiz} />
                ))}
              </ul>
            </section>
          ) : null}
          {nt.length > 0 ? (
            <section className="quiz-hub-group" aria-labelledby="quiz-group-nt">
              <h2 id="quiz-group-nt" className="quiz-hub-group-title">
                New Testament <span className="quiz-hub-group-count">({nt.length})</span>
              </h2>
              <ul className="quiz-hub-list">
                {nt.map((quiz) => (
                  <QuizCard key={quiz.slug} quiz={quiz} />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : (
        <ul className="quiz-hub-list" data-testid="quiz-hub-list">
          {(filter === "ot" ? ot : nt).map((quiz) => (
            <QuizCard key={quiz.slug} quiz={quiz} />
          ))}
        </ul>
      )}
    </>
  );
}
