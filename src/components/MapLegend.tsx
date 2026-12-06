"use client";

import { useState, type ReactNode } from "react";
import type { MapLegendSpeechInput } from "@/lib/mapLegendSpeech";

/**
 * Shared map legend heading. Starts collapsed so the map is visible first; tapping
 * the heading opens or closes the key, notes, and pin-tap hint. The open state is
 * not saved, so a fresh load never reopens it. The browser text-to-speech speaker
 * that used to sit beside the heading was removed (no computer voice in the app).
 * `speech` is kept so callers don't change and so a Roger-recorded legend can be
 * wired back in through MapLegendListenButton later.
 *
 * `showTapNote` defaults to true for interactive maps with tappable pins. Static
 * images such as the Table of Nations pass false, because they have no pins.
 */
export function MapLegend({
  title = "Legend",
  speech,
  children,
  className = "hub-map-legend",
  headingLevel = "h3",
  showTapNote = true,
}: {
  title?: string;
  speech: MapLegendSpeechInput;
  children?: ReactNode;
  className?: string;
  headingLevel?: "h3" | "h2" | "p";
  showTapNote?: boolean;
}) {
  void speech;
  const Heading = headingLevel;
  const [open, setOpen] = useState(false);

  return (
    <details
      className={className}
      data-testid="map-legend"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary
        className="map-legend-toggle"
        aria-expanded={open}
        data-testid="map-legend-toggle"
      >
        <span className="map-legend-chevron" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="14" height="14" focusable="false">
            <path
              d="M5 3.5 L11 8 L5 12.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <Heading className="map-legend-title">{title}</Heading>
      </summary>
      <div className="map-legend-body" data-testid="map-legend-body">
        {showTapNote ? (
          <p className="map-legend-note" data-testid="map-legend-note">
            Tap a pin to learn more about that place.
          </p>
        ) : null}
        {children}
      </div>
    </details>
  );
}
