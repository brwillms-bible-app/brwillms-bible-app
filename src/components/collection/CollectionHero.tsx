"use client";

import { useId, useState } from "react";
import { SectionHeader } from "@/components/SectionHeader";

export function CollectionHero() {
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  return (
    <SectionHeader
      className={`collection-hero${open ? " is-open" : " is-collapsed"}`}
      testId="collection-hero"
      titleClassName="collection-hero-title"
      title="My Album"
      actions={(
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
      )}
    >
      <div id={bodyId} className="collection-hero-body" hidden={!open}>
        <p className="hub-kicker">Emmaus</p>
        <p data-testid="collection-intro">
          This is your album of the story. Cards appear here as you read — a picture of the
          people and places you have met. You can also explore maps, the whole-Bible timeline,
          portraits, and genealogy paintings here, apart from the reading itself. Reading is
          never locked behind a card.
        </p>
      </div>
    </SectionHeader>
  );
}
