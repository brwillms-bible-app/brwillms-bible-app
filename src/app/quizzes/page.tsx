import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeader } from "@/components/SectionHeader";
import { QuizzesWorkspace } from "@/components/quizzes/QuizzesWorkspace";
import { QuizHubPhoneList } from "@/components/quizzes/QuizHubPhoneList";
import { listQuizHubEntries } from "@/lib/quizHub";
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
          <QuizHubPhoneList quizzes={quizzes} />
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
      <PageBack selfPath="/quizzes" floating={false} />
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
