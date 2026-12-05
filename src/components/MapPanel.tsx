"use client";

import { useMemo, useState } from "react";
import type { MapInfo, MapRegion } from "@/lib/content";
import { maps, routes } from "@/lib/content";
import { overviewRouteColor, routesVisibleOnMap } from "@/lib/mapRoutes";
import { MapCanvas } from "./MapCanvas";
import { JourneyListenButton } from "./JourneyListenButton";
import { markersWithScenes } from "@/lib/placeScenes";
import { selectMapPlaces } from "@/lib/mapPoints";
import { MapLegend } from "@/components/MapLegend";

/** Offline SVG fallback: place names stay hidden until a pin is tapped, and stay available to screen readers. */
function MapFallbackSvg({ title, places }: { title: string; places: { name: string; x: number; y: number }[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const names = places.map((place) => place.name).join(", ");
  const toggle = (name: string) => setSelected((current) => (current === name ? null : name));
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
              role="button"
              tabIndex={0}
              aria-label={p.name}
              aria-expanded={selected === p.name}
              style={{ cursor: "pointer" }}
              onClick={() => toggle(p.name)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  toggle(p.name);
                }
              }}
            />
            {selected === p.name ? (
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
            ) : null}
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
export function MapPanel({ map, listenSrc, mapId, preferredPlaces, bookSlug }: { map?: MapInfo; listenSrc?: string; mapId?: string; preferredPlaces?: string[]; bookSlug: string }) {
  const [closeUpId, setCloseUpId] = useState<string | null>(null);
  const closeUp = closeUpId ? maps[closeUpId] : undefined;
  const activeMap = closeUp ?? map;
  const visiblePlaces = useMemo(
    () => (activeMap ? selectMapPlaces(activeMap.places, { preferred: preferredPlaces, focus: activeMap.focusPlaces }) : []),
    [activeMap, preferredPlaces],
  );

  const fallback = activeMap ? <MapFallbackSvg title={activeMap.title} places={visiblePlaces} /> : null;

  if (!map || !activeMap) return null;

  const activeId = closeUpId ?? mapId;
  // Only the Egypt close-up auto-draws listed journeys (Beersheba to Goshen). Other
  // context maps keep routes on their own cards so lines are not drawn twice.
  const visibleRoutes =
    activeId === "egypt"
      ? routesVisibleOnMap(
          Object.entries(routes).map(([id, route]) => ({ id, route })),
          activeId,
        ).filter((entry) => entry.route.overviewMapIds?.includes(activeId) && (entry.route.path?.length ?? 0) > 1)
      : [];
  const routePaths = visibleRoutes.map((entry, index) => ({
    id: entry.id,
    color: overviewRouteColor(index),
    coordinates: entry.route.path,
  }));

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
      <MapCanvas
        key={closeUpId ?? mapId ?? activeMap.title}
        markers={markersWithScenes(visiblePlaces, bookSlug)}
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
          places: visiblePlaces,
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
        {visiblePlaces.some((p) => p.note) ? (
          <ul className="map-place-notes" data-testid="map-place-notes">
            {visiblePlaces
              .filter((p) => p.note)
              .map((p) => (
                <li key={p.name} data-testid={`map-note-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
                  <strong>{p.name}</strong>: {p.note}
                </li>
              ))}
          </ul>
        ) : null}
      </MapLegend>
      <JourneyListenButton sourceId={mapId ?? map.title} audioSrc={listenSrc} label="Listen to map description" />
      <p className="fineprint">Locations are approximate. Map tiles © OpenFreeMap / OpenStreetMap contributors.</p>
    </section>
  );
}
