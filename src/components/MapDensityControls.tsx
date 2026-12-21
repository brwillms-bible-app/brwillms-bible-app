"use client";

import Link from "next/link";
import type { MapMarker } from "@/components/MapCanvas";
import { ALL_LAYER_ID, layersForPlace, type MapLayer } from "@/lib/mapDensity";

/** Option 4 story-layer / lineage filter chips above a crowded map. */
export function MapLayerChips({
  layers,
  activeId,
  onChange,
  label,
  hint,
}: {
  layers: MapLayer[];
  activeId: string;
  onChange: (id: string) => void;
  label: string;
  hint?: string;
}) {
  const active = layers.find((l) => l.id === activeId) ?? layers[0];
  return (
    <div className="map-layer-chips-wrap">
      <div className="map-layer-chips" role="group" aria-label={label} data-testid="map-layer-chips">
        {layers.map((layer) => {
          const pressed = layer.id === active?.id;
          return (
            <button
              key={layer.id}
              type="button"
              className={`map-layer-chip${pressed ? " is-active" : ""}`}
              aria-pressed={pressed}
              data-testid={`map-layer-chip-${layer.id}`}
              data-count={layer.places.length}
              onClick={() => onChange(layer.id)}
            >
              <span>{layer.label}</span> <span className="map-layer-chip-count">({layer.places.length})</span>
            </button>
          );
        })}
      </div>
      <p className="map-layer-hint muted" data-testid="map-layer-hint" aria-live="polite">
        {hint ??
          (!active || active.id === ALL_LAYER_ID
            ? "Tap any place pill or pin on the map to see its details below the map."
            : `${active.label}: ${active.places.length} places are highlighted; the others fade to tiny dots. Tap any place pill or pin to see its details below the map.`)}
      </p>
    </div>
  );
}

/** Option 4 bottom detail strip under the map for the spotlighted place. */
export function MapSpotlightStrip({
  marker,
  layers,
  onClear,
  testId = "map-spotlight-strip",
}: {
  marker: MapMarker | null;
  layers: MapLayer[] | null;
  onClear: () => void;
  testId?: string;
}) {
  if (!marker) return null;
  const era = layersForPlace(layers, marker.name);
  const scene = marker.scenes?.find((s) => s.id);
  const refMatch = /\(([^()]*\d+:?[^()]*)\)\s*\.?\s*$/.exec(marker.note ?? "");
  const meta = [...era, refMatch ? refMatch[1].trim() : ""].filter(Boolean).join(" · ");
  return (
    <div className="map-spotlight-strip" data-testid={testId} data-place={marker.name} role="region" aria-label={`${marker.name} details`} aria-live="polite">
      <span className="map-spotlight-dot" aria-hidden="true" />
      <div className="map-spotlight-text">
        <strong className="map-spotlight-name">{marker.name}</strong>
        {meta ? <span className="map-spotlight-meta">{meta}</span> : null}
        {marker.note ? <span className="map-spotlight-note">{marker.note}</span> : null}
        {scene ? (
          <Link href={`/scene/${scene.id}`} className="map-spotlight-link" data-testid="map-spotlight-scene-link">
            Read {scene.title} <span aria-hidden="true">→</span>
          </Link>
        ) : null}
      </div>
      <button type="button" className="map-spotlight-close" onClick={onClear} aria-label={`Clear ${marker.name} spotlight`}>
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
