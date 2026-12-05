"use client";

import { Suspense, useMemo } from "react";
import type { BookSceneEntry, CastPerson } from "@/lib/books";
import {
  cardForCastPerson,
  cardState,
  characterCardsForJourney,
  sceneForCard,
  scenesForEvaluatingCard,
  type CollectionCard,
} from "@/lib/cards";
import { TradingCard } from "@/components/collection/TradingCard";
import { useCollectionProgress } from "@/components/collection/useCollectionProgress";
import Link from "next/link";

function personCard(person: CastPerson, cards: CollectionCard[]): CollectionCard | undefined {
  return cardForCastPerson(person, cards);
}

function CastTradingInner({
  bookId,
  people,
  scenes,
  onHighlightScenes,
  embedded = false,
}: {
  bookId: string;
  people: CastPerson[];
  scenes: BookSceneEntry[];
  onHighlightScenes?: (sceneIds: string[]) => void;
  embedded?: boolean;
}) {
  const { completedSceneIds, ready } = useCollectionProgress(bookId);
  const cards = useMemo(() => characterCardsForJourney(bookId), [bookId]);
  const sceneById = useMemo(() => new Map(scenes.map((s) => [s.id, s])), [scenes]);

  return (
    <section
      id={embedded ? undefined : "hub-cast"}
      className="hub-section collection-cast"
      aria-labelledby="hub-cast-heading"
      data-testid="journey-characters"
      data-book={bookId}
    >
      <div className="discuss-head">
        <h2 id="hub-cast-heading">Who&apos;s in this book</h2>
        <Link href="/collection" className="hub-link">
          My Album
        </Link>
      </div>
      <p className="muted">
        Character trading cards. Tap a card to flip it and read the verse reference, a short
        description, and the key moment. Finish a scene to turn a silhouette into a portrait.
      </p>
      {!ready ? (
        <p className="muted">Loading cards…</p>
      ) : cards.length === 0 ? (
        <p className="muted" data-testid="journey-characters-empty">No characters for this book yet.</p>
      ) : (
        <ul className="cast-card-grid">
          {(() => {
            const narrator = cards.find((card) => card.characterId === "narrator");
            if (!narrator) return null;
            const state = cardState(narrator, completedSceneIds, scenes);
            const scene = sceneForCard(narrator, scenesForEvaluatingCard(narrator, scenes));
            return (
              <li key={narrator.id}>
                <TradingCard
                  card={narrator}
                  state={state}
                  sceneTitle={scene?.title}
                  sceneHref={scene?.status === "built" ? `/scene/${scene.id}` : undefined}
                  onActivate={() => onHighlightScenes?.(scene ? [scene.id] : [])}
                />
              </li>
            );
          })()}
          {people.map((person) => {
            // The narrator card is always shown first (above), so skip a roster entry for it.
            if (person.id === "narrator") return null;
            const card = personCard(person, cards);
            if (!card) return null;
            const state = cardState(card, completedSceneIds, scenes);
            const scene = sceneForCard(card, scenesForEvaluatingCard(card, scenes)) ?? (person.cardId ? undefined : sceneById.get(person.sceneIds[0] ?? ""));
            return (
              <li key={person.id}>
                <TradingCard
                  card={card}
                  state={state}
                  sceneTitle={scene?.title}
                  sceneHref={scene?.status === "built" ? `/scene/${scene.id}` : undefined}
                  onActivate={() => onHighlightScenes?.(person.sceneIds)}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function CastList(props: {
  bookId: string;
  people: CastPerson[];
  scenes: BookSceneEntry[];
  onHighlightScenes?: (sceneIds: string[]) => void;
  embedded?: boolean;
}) {
  return (
    <Suspense
      fallback={
        <section className="hub-section" aria-labelledby="hub-cast-heading">
          <h2 id="hub-cast-heading">Who&apos;s in this book</h2>
          <p className="muted">Loading cards…</p>
        </section>
      }
    >
      <CastTradingInner {...props} />
    </Suspense>
  );
}
