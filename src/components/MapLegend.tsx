"use client";

import type { ReactNode } from "react";
import type { MapLegendSpeechInput } from "@/lib/mapLegendSpeech";

/**
 * Shared map legend heading. The browser text-to-speech speaker that used to sit beside the
 * heading was removed (no computer voice in the app). `speech` is kept so callers don't change and
 * so a Roger-recorded legend can be wired back in through MapLegendListenButton later.
 */
export function MapLegend({
  title = "Legend",
  speech,
  children,
  className = "hub-map-legend",
  headingLevel = "h3",
}: {
  title?: string;
  speech: MapLegendSpeechInput;
  children?: ReactNode;
  className?: string;
  headingLevel?: "h3" | "h2" | "p";
}) {
  void speech;
  const Heading = headingLevel;
  return (
    <div className={className} data-testid="map-legend">
      <div className="map-legend-heading">
        <Heading>{title}</Heading>
      </div>
      {children}
    </div>
  );
}
