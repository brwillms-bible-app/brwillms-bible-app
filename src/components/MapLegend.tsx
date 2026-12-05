"use client";

import type { ReactNode } from "react";
import { MapLegendListenButton } from "./MapLegendListenButton";
import { buildMapLegendSpeech, type MapLegendSpeechInput } from "@/lib/mapLegendSpeech";

/** Shared map legend heading with an unobtrusive Listen button. */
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
  const text = buildMapLegendSpeech(speech);
  const Heading = headingLevel;
  return (
    <div className={className} data-testid="map-legend">
      <div className="map-legend-heading">
        <Heading>{title}</Heading>
        <MapLegendListenButton text={text} enabled={Boolean(text)} />
      </div>
      {children}
    </div>
  );
}
