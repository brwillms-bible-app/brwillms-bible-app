"use client";

import { useState } from "react";
import Link from "next/link";
import { QuizHubScore } from "@/components/quizzes/QuizHubScore";
import type { QuizHubEntry } from "@/lib/quizHub";
import { OT_BOOKS } from "@/lib/otBooks";

const OT_SLUGS = new Set(OT_BOOKS.map((b) => b.slug));

export function QuizzesHubList({ quizzes }: { quizzes: QuizHubEntry[] }) {
  const [filter, setFilter] = useState<"all" | "ot" | "nt">("all");
  const ot = quizzes.filter((q) => OT_SLUGS.has(q.slug));
  const nt = quizzes.filter((q) => !OT_SLUGS.has(q.slug));
  const visible = filter === "ot" ? ot : filter === "nt" ? nt : quizzes;

  return (
    <>
      <nav className="list-jump-chips" aria-label="Filter quizzes by testament" data-testid="quizzes-jump-chips">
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
      <ul className="quiz-hub-list" data-testid="quiz-hub-list">
        {visible.map((quiz) => (
          <li key={quiz.slug} className="card quiz-hub-card" data-testid={`quiz-hub-card-${quiz.slug}`}>
            <h2 className="quiz-hub-book">{quiz.book}</h2>
            <p className="quiz-hub-meta">
              {quiz.questions} {quiz.questions === 1 ? "question" : "questions"}
            </p>
            <QuizHubScore slug={quiz.slug} />
            <div className="quiz-hub-actions">
              <Link href={quiz.href} className="hub-btn secondary quiz-hub-open" data-testid={`quiz-hub-open-${quiz.slug}`}>
                Open the {quiz.book} quiz
              </Link>
              <Link href={quiz.bookHref} className="hub-link quiz-hub-book-link">
                {quiz.book}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
