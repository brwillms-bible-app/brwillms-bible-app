"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgressStore";
import {
  TRIVIA_EVENT,
  checkpointHref,
  finishedCheckpoints,
  numberWord,
  readTriviaRecord,
  type TriviaBookRecord,
  type TriviaSet,
} from "@/lib/trivia";

/**
 * On the quiz screen: practice for sections the reader has already finished. A section still ahead is never listed
 * (no locked items, no syllabus). Renders nothing until at least one section is finished.
 */
export function TriviaSectionPractice({ set }: { set: TriviaSet }) {
  const [completed, setCompleted] = useState<string[]>([]);
  const [record, setRecord] = useState<TriviaBookRecord>({});

  useEffect(() => {
    const sync = () => {
      setCompleted(readCollectionProgress().completedSceneIds);
      setRecord(readTriviaRecord(set.slug));
    };
    sync();
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener(TRIVIA_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener(TRIVIA_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [set.slug]);

  const finished = finishedCheckpoints(set, completed);
  if (finished.length === 0) return null;

  return (
    <section className="card trivia-card trivia-practice" data-testid="trivia-section-practice" aria-labelledby="trivia-practice-title">
      <h2 id="trivia-practice-title" className="trivia-share-title">
        Section practice
      </h2>
      <p className="trivia-share-note">Optional, and not part of your book score or Challenge a Friend.</p>
      <ul className="trivia-practice-list">
        {finished.map((c) => {
          const best = record.sections?.[c.id]?.best;
          return (
            <li key={c.id}>
              <span className="trivia-practice-name">
                {c.title}
                <span className="trivia-practice-meta">
                  {" "}
                  · {numberWord(c.questions.length)} questions{best ? ` · best ${best.score} of ${best.total}` : ""}
                </span>
              </span>
              <Link href={checkpointHref(set.slug, c.id)} className="trivia-btn trivia-btn-ghost" aria-label={`Practice ${c.title}`}>
                Practice
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
