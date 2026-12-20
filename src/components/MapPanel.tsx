"use client";

import { useCallback, useMemo, useState } from "react";
import type { MapInfo, MapRegion } from "@/lib/content";
import { maps, routes } from "@/lib/content";
import { overviewRouteColor, routesDrawnOnMap } from "@/lib/mapRoutes";
import { LazyMapCanvas as MapCanvas } from "./LazyMapCanvas";
import { JourneyListenButton } from "./JourneyListenButton";
import { markersWithScenes } from "@/lib/placeScenes";
import { applyRouteStopKinds, includeDrawnRoutePlaces, selectMapPlaces } from "@/lib/mapPoints";
import { MapLegend } from "@/components/MapLegend";
import { inHistoryForMapPin, inHistoryForMapPlaces } from "@/lib/inHistory";
import { InHistorySection } from "@/components/InHistorySection";
import { MapLayerChips, MapSpotlightStrip } from "@/components/MapDensityControls";
import { ALL_LAYER_ID, eraLayersForMap } from "@/lib/mapDensity";

/** Offline SVG fallback: every pin shows its place name; names stay available to screen readers. */
function MapFallbackSvg({ title, places }: { title: string; places: { name: string; x: number; y: number }[] }) {
  const names = places.map((place) => place.name).join(", ");
  return (
    <svg
      viewBox="0 0 100 100"
      role="group"
      aria-label={`Map: ${title}. Places: ${names}.`}
      data-testid="map-fallback"
    >
      <rect width="100" height="100" rx="6" fill="#bde7ff" />
      {/* Inset the land so pins and labels stay out of the compact attribution corner. */}
      <g transform="translate(2,2) scale(0.82)">
        <path d="M5 30 Q25 10 50 18 T95 20 L95 95 L5 95 Z" fill="#f3dfa2" stroke="#b08d3c" strokeWidth="1" />
        {places.map((p) => (
          <g key={p.name}>
            <circle
              cx={p.x}
              cy={p.y}
              r="2.6"
              fill="#a5502e"
              stroke="#fff"
              strokeWidth="0.8"
              aria-label={p.name}
            />
            <text
              className="map-fallback-label"
              x={p.x}
              y={p.y - 4}
              fontSize="4.2"
              textAnchor="middle"
              fill="#2b2b2b"
              fontWeight="700"
              aria-hidden="true"
            >
              {p.name}
            </text>
          </g>
        ))}
      </g>
      <a href="https://www.openstreetmap.org/copyright" className="map-fallback-attrib" aria-label="Map data copyright OpenStreetMap contributors, tiles from OpenFreeMap">
        <circle cx="93.5" cy="93.5" r="5" fill="#fbf4e1" fillOpacity="0.85" stroke="#3b2f25" strokeWidth="0.6" />
        <text x="93.5" y="95.3" fontSize="6" textAnchor="middle" fill="#3b2f25" fontWeight="700">i</text>
        <title>Map tiles © OpenFreeMap / OpenStreetMap contributors</title>
      </a>
    </svg>
  );
}

