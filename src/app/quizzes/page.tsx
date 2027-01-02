import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeader } from "@/components/SectionHeader";
import { QuizzesWorkspace } from "@/components/quizzes/QuizzesWorkspace";
import { QuizHubScore } from "@/components/quizzes/QuizHubScore";
import { listQuizHubEntries } from "@/lib/quizHub";
import { bookNumberForSlug } from "@/lib/bookSections";
import { PageBack } from "@/components/PageBack";
import "./quizzes.css";

export const metadata: Metadata = {
  title: "Quizzes",
  description: "Optional book quizzes, each with a before-reading quiz and after-reading retakes.",
};

/** /quizzes: live master-detail quiz workspace across all 66 books. */
export default function QuizzesPage() {
  const quizzes = listQuizHubEntries();
  const count = quizzes.length;

  return (
    <>
      {/* Phone & narrow screens (< 1200px): the calm production Quizzes hub (Barry, Dec 21, 2026). */}
      <div className="card prose quiz-hub phone-prod-only quizzes-phone-prod" data-testid="quiz-hub">
        <PageBack selfPath="/quizzes" />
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
          <nav className="quiz-hub-jump" aria-label="Jump to a testament" data-testid="quiz-hub-jump">
            <a href="#quiz-ot" className="quiz-hub-jump-pill">Old Testament</a>
            <a href="#quiz-nt" className="quiz-hub-jump-pill">New Testament</a>
          </nav>
        ) : null}
        {count > 0 ? (
          <ul className="quiz-hub-list" data-testid="quiz-hub-list">
            {quizzes.map((quiz) => {
              const firstNt = quizzes.find((q) => (bookNumberForSlug(q.slug) ?? 0) >= 40)?.slug;
              const anchor = quiz.slug === quizzes[0]?.slug ? "quiz-ot" : quiz.slug === firstNt ? "quiz-nt" : undefined;
              return (
              <li key={quiz.slug} id={anchor} className="card quiz-hub-card" data-testid={`quiz-hub-card-${quiz.slug}`}>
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
              );
            })}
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

      {/* Wide & ultra-wide (>= 1200px): the live master-detail Quizzes workspace. */}
    <div className="card prose quiz-hub ws-page-wrap wide-dash-only quizzes-wide-dash" data-testid="quiz-hub-workspace">
      <PageBack selfPath="/quizzes" />
      <SectionHeader
        as="div"
        title="Quizzes"
        lede={
          count > 0
            ? "Pick any book to play right here with instant Scripture feedback."
            : undefined
        }
      />
      {count > 0 ? (
        <QuizzesWorkspace quizzes={quizzes} />
      ) : (
        <p data-testid="quiz-hub-empty">No book quizzes are ready yet.</p>
      )}
      {count > 0 ? <p className="muted quiz-hub-more">More books’ quizzes are on the way.</p> : null}
      <nav className="quiz-hub-foot" aria-label="More places to go">
        <Link href="/" data-testid="quiz-hub-home">Home</Link>
        <Link href="/timeline" data-testid="quiz-hub-timeline">Timeline</Link>
      </nav>
    </div>
    </>
  );
}
