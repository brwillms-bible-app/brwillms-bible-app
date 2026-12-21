"use client";

import { useMemo, useState } from "react";
import { GENESIS_10_REGIONS } from "@/lib/scenes/genesisExtras";
import { maps } from "@/lib/content";
import { markersWithScenes } from "@/lib/placeScenes";
import { selectMapPlaces } from "@/lib/mapPoints";
import type { MapArea } from "@/lib/mapAreas";
import { LazyMapCanvas as MapCanvas } from "@/components/LazyMapCanvas";
import { MapLegend } from "@/components/MapLegend";
import { MapLayerChips, MapSpotlightStrip } from "@/components/MapDensityControls";
import { ALL_LAYER_ID, nationsLayers } from "@/lib/mapDensity";

const NATIONS_MAP_ID = "table-of-nations";

/** The pin data tags each place with its family, e.g. "Javan (Japheth)". On the map the family is the shading, so names stay plain. */
const plainName = (name: string) => name.replace(/\s*\((Japheth|Ham|Shem)\)$/, "");

/**
 * Genesis 10 regions of Shem, Ham, and Japheth, in the map-panel card style: one interactive map
 * with the three family lands shaded softly and every place a tappable pin. The old painted
 * map stays only as the offline fallback when the map tiles cannot load.
 */
export function NationsMap({ bookSlug = "genesis" }: { bookSlug?: string }) {
  const map = maps[NATIONS_MAP_ID];
  const areas = useMemo<MapArea[]>(
    () =>
      GENESIS_10_REGIONS.map((region) => ({
        id: region.son.toLowerCase(),
        name: region.son,
        color: region.color,
        outline: region.outline,
        labelAt: region.labelAt,
      })),
    [],
  );
  const markers = useMemo(() => {
    if (!map) return [];
    // 2-3 points max (map place standard): only the focus places get pins; the shaded family
    // lands and the legend still show where every family spread.
    const plain = selectMapPlaces(map.places, { focus: map.focusPlaces }).map((place) => ({ ...place, name: plainName(place.name) }));
    return markersWithScenes(plain, bookSlug);
  }, [map, bookSlug]);
  // Option 4: All · Shem · Ham · Japheth chips, quiet micro-dots, and a tapped place spotlight.
  const layers = useMemo(
    () =>
      map
        ? nationsLayers(map.places.map((place) => place.name)).map((layer) => ({
            ...layer,
            places: layer.places.map((name) => plainName(name)),
          }))
        : [],
    [map],
  );
  const [layerId, setLayerId] = useState<string>(ALL_LAYER_ID);
  const [spotlight, setSpotlight] = useState<string | null>(null);
  const activeLayer = layers.find((layer) => layer.id === layerId);
  const spotlightMarker = spotlight ? markers.find((marker) => marker.name === spotlight) ?? null : null;
  const spotlightLineage = spotlight
    ? layers.find((layer) => layer.id !== ALL_LAYER_ID && layer.places.includes(spotlight))?.label
    : undefined;

  // Same 2–3 visible names as other maps: the focus places, capped by selectMapPlaces.
  const pillPlaces = useMemo(
    () => (map ? selectMapPlaces(map.places, { focus: map.focusPlaces }).map((place) => plainName(place.name)) : []),
    [map],
  );

  return (
    <section className="card map nations-map" data-testid="nations-map" aria-labelledby="nations-map-heading">
      <h3 id="nations-map-heading">🗺️ Where Noah&apos;s families spread</h3>
      {layers.length > 1 ? (
        <MapLayerChips layers={layers} activeId={layerId} onChange={setLayerId} label="Filter by family" />
      ) : null}
      {map ? (
        <MapCanvas
          markers={markers}
          areas={areas}
          pillPlaces={pillPlaces}
          density={{
          layerPlaces: activeLayer && activeLayer.id !== ALL_LAYER_ID ? activeLayer.places : null,
          spotlight,
          onSpotlight: setSpotlight,
        }}
        crowded
          center={map.center}
          zoom={map.zoom}
          height={380}
          label="Map: the lands of Japheth to the north, Ham to the south and west, and Shem to the east"
          fallback={
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="nations-map-img"
              src="/art/table-of-nations.svg"
              alt="Map of the lands of Japheth to the north, Ham to the south and west, and Shem to the east"
            />
          }
        />
      ) : null}
      <MapSpotlightStrip
        marker={
          spotlightMarker
            ? {
                ...spotlightMarker,
                note: [spotlightLineage ? `${spotlightLineage}'s family` : "", spotlightMarker.note]
                  .filter(Boolean)
                  .join(" · "),
              }
            : null
        }
        layers={null}
        onClear={() => setSpotlight(null)}
        testId="nations-spotlight-strip"
      />
      <MapLegend
        className="nations-map-legend"
        speech={{
          title: "Where Noah's families spread",
          context: "Map of the lands of Japheth to the north, Ham to the south and west, and Shem to the east.",
          keys: GENESIS_10_REGIONS.map((region) => ({
            label: region.son,
            detail: [region.summary, region.peoples.map((p) => p.name).join(", "), region.refs].filter(Boolean).join(" "),
          })),
        }}
      >
        <ul className="nations-legend">
          {GENESIS_10_REGIONS.map((region) => (
            <li key={region.son} style={{ ["--region" as string]: region.color }} data-testid="nations-region">
              <strong>
                <span className="nations-swatch" aria-hidden="true" /> {region.son}
              </strong>
              <span>{region.summary}</span>
              <span className="nations-peoples">{region.peoples.map((p) => p.name).join(" · ")}</span>
              <span className="family-tree-ref">{region.refs}</span>
            </li>
          ))}
        </ul>
      </MapLegend>
      <p className="fineprint">
        Regions follow traditional identifications and are approximate. Map tiles © OpenFreeMap / OpenStreetMap contributors.
      </p>
    </section>
  );
}
