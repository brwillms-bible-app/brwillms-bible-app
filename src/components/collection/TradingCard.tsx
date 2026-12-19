"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { lockedCardAriaLabel, lockedSceneLabel, typeLabel, unlockTarget, type CardState, type CollectionCard } from "@/lib/cards";
import { CardFrontArt, CardSilhouette } from "./CardFrontArt";


/**
 * Small corner badge that tells visitors a card can be flipped (Barry, Dec 18, 2026).
 * Decorative only: the card button already says "Press to flip" / "Press to flip back".
 */
function FlipBadge({ side }: { side: "front" | "back" }) {
  return (
    <span
      className={`trade-card-flip-badge trade-card-flip-badge-${side}`}
      aria-hidden="true"
      title={side === "front" ? "Flip card" : "Flip back"}
      data-testid={`trade-card-flip-icon-${side}`}
    >
      <svg viewBox="0 0 24 24" width="14" height="14" focusable="false" aria-hidden="true">
        <rect x="3.5" y="5" width="9" height="14" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path
          d="M15 7.5c3.2.6 5 2.4 5 4.5s-1.8 3.9-5 4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path d="M16.6 14.2 15 16.5l2.6.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function TradingCard({
  card,
  state,
  sceneTitle,
  sceneHref,
  defaultFlipped = false,
  resetNonce = 0,
  onActivate,
  onComingSoon,
  size = "small",
}: {
  /** Small cards (grids, carousels) show no type label. Full-size cards show it in a band above the art. */
  size?: "small" | "full";
  card: CollectionCard;
  state: CardState;
  sceneTitle?: string;
  sceneHref?: string;
  defaultFlipped?: boolean;
  /** When this value changes, the card returns to its front face. */
  resetNonce?: number;
  onActivate?: () => void;
  onComingSoon?: () => void;
}) {
  const [flipped, setFlipped] = useState(defaultFlipped);
  useEffect(() => {
    setFlipped(false);
  }, [resetNonce]);
  const headingId = useId();
  const canFlip = state === "unlocked";

  const flip = () => {
    if (!canFlip) {
      onActivate?.();
      return;
    }
    setFlipped((v) => !v);
    onActivate?.();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flip();
    }
  };

  const target = unlockTarget(card);
  const frontLabel =
    state === "unlocked"
      ? `${card.title}. ${typeLabel(card.type)} card. Press to flip.`
      : lockedCardAriaLabel(card, target);

  return (
    <div
      className={`trade-card trade-card-${size}${flipped && canFlip ? " is-flipped" : ""}${state !== "unlocked" ? " is-facedown" : ""}`}
      data-testid={`trade-card-${card.id}`}
      data-state={state}
      data-flipped={flipped && canFlip ? "true" : "false"}
    >
      <div className="trade-card-inner">
        <div className="trade-card-face trade-card-front">
          {state === "unlocked" ? (
          <button
            type="button"
            className="trade-card-hit"
            onClick={flip}
            onKeyDown={onKeyDown}
            aria-pressed={canFlip ? flipped : undefined}
            aria-label={frontLabel}
          >
            {state === "unlocked" ? (
              <>
                {size === "full" ? (
                  <span className={`trade-card-band trade-card-type-${card.type}`}>{typeLabel(card.type)}</span>
                ) : null}
                <div className="trade-card-art">
                  <CardFrontArt card={card} />
                </div>
                <FlipBadge side="front" />
                <div className="trade-card-plate">
                  <strong className="trade-card-title" id={headingId}>
                    {card.title}
                  </strong>
                  <span className="trade-card-ref">{card.passageRef}</span>
                </div>
              </>
            ) : null}
          </button>
          ) : target.kind === "route" ? (
            <Link
              href={target.href}
              className="trade-card-hit"
              aria-label={frontLabel}
              data-testid={`locked-card-link-${card.id}`}
            >
              {/* Locked cards never show the portrait, including char-jesus (Barry, 2026-11-21). */}
              {/* Nothing is written on the art: the scene name and hint sit in the plate below (Barry, Dec 4). */}
              <div className="trade-card-art">
                <CardSilhouette />
              </div>
              <div className="trade-card-plate">
                <strong className="trade-card-title">{card.title}</strong>
                <span className="trade-card-locked-scene">{lockedSceneLabel(card)}</span>
                <span className="trade-card-ref trade-card-unlock-hint">
                  <span aria-hidden="true">🔒 </span>
                  Unlock
                </span>
              </div>
            </Link>
          ) : (
            <button
              type="button"
              className="trade-card-hit"
              aria-label={frontLabel}
              data-testid={`coming-soon-card-${card.id}`}
              onClick={() => onComingSoon?.()}
            >
              <div className="trade-card-art">
                <CardSilhouette />
              </div>
              <div className="trade-card-plate">
                <strong className="trade-card-title">{card.title}</strong>
                <span className="trade-card-ref">Coming soon</span>
              </div>
            </button>
          )}
        </div>
        {canFlip && (
          <div className="trade-card-face trade-card-back" aria-hidden={!flipped}>
            <button
              type="button"
              className="trade-card-hit back-hit"
              onClick={flip}
              onKeyDown={onKeyDown}
              aria-label={`${card.title} details. Press to flip back.`}
              tabIndex={flipped ? 0 : -1}
            >
              <span className={`trade-card-type trade-card-type-${card.type}`}>{typeLabel(card.type)}</span>
              <strong className="trade-card-title">{card.title}</strong>
              <p className="trade-card-ref">{card.passageRef}</p>
              <p className="trade-card-blurb">{card.blurb}</p>
              {card.keyMoment && (
                <p className="trade-card-moment">
                  <span className="trade-card-k">Key moment</span>
                  {card.keyMoment}
                </p>
              )}
              {card.reuseNote && (
                <p className="trade-card-moment">
                  <span className="trade-card-k">Across books</span>
                  {card.reuseNote}
                </p>
              )}
            </button>
            <FlipBadge side="back" />
            {sceneHref && (
              <Link
                href={sceneHref}
                className="trade-card-scene-link"
                tabIndex={flipped ? 0 : -1}
              >
                Open {sceneTitle ?? "the scene"}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
