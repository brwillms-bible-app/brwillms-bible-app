import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeader } from "@/components/SectionHeader";
import { QuizHubScore } from "@/components/quizzes/QuizHubScore";
import { listQuizHubEntries } from "@/lib/quizHub";
import { PageBack } from "@/components/PageBack";
import "./quizzes.css";

export const metadata: Metadata = {
  title: "Quizzes",
  description: "Optional book quizzes, each with a before-reading quiz and after-reading retakes.",
};

/** /quizzes: a hub of every book quiz that exists, each linking to /trivia/<slug>. */
export default function QuizzesPage() {
  const quizzes = listQuizHubEntries();
  const count = quizzes.length;

  return (
    <div className="card prose quiz-hub" data-testid="quiz-hub">
      <PageBack selfPath="/quizzes" />
      <nav className="hub-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Quizzes</span>
      </nav>
      <SectionHeader
        as="div"
        title="Quizzes"
        lede={
          count > 0
            ? "Optional quizzes on each book. Try one before you read, then again after; retakes reshuffle and keep your best score."
            : undefined
        }
      />
      {count > 0 ? (
        <ul className="quiz-hub-list" data-testid="quiz-hub-list">
          {quizzes.map((quiz) => (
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
      ) : (
        <p data-testid="quiz-hub-empty">No book quizzes are ready yet.</p>
      )}
      {count > 0 ? <p className="muted quiz-hub-more">More books’ quizzes are on the way.</p> : null}
      <nav className="quiz-hub-foot" aria-label="More places to go">
        <Link href="/" data-testid="quiz-hub-home">Home</Link>
        <Link href="/timeline" data-testid="quiz-hub-timeline">Timeline</Link>
      </nav>
    </div>
  );
}
