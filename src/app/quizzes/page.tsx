import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeader } from "@/components/SectionHeader";
import { QuizzesWorkspace } from "@/components/quizzes/QuizzesWorkspace";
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
    <div className="card prose quiz-hub ws-page-wrap" data-testid="quiz-hub">
      <PageBack selfPath="/quizzes" />
      <SectionHeader
        as="div"
        title="Quizzes"
        lede={
          count > 0
            ? "Pick any book on the left and play right here—with instant Scripture feedback and saved best scores."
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
  );
}
