"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cardsUnlockingOnScene, cardState, type CollectionCard } from "@/lib/cards";
import { cardsForUnlockRevealDemo } from "@/lib/unlockReveal";
import {
  DEMO_SHARE_SAMPLE_TEXT,
  isShareDemo,
  reflectionPromptFor,
  type SavedReflection as SavedReflectionData,
} from "@/lib/reflections";
import { readReflection } from "@/lib/reflectionStorage";
import { deferUntilNarrationIdle } from "@/lib/speech/narrationActivity";
import { useCollectionProgress } from "./useCollectionProgress";
import { UnlockReveal } from "./UnlockReveal";
import { SavedReflection } from "./SavedReflection";
import { CommandmentsSceneNote } from "@/components/commandments/CommandmentsSceneNote";

function SceneCompletionInner({
  sceneId,
  sceneTitle,
  bookId,
}: {
  sceneId: string;
  sceneTitle: string;
  bookId: string;
}) {
  const { completedSceneIds, complete, recordCompletedScenes, ready, revealDemo, demo } = useCollectionProgress(bookId);
  const [revealed, setRevealed] = useState<CollectionCard[] | null>(null);
  const [saved, setSaved] = useState<SavedReflectionData | null>(null);
  const finishing = useRef(false);
  const cancelReveal = useRef<() => void>(() => {});
  const already = completedSceneIds.includes(sceneId);
  const related = useMemo(() => cardsUnlockingOnScene(sceneId, bookId), [sceneId, bookId]);
  const pending = related.filter((card) => cardState(card, completedSceneIds) !== "unlocked");
  const canReflect = Boolean(reflectionPromptFor(sceneId));

  const closeReveal = useCallback(() => {
    setRevealed(null);
  }, []);

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    const newly = complete(sceneId);
    if (newly.length > 0) {
      cancelReveal.current();
      cancelReveal.current = deferUntilNarrationIdle(() => setRevealed(newly));
      return;
    }
    finishing.current = false;
  }, [complete, sceneId]);

  useEffect(() => {
    if (already) finishing.current = true;
  }, [already]);

  useEffect(() => () => cancelReveal.current(), []);

  useEffect(() => {
    setSaved(readReflection(sceneId));
  }, [sceneId]);

  useEffect(() => {
    const onHint = (event: Event) => {
      const id = (event as CustomEvent<{ sceneId?: string }>).detail?.sceneId;
      if (id === sceneId) finish();
    };
    window.addEventListener("pba:scene-may-finish", onHint);
    return () => window.removeEventListener("pba:scene-may-finish", onHint);
  }, [finish, sceneId]);

  useEffect(() => {
    if (!revealDemo.active) return;
    const cards = cardsForUnlockRevealDemo(bookId, sceneId);
    if (cards.length === 0) return;
    recordCompletedScenes([sceneId]);
    setRevealed(cards);
  }, [revealDemo.active, bookId, sceneId, recordCompletedScenes]);

  useEffect(() => {
    if (!isShareDemo(demo) || !canReflect) return;
    setSaved((current) => current ?? { sceneId, text: DEMO_SHARE_SAMPLE_TEXT, updatedAt: 0 });
  }, [demo, canReflect, sceneId]);

  if (!ready) return null;

  return (
    <section className="scene-complete" data-testid="scene-complete">
      {already ? (
        <p className="muted">
          This scene is in your collection.
          {related.length > 0 ? ` ${related.length} card${related.length === 1 ? "" : "s"} earned.` : ""}{" "}
          <a href="/collection" className="scene-complete-album" data-testid="scene-complete-album">View My Album</a>
        </p>
      ) : (
        <>
          <p className="scene-complete-copy">
            When you reach the last verse or the audio ends, or whenever you are ready, you can
            mark this scene finished. Reading is never locked.
          </p>
          <button type="button" className="hub-btn primary" onClick={finish} data-testid="i-finished">
            Finish this scene
          </button>
          {pending.length > 0 && (
            <p className="fineprint">
              Finishing unlocks {pending.length} card{pending.length === 1 ? "" : "s"} for your collection.
            </p>
          )}
        </>
      )}
      <CommandmentsSceneNote sceneId={sceneId} />
      {canReflect && (already || (isShareDemo(demo) && saved)) && (
        <SavedReflection
          sceneId={sceneId}
          saved={saved}
          onChange={setSaved}
          defaultShareOpen={isShareDemo(demo)}
        />
      )}
      {revealed && (
        <UnlockReveal
          cards={revealed}
          sceneTitle={sceneTitle}
          sceneHref={`/scene/${sceneId}`}
          step={revealDemo.step}
          onClose={closeReveal}
        />
      )}
    </section>
  );
}

export function SceneCompletion(props: { sceneId: string; sceneTitle: string; bookId: string }) {
  return (
    <Suspense fallback={null}>
      <SceneCompletionInner {...props} />
    </Suspense>
  );
}
