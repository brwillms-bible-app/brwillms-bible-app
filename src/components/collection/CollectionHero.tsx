"use client";

import { useId, useState } from "react";

export function CollectionHero() {
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  return (
    <header className={`collection-hero${open ? " is-open" : " is-collapsed"}`} data-testid="collection-hero">
      <div className="collection-hero-bar">
        <h1 className="collection-hero-title">My Album</h1>
        <button
          type="button"
          className="collection-hero-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          data-testid="collection-hero-toggle"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Hide introduction" : "About this album"}
        </button>
      </div>
      <div id={bodyId} className="collection-hero-body" hidden={!open}>
        <p className="hub-kicker">Emmaus</p>
        <p data-testid="collection-intro">
          This is your album of the story. Cards appear here as you read — a picture of the
          people and places you have met. You can also explore maps, the whole-Bible timeline,
          portraits, and genealogy paintings here, apart from the reading itself. Reading is
          never locked behind a card.
        </p>
      </div>
    </header>
  );
}
