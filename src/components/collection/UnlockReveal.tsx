"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CollectionCard } from "@/lib/cards";
import {
  UNLOCK_REVEAL_SAFETY_MS,
  UNLOCK_REVEAL_STEP_AT_MS,
  trapTabKey,
  unlockRevealAnnouncement,
  type UnlockRevealStep,
} from "@/lib/unlockReveal";
import { TradingCard } from "./TradingCard";
import { persistUnlockedCards } from "@/lib/collectionProgress";

const SPARK_COUNT = 14;

function WaxSeal() {
  return (
    <svg className="unlock-seal-svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="30" fill="#7a3a20" />
      <circle cx="32" cy="32" r="26" fill="#a5502e" />
      <circle cx="32" cy="32" r="23.5" fill="none" stroke="#c9a24a" strokeWidth="1.75" />
      <circle cx="32" cy="32" r="18" fill="none" stroke="#e6c36a" strokeWidth="1" />
      <path
        fill="#f2e2c1"
        d="M32 16l3.2 9.2H45l-7.6 5.6 2.9 9.2L32 34.8l-8.3 5.2 2.9-9.2L19 25.2h9.8z"
      />
    </svg>
  );
}

function revealMode(frozenStep: UnlockRevealStep | null | undefined): "animated" | "reduced" | "frozen" {
  if (frozenStep) return "frozen";
  if (typeof window === "undefined") return "reduced";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "reduced";
  return "animated";
}

export function UnlockReveal({
  cards,
  sceneTitle,
  sceneHref,
  onClose,
  step: frozenStep = null,
}: {
  cards: CollectionCard[];
  sceneTitle?: string;
  sceneHref?: string;
  onClose: () => void;
  /** When set (e.g. ?demo=reveal&step=card), freeze the overlay at that step. */
  step?: UnlockRevealStep | null;
}) {
  const titleId = useId();
  const announceId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [mode] = useState(() => revealMode(frozenStep));
  const [step, setStep] = useState<UnlockRevealStep>(frozenStep ?? (mode === "animated" ? "burst" : "added"));
  const announcement = unlockRevealAnnouncement(cards);
  // Portal to <body>: in the Meet Jesus rail the scene-complete section sits inside the closed
  // "More from this scene" <details>, which hid this dialog while its scroll lock still froze the page
  // after the narration ended (Barry, Dec 20, 2026). Rendering on <body> keeps it visible and dismissible.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const persistAndClose = useCallback(() => {
    persistUnlockedCards(cards);
    onClose();
  }, [cards, onClose]);

  useEffect(() => {
    if (frozenStep) {
      setStep(frozenStep);
      return;
    }
    if (mode !== "animated") {
      setStep("added");
      return;
    }
    const tCard = window.setTimeout(() => setStep("card"), UNLOCK_REVEAL_STEP_AT_MS.card);
    const tAdded = window.setTimeout(() => setStep("added"), UNLOCK_REVEAL_STEP_AT_MS.added);
    const tSafe = window.setTimeout(() => setStep("added"), UNLOCK_REVEAL_SAFETY_MS);
    return () => {
      window.clearTimeout(tCard);
      window.clearTimeout(tAdded);
      window.clearTimeout(tSafe);
    };
  }, [frozenStep, mode]);

  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        persistAndClose();
        return;
      }
      trapTabKey(event, panelRef.current);
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previousFocus.current?.focus?.();
    };
  }, [persistAndClose]);

  if (cards.length === 0 || !mounted) return null;

  const heading = cards.length === 1 ? "1 card earned" : `${cards.length} cards earned`;
  const className = [
    "unlock-reveal",
    mode === "animated" ? "is-animated" : "",
    mode === "reduced" ? "is-reduced" : "",
    mode === "frozen" ? "is-frozen" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return createPortal(
    <div
      className={className}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={announceId}
      data-testid="unlock-reveal"
      data-step={step}
      data-mode={mode}
      onClick={(event) => {
        if (event.target === event.currentTarget) persistAndClose();
      }}
    >
      <div className="unlock-reveal-burst" aria-hidden="true">
        <div className="unlock-reveal-glow" />
        <div className="unlock-reveal-rays" />
        <div className="unlock-sparks">
          {Array.from({ length: SPARK_COUNT }, (_, i) => (
            <span
              key={i}
              className="unlock-spark"
              style={
                {
                  "--spark-i": String(i),
                  "--spark-angle": `${(360 / SPARK_COUNT) * i}deg`,
                  "--spark-delay": `${(i % 7) * 0.08}s`,
                  "--spark-dist": `${28 + (i % 5) * 8}%`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <div className="unlock-reveal-panel" ref={panelRef} tabIndex={-1}>
        <button
          type="button"
          className="unlock-reveal-close"
          ref={closeRef}
          onClick={persistAndClose}
          aria-label="Close"
          data-testid="unlock-reveal-close"
        >
          <span aria-hidden="true">{"\u00d7"}</span>
        </button>

        <p className="unlock-reveal-banner unlock-kicker" data-testid="unlock-reveal-banner">
          Added to your collection
        </p>
        <h2 id={titleId} className="unlock-reveal-heading">
          {heading}
        </h2>

        <ul className="unlock-reveal-row" data-count={cards.length}>
          {cards.map((card, index) => (
            <li key={card.id} className="unlock-reveal-card" style={{ "--card-i": String(index) } as React.CSSProperties}>
              <TradingCard
                card={card}
                state="unlocked"
                size="full"
                sceneTitle={sceneTitle}
                sceneHref={sceneHref}
                defaultFlipped={false}
              />
            </li>
          ))}
        </ul>

        <div className="unlock-reveal-actions">
          <Link
            href="/collection"
            className="hub-btn primary"
            data-testid="unlock-view-collection"
            onClick={() => persistUnlockedCards(cards)}
          >
            View My Album
          </Link>
          <button type="button" className="hub-btn secondary" onClick={persistAndClose} data-testid="unlock-continue">
            Done
          </button>
        </div>
      </div>

      <div id={announceId} className="sr-only" aria-live="polite" aria-atomic="true" data-testid="unlock-reveal-live">
        {announcement}
      </div>
    </div>,
    document.body,
  );
}