/** Context map for a scene: MapLibre GL with a simple SVG fallback when WebGL/tiles are unavailable. */
export function MapPanel({ map, listenSrc, mapId, preferredPlaces, bookSlug, browseAllPlaces = false }: { map?: MapInfo; listenSrc?: string; mapId?: string; preferredPlaces?: string[]; bookSlug: string; /** Browsing maps (My Album, /maps): show every place, with Option 4 on Genesis and crowded maps. */ browseAllPlaces?: boolean }) {
  const [closeUpId, setCloseUpId] = useState<string | null>(null);
  const [layerId, setLayerId] = useState<string>(ALL_LAYER_ID);
  const [spotlight, setSpotlight] = useState<string | null>(null);
  const onSpotlight = useCallback((name: string | null) => setSpotlight(name), []);
  const closeUp = closeUpId ? maps[closeUpId] : undefined;
  const activeMap = closeUp ?? map;
  const visiblePlaces = useMemo(
    () =>
      activeMap
        ? browseAllPlaces
          ? activeMap.places
          : selectMapPlaces(activeMap.places, { preferred: preferredPlaces, focus: activeMap.focusPlaces })
        : [],
    [activeMap, preferredPlaces, browseAllPlaces],
  );

  if (!map || !activeMap) return null;

  const activeId = closeUpId ?? mapId;
  // Only the Egypt close-up auto-draws listed journeys (Beersheba to Goshen). Other
  // context maps keep routes on their own cards so lines are not drawn twice.
  const visibleRoutes =
    activeId === "egypt"
      ? routesDrawnOnMap(
          Object.entries(routes).map(([id, route]) => ({ id, route })),
          activeId,
          activeMap.places,
        ).filter((entry) => (entry.route.path?.length ?? 0) > 1)
      : [];
  const displayPlaces = includeDrawnRoutePlaces(visiblePlaces, activeMap.places, visibleRoutes);
  const fallback = <MapFallbackSvg title={activeMap.title} places={displayPlaces} />;
  const routePaths = visibleRoutes.map((entry, index) => ({
    id: entry.id,
    color: overviewRouteColor(index),
    coordinates: entry.route.path!,
  }));

  // Option 4 applies to browsed Genesis maps and any browsed book map with more than 12 places.
  const densityLayers = browseAllPlaces ? eraLayersForMap(bookSlug, activeId ?? mapId, displayPlaces) : null;
  const densityOn = Boolean(densityLayers) || (browseAllPlaces && displayPlaces.length > 12);
  const activeLayer = densityLayers?.find((layer) => layer.id === layerId);
  const panelMarkers = markersWithScenes(applyRouteStopKinds(displayPlaces, visibleRoutes), bookSlug).map((m) => ({
    ...m,
    inHistory: inHistoryForMapPin(bookSlug, m.name),
  }));
  const spotlightMarker = spotlight ? panelMarkers.find((m) => m.name === spotlight) ?? null : null;

  const openRegion = (region: MapRegion) => {
    if (region.openMapId && maps[region.openMapId]) setCloseUpId(region.openMapId);
  };

  return (
    <section className="card map">
      <h3>🗺️ {activeMap.title}</h3>
      {closeUp ? (
        <p>
          <button type="button" className="text-btn" onClick={() => setCloseUpId(null)}>
            Back to the wide map
          </button>
        </p>
      ) : null}
      {densityLayers ? (
        <MapLayerChips
          layers={densityLayers}
          activeId={layerId}
          onChange={(id) => {
            setLayerId(id);
            setSpotlight(null);
          }}
          label="Filter by story era"
        />
      ) : null}
      <MapCanvas
        key={closeUpId ?? mapId ?? activeMap.title}
        markers={panelMarkers}
        density={
          densityOn
            ? {
                layerPlaces: activeLayer && activeLayer.id !== ALL_LAYER_ID ? activeLayer.places : null,
                spotlight,
                onSpotlight,
              }
            : undefined
        }
        paths={routePaths}
        regions={activeMap.regions}
        onOpenRegion={openRegion}
        center={activeMap.center}
        zoom={activeMap.zoom}
        fit={closeUp || !activeMap.regions?.length ? "tight" : "default"}
        frame={activeMap.places.map((p) => [p.lng, p.lat] as [number, number])}
        label={`Map: ${activeMap.title}`}
        fallback={fallback}
      />
      {densityOn ? (
        <MapSpotlightStrip marker={spotlightMarker} layers={densityLayers} onClear={() => setSpotlight(null)} />
      ) : null}
      <MapLegend
        speech={{
          title: activeMap.title,
          context: activeMap.context,
          journeys: visibleRoutes.map(({ route }) => ({
            title: route.title,
            context: route.context,
            stops: route.stops.map((stop) => stop.name),
          })),
          keys: (activeMap.regions ?? [])
            .filter((region) => region.note)
            .map((region) => ({ label: region.name, detail: region.note })),
          places: displayPlaces,
        }}
      >
        <p>{activeMap.context}</p>
        {visibleRoutes.length > 0 ? (
          <ul className="map-place-notes" data-testid="map-route-notes">
            {visibleRoutes.map(({ id, route }) => (
              <li key={id}>
                <strong>{route.title}</strong>: {route.context}
              </li>
            ))}
          </ul>
        ) : null}
        {displayPlaces.some((p) => p.note) ? (
          <ul className="map-place-notes" data-testid="map-place-notes">
            {displayPlaces
              .filter((p) => p.note)
              .map((p) => (
                <li key={p.name} data-testid={`map-note-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
                  <strong>{p.name}</strong>: {p.note}
                </li>
              ))}
          </ul>
        ) : null}
      </MapLegend>
      <InHistorySection
        entries={inHistoryForMapPlaces(bookSlug, displayPlaces.map((p) => p.name)).map((h) => h.entry)}
        variant="map"
        headingId={`in-history-map-${activeId ?? "panel"}`}
      />
      <JourneyListenButton sourceId={mapId ?? map.title} audioSrc={listenSrc} label="Listen to map description" />
      <p className="fineprint">Locations are approximate. Map tiles © OpenFreeMap / OpenStreetMap contributors.</p>
    </section>
  );
}
