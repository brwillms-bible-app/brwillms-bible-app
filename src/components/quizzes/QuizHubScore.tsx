"use client";

import { useEffect, useState } from "react";
import { quizHubScoreLine } from "@/lib/quizHub";
import { TRIVIA_EVENT, TRIVIA_STORAGE_KEY, readTriviaRecord } from "@/lib/trivia";

/** The reader's results for one quiz on this device. Renders nothing until storage has been read (no flash). */
export function QuizHubScore({ slug }: { slug: string }) {
  const [line, setLine] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setLine(quizHubScoreLine(readTriviaRecord(slug)));
    sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === TRIVIA_STORAGE_KEY) sync();
    };
    window.addEventListener(TRIVIA_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(TRIVIA_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [slug]);

  return (
    <span className="quiz-hub-score" data-testid={`quiz-hub-score-${slug}`} data-ready={line !== null ? "true" : "false"}>
      {line ?? ""}
    </span>
  );
}
