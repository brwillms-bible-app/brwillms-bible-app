"use client";

import Link from "next/link";
import { cardState, scenesForBook, scenesForEvaluatingCard, type CardState } from "@/lib/cards";
import { useLandingProgress } from "@/components/book/landing/useLandingProgress";
import { albumCardHref } from "@/lib/personProfile";
import type { CollectionCard } from "@/lib/cards";

/**
 * The trading card line on a profile: "In your album", or which scene to read to add the card.
 * Learning about a person is never held back; only the card itself is earned.
 */
export function PersonCardStatus({
  slug,
  card,
  name,
  scene,
}: {
  slug: string;
  card?: CollectionCard;
  name: string;
  scene?: { id: string; title: string; built: boolean };
}) {
  const progress = useLandingProgress(slug);
  if (!card) {
    return (
      <p className="person-card-status" data-testid="person-card-status" data-state="none">
        {name} doesn’t have a trading card in this book.
      </p>
    );
  }
  if (!progress.ready) {
    return <p className="person-card-status is-pending" data-testid="person-card-status" data-state="pending" aria-hidden="true">&nbsp;</p>;
  }
  const state: CardState = cardState(card, progress.completedSceneIds, scenesForEvaluatingCard(card, scenesForBook(slug)));
  if (state === "unlocked") {
    return (
      <p className="person-card-status is-earned" data-testid="person-card-status" data-state="earned">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="M3 8.5l3 3 7-7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>
          In your album.{" "}
          <Link href={albumCardHref(card.id)} className="hub-link" data-testid="person-album-link">
            See {name}’s card
          </Link>
        </span>
      </p>
    );
  }
  if (state === "locked" && scene?.built) {
    return (
      <p className="person-card-status" data-testid="person-card-status" data-state="to-earn">
        Read{" "}
        <Link href={`/scene/${scene.id}`} className="hub-link" data-testid="person-card-scene-link">
          {scene.title}
        </Link>{" "}
        to add {name} to your album.
      </p>
    );
  }
  return (
    <p className="person-card-status" data-testid="person-card-status" data-state="coming">
      {name}’s card is coming.
    </p>
  );
}
