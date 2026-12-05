"use client";

import { Suspense, useMemo, useState } from "react";
import type { BookSceneEntry, CastPerson } from "@/lib/books";
import {
  cardState,
  characterCardsForJourney,
  sceneForCard,
  type CollectionCard,
} from "@/lib/cards";
import { TradingCard } from "@/components/collection/TradingCard";
import { useCollectionProgress } from "@/components/collection/useCollectionProgress";
import Link from "next/link";

function personCard(person: CastPerson, cards: CollectionCard[]): CollectionCard | undefined {
  return cards.find((card) => card.characterId === person.id);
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
  const [filter, setFilter] = useState<string>("");
  const { completedSceneIds, ready } = useCollectionProgress(bookId);
  const cards = useMemo(() => characterCardsForJourney(bookId), [bookId]);
  const sceneById = useMemo(() => new Map(scenes.map((s) => [s.id, s])), [scenes]);

  const visiblePeople = people.filter((person) => (filter ? person.sceneIds.includes(filter) : true));

  const setFilterAndHighlight = (id: string) => {
    setFilter(id);
    if (!id) onHighlightScenes?.([]);
    else onHighlightScenes?.([id]);
  };

  return (
    <section id={embedded ? undefined : "hub-cast"} className="hub-section collection-cast" aria-labelledby="hub-cast-heading" data-testid="journey-characters" data-book={bookId}>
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
      <div className="cast-filter">
        <label className="cast-select-label" htmlFor="cast-scene-filter">
          Filter by scene
          <select
            id="cast-scene-filter"
            value={filter}
            onChange={(e) => setFilterAndHighlight(e.target.value)}
          >
            <option value="">Whole book</option>
            {scenes.map((scene) => (
              <option key={scene.id} value={scene.id}>
                {scene.order}. {scene.title}
                {scene.status === "coming-soon" ? " (coming soon)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!ready ? (
        <p className="muted">Loading cards…</p>
      ) : cards.length === 0 ? (
        <p className="muted" data-testid="journey-characters-empty">No characters for this book yet.</p>
      ) : visiblePeople.length === 0 ? (
        <p className="muted">No one in the roster is listed for that scene yet.</p>
      ) : (
        <ul className="cast-card-grid">
          {(!filter || filter === "creation-light") &&
            (() => {
              const narrator = cards.find((card) => card.characterId === "narrator");
              if (!narrator) return null;
              const state = cardState(narrator, completedSceneIds, scenes);
              const scene = sceneForCard(narrator, scenes);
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
          {visiblePeople.map((person) => {
            const card = personCard(person, cards);
            if (!card) return null;
            const state = cardState(card, completedSceneIds, scenes);
            const scene = sceneForCard(card, scenes) ?? sceneById.get(person.sceneIds[0] ?? "");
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
    <Suspense fallback={<section className="hub-section" aria-labelledby="hub-cast-heading"><h2 id="hub-cast-heading">Who&apos;s in this book</h2><p className="muted">Loading cards…</p></section>}>
      <CastTradingInner {...props} />
    </Suspense>
  );
}
