import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeader } from "@/components/SectionHeader";
import { QuizzesHubList } from "@/components/quizzes/QuizzesHubList";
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
        <QuizzesHubList quizzes={quizzes} />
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
