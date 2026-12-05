"use client";

import type { ReactNode } from "react";
import type { MapLegendSpeechInput } from "@/lib/mapLegendSpeech";

/**
 * Shared map legend heading. The browser text-to-speech speaker that used to sit beside the
 * heading was removed (no computer voice in the app). `speech` is kept so callers don't change and
 * so a Roger-recorded legend can be wired back in through MapLegendListenButton later.
 *
 * `showTapNote` defaults to true for interactive maps with tappable pins. Static images such as
 * the Table of Nations pass false, because they have no pins.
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
  return (
    <div className={className} data-testid="map-legend">
      <div className="map-legend-heading">
        <Heading>{title}</Heading>
      </div>
      {showTapNote ? (
        <p className="map-legend-note" data-testid="map-legend-note">
          Tap a pin to learn more about that place.
        </p>
      ) : null}
      {children}
    </div>
  );
}
