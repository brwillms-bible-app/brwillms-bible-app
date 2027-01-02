"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExpandMark } from "@/components/ExpandMark";
import { QuizHubScore } from "@/components/quizzes/QuizHubScore";
import { bookNumberForSlug } from "@/lib/bookSections";
import type { QuizHubEntry } from "@/lib/quizHub";

/** Phone and tablet Quizzes list: search, Old/New Testament jumps, and testament sections with plus/minus circles. */
export function QuizHubPhoneList({ quizzes }: { quizzes: QuizHubEntry[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () => (q ? quizzes.filter((quiz) => quiz.book.toLowerCase().includes(q)) : quizzes),
    [quizzes, q],
  );
  const ot = shown.filter((quiz) => (bookNumberForSlug(quiz.slug) ?? 0) < 40);
  const nt = shown.filter((quiz) => (bookNumberForSlug(quiz.slug) ?? 0) >= 40);

  const openSection = (id: string) => {
    const el = document.getElementById(id);
    if (el instanceof HTMLDetailsElement) el.open = true;
    el?.scrollIntoView({ block: "start" });
  };

  const section = (id: string, label: string, items: QuizHubEntry[]) => {
    if (items.length === 0) return null;
    return (
      <details key={id + (q ? "-match" : "")} id={id} className="pt-list-group quiz-hub-section" open={q ? true : id === "quiz-ot" ? true : undefined}>
        <summary className="ws-rail-group-title pt-list-summary">
          <span>{label}</span>
          <span className="pt-list-summary-end">
            <span className="ws-rail-count">{items.length}</span>
            <ExpandMark />
          </span>
        </summary>
        <ul className="quiz-hub-list" data-testid={id === "quiz-ot" ? "quiz-hub-list" : undefined}>
          {items.map((quiz) => (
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
              </div>
            </li>
          ))}
        </ul>
      </details>
    );
  };

  return (
    <div className="quiz-hub-finder" data-testid="quiz-hub-finder">
      <label className="sr-only" htmlFor="quiz-hub-search">Search quiz books</label>
      <input
        id="quiz-hub-search"
        type="search"
        className="ws-search-input"
        placeholder="Search books…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        data-testid="quiz-hub-search"
      />
      <nav className="quiz-hub-jump" aria-label="Jump to a testament" data-testid="quiz-hub-jump">
        <button type="button" className="quiz-hub-jump-pill" onClick={() => openSection("quiz-ot")}>Old Testament</button>
        <button type="button" className="quiz-hub-jump-pill" onClick={() => openSection("quiz-nt")}>New Testament</button>
      </nav>
      {shown.length === 0 ? <p className="ws-empty">No books match “{query}”.</p> : null}
      {section("quiz-ot", "Old Testament", ot)}
      {section("quiz-nt", "New Testament", nt)}
    </div>
  );
}
