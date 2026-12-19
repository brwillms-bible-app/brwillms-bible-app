"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgressStore";
import {
  TRIVIA_EVENT,
  checkpointEndingAt,
  checkpointHref,
  dismissSectionCard,
  isSectionCardVisible,
  readTriviaRecord,
  sectionCardCopy,
  type TriviaBookRecord,
} from "@/lib/trivia";

/**
 * End-of-section card, shown at the end of the reading on the last scene of a section once the reader has finished it.
 * Non-blocking (not a modal). "Not now" dismisses it for good; the practice stays on the book's quiz screen.
 */
export function TriviaSectionCard({ sceneId }: { sceneId: string }) {
  const ending = checkpointEndingAt(sceneId);
  const [ready, setReady] = useState(false);
  const [finished, setFinished] = useState(false);
  const [record, setRecord] = useState<TriviaBookRecord>({});
  const [dismissedNow, setDismissedNow] = useState(false);
  const slug = ending?.slug;

  useEffect(() => {
    if (!slug) return;
    const sync = () => {
      setFinished(readCollectionProgress().completedSceneIds.includes(sceneId));
      setRecord(readTriviaRecord(slug));
    };
    sync();
    setReady(true);
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener(TRIVIA_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener(TRIVIA_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [slug, sceneId]);

  if (!ending || !ready) return null;
  const { checkpoint } = ending;

  if (dismissedNow) {
    return (
      <p className="sr-only" role="status" data-testid="trivia-section-dismissed">
        Okay. You can find {checkpoint.title} practice later on the quiz screen.
      </p>
    );
  }
  if (!isSectionCardVisible(record, checkpoint.id, finished)) return null;

  const copy = sectionCardCopy(checkpoint);
  return (
    <section
      className="trivia-section-card"
      data-testid="trivia-section-card"
      data-section={checkpoint.id}
      aria-label={copy.label}
    >
      <h2 className="trivia-section-card-title">{copy.title}</h2>
      <p className="trivia-section-card-body">{copy.body}</p>
      <div className="trivia-actions">
        <Link href={checkpointHref(ending.slug, checkpoint.id)} className="trivia-btn trivia-btn-primary" data-testid="trivia-section-practice-btn">
          Practice
        </Link>
        <button
          type="button"
          className="trivia-btn trivia-btn-ghost"
          data-testid="trivia-section-not-now"
          onClick={() => {
            setRecord(dismissSectionCard(ending.slug, checkpoint.id));
            setDismissedNow(true);
          }}
        >
          Not now
        </button>
      </div>
    </section>
  );
}
