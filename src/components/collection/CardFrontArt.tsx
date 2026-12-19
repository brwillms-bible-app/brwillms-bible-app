"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import { cardFrontVisual, type CollectionCard } from "@/lib/cards";

/**
 * Card-front art in the realistic film-still style.
 * Drop in a `portrait` (and optional `portraitPosition`) on the card record
 * to replace the "Art coming" placeholder later — same component, same props.
 */
export function CardFrontArt({
  card,
  decorative = true,
}: {
  card: CollectionCard;
  decorative?: boolean;
}) {
  const visual = cardFrontVisual(card);
  if (visual.kind === "photo") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="card-front-photo"
        src={visual.src}
        alt={decorative ? "" : `${card.title} portrait`}
        style={{ objectPosition: visual.objectPosition }}
      />
    );
  }
  return (
    <div className="card-art-coming" aria-hidden={decorative || undefined}>
      <span className="card-art-coming-frame">
        <span className="card-art-coming-label">Art coming</span>
      </span>
    </div>
  );
}

/** Neutral bust used on face-down / locked cards — not a character drawing. */
export function CardSilhouette({ label }: { label?: string }) {
  return (
    <div className="card-silhouette" aria-hidden="true">
      <svg viewBox="0 0 80 100" width="80" height="100" focusable="false">
        <ellipse cx="40" cy="34" rx="16" ry="18" fill="currentColor" />
        <path
          d="M14 96c2-22 12-34 26-34s24 12 26 34"
          fill="currentColor"
        />
      </svg>
      {label ? <span className="card-silhouette-caption">{label}</span> : null}
    </div>
  );
}
