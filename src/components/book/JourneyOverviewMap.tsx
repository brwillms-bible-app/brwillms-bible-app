"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { MapInfo, MapRegion, MapRoute } from "@/lib/content";
import { maps } from "@/lib/content";
import type { BookSceneEntry } from "@/lib/books";
import {
  OVERVIEW_MAP_LABELS,
  levelListPhrase,
  overviewMapsForBook,
  overviewRouteColor,
  overviewRoutePaths,
  routesDrawnOnMap,
  type BookOverviewMaps,
} from "@/lib/mapRoutes";
import { scenesForPlaceFromList } from "@/lib/placeScenes";
import { applyRouteStopKinds, selectMapPlaces } from "@/lib/mapPoints";
import { SCOPE_LABEL } from "@/lib/v1Scope";
import { MapLegend } from "@/components/MapLegend";
import { bookTimelineHref, hasBookTimeline } from "@/lib/bookTimeline";
import { recordOpenedMaps } from "@/lib/collectionProgressStore";
import { inHistoryForMapPin, inHistoryForMapPlaces } from "@/lib/inHistory";
import { InHistorySection } from "@/components/InHistorySection";
import { MapLayerChips, MapSpotlightStrip } from "@/components/MapDensityControls";
import { ALL_LAYER_ID, eraLayersForMap } from "@/lib/mapDensity";

const MapCanvas = dynamic(() => import("@/components/LazyMapCanvas").then((m) => m.LazyMapCanvas), {
  ssr: false,
  loading: () => <p className="muted">Loading the map…</p>,
});

export function JourneyOverviewMap({
  book,
  map,
  mapId,
  overviewMaps: overviewMapsProp,
  routes,
  scenes,
  embedded = false,
}: {
  book?: BookOverviewMaps;
  map: MapInfo;
  mapId?: string;
  overviewMaps?: { id: string; map: MapInfo }[];
  routes: { id: string; route: MapRoute; scene?: BookSceneEntry }[];
  scenes: BookSceneEntry[];
  embedded?: boolean;
}) {
  const resolved = overviewMapsProp ?? (book ? overviewMapsForBook(book, maps) : undefined);
  const defaultId = mapId ?? book?.mapId ?? resolved?.[0]?.id;
  const [closeUpId, setCloseUpId] = useState<string | null>(null);
  const switcherMaps = (resolved?.length ?? 0) > 1 ? resolved! : undefined;
  const activeId = closeUpId ?? defaultId;
  const closeUp = closeUpId ? maps[closeUpId] : undefined;
  const selected = switcherMaps?.find((item) => item.id === activeId);
  const activeMap = selected?.map ?? closeUp ?? map;
  const showingCloseUp = Boolean(closeUpId && closeUpId !== defaultId);

  const visibleRoutes = useMemo(
    () => (activeId ? routesDrawnOnMap(routes, activeId, activeMap.places) : routes),
    [routes, activeId, activeMap],
  );
  // Color journeys from the full list so a close-up keeps the same swatch as the region map.
  const colorById = new Map(routes.map((entry, index) => [entry.id, overviewRouteColor(index)]));
  const paths = overviewRoutePaths(visibleRoutes).map((path) => ({
    ...path,
    color: colorById.get(path.id) ?? path.color,
  }));

  // Option 4: overview maps of the opening book and any book overview map with more than 12 places show every
  // place as quiet micro-dots with story-era chips, instead of only the 2-3 focus places.
  const densityLayers = useMemo(() => eraLayersForMap(book?.slug, activeId, activeMap.places), [book?.slug, activeId, activeMap]);
  const densityOn = Boolean(densityLayers) || activeMap.places.length > 12;
  const [layerId, setLayerId] = useState<string>(ALL_LAYER_ID);
  const [spotlight, setSpotlight] = useState<string | null>(null);
  const onSpotlight = useCallback((name: string | null) => setSpotlight(name), []);
  const activeLayer = densityLayers?.find((layer) => layer.id === layerId);
  const visiblePlaces = useMemo(
    () => (densityOn ? activeMap.places : selectMapPlaces(activeMap.places, { focus: activeMap.focusPlaces })),
    [activeMap, densityOn],
  );
  const markers = useMemo(
    () =>
      applyRouteStopKinds(visiblePlaces, visibleRoutes).map((m) => ({
        ...m,
        scenes: scenesForPlaceFromList(m.name, scenes),
        inHistory: book?.slug ? inHistoryForMapPin(book.slug, m.name) : undefined,
      })),
    [visiblePlaces, visibleRoutes, scenes, book?.slug],
  );
  const mapHistoryEntries = useMemo(
    () => (book?.slug ? inHistoryForMapPlaces(book.slug, visiblePlaces.map((p) => p.name)).map((h) => h.entry) : []),
    [book?.slug, visiblePlaces],
  );

  const fallback = (
    <div className="map-fallback" role="img" aria-label={`Map: ${activeMap.title}`}>
      {markers.map((m) => m.name).join(" · ")}
    </div>
  );

  const openRegion = (region: MapRegion) => {
    if (region.openMapId && maps[region.openMapId]) setCloseUpId(region.openMapId);
  };

  const heading = showingCloseUp ? activeMap.title : "Journeys on the map";
  const labels = (switcherMaps ?? []).map((item) => OVERVIEW_MAP_LABELS[item.id] ?? item.map.title);
  const levelPhrase = levelListPhrase(labels);
  const switcherLabel = `${book?.name ?? "Book"} maps`;
  const hasCanaanRegion = Boolean(activeMap.regions?.some((region) => region.openMapId === "canaan"));

  useEffect(() => {
    if (activeId) recordOpenedMaps([activeId]);
  }, [activeId]);

  return (
    <section id={embedded ? undefined : "hub-map"} className="hub-section hub-map" aria-labelledby="hub-map-heading">
      <h2 id="hub-map-heading">{heading}</h2>
      {switcherMaps ? (
        <div className="map-switcher" role="tablist" aria-label={switcherLabel} data-testid="map-switcher">
          {switcherMaps.map((item) => {
            const label = OVERVIEW_MAP_LABELS[item.id] ?? item.map.title;
            const selectedTab = item.id === (activeId ?? item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selectedTab}
                className={selectedTab ? "chip active" : "chip"}
                data-testid={`map-switcher-${item.id}`}
                onClick={() => setCloseUpId(item.id === defaultId ? null : item.id)}
              >
                {label}
              </button>
            );
          })}
        </div>
      ) : null}
      <p className="muted">{activeMap.context}</p>
      {/* Standard for every book: shown whenever the book has built scenes, hidden when it has none (Luke). */}
      {book?.slug && hasBookTimeline(scenes) ? (
        <p className="map-timeline-link-row">
          <Link href={bookTimelineHref(book.slug)} className="map-timeline-link" data-testid="book-timeline-link">
            <span>See the timeline</span>
            <span className="map-timeline-link-arrow" aria-hidden="true">›</span>
          </Link>
        </p>
      ) : null}
      {showingCloseUp ? (
        <p>
          <button type="button" className="text-btn" onClick={() => setCloseUpId(null)}>
            Back to the full journey map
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
        key={activeId ?? "overview"}
        density={
          densityOn
            ? {
                layerPlaces: activeLayer && activeLayer.id !== ALL_LAYER_ID ? activeLayer.places : null,
                spotlight,
                onSpotlight,
              }
            : undefined
        }
        markers={markers}
        paths={paths}
        regions={activeMap.regions}
        onOpenRegion={openRegion}
        center={activeMap.center}
        zoom={activeMap.zoom}
        height={showingCloseUp ? 360 : 280}
        fit={showingCloseUp ? "tight" : "default"}
        frame={activeMap.places.map((p) => [p.lng, p.lat] as [number, number])}
        label={showingCloseUp ? `Map: ${activeMap.title}` : `Map of every journey: ${activeMap.title}`}
        fallback={fallback}
      />
      {densityOn ? (
        <MapSpotlightStrip
          marker={spotlight ? markers.find((m) => m.name === spotlight) ?? null : null}
          layers={densityLayers}
          onClear={() => setSpotlight(null)}
        />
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
          places: visiblePlaces,
        }}
      >
        {visibleRoutes.length === 0 ? (
          <p className="muted">
            {showingCloseUp
              ? "Place markers show this close-up. Use the map buttons or Back to return to every journey."
              : "No journey routes are drawn yet."}
          </p>
        ) : (
          <ul>
            {visibleRoutes.map(({ id, route, scene }) => (
              <li key={id}>
                {colorById.has(id) ? (
                  <span
                    className="hub-map-swatch"
                    style={{ background: colorById.get(id) }}
                    aria-hidden="true"
                  />
                ) : null}
                <span>
                  {scene?.status === "built" ? (
                    <Link href={`/scene/${scene.id}`}>{route.title}</Link>
                  ) : (
                    <span>{route.title}</span>
                  )}
                  <span className="muted"> — {route.stops.map((s) => s.name).join(" → ")}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="fineprint">
          {!showingCloseUp && routes.length > 0
            ? `Each colored line is a journey in the legend.${levelPhrase ? ` Use ${levelPhrase} to switch maps.` : ""}${hasCanaanRegion ? " Or tap Canaan to open the close-up map." : ""} `
            : !showingCloseUp
              ? `Place markers show the setting for ${SCOPE_LABEL}. Journey routes from later chapters are hidden in this preview. `
              : levelPhrase
                ? `Use ${levelPhrase} to switch maps. `
                : ""}
          Locations are approximate. Map tiles © OpenFreeMap / OpenStreetMap contributors.
        </p>
      </MapLegend>
      <InHistorySection entries={mapHistoryEntries} variant="map" headingId={`in-history-hub-map-${activeId ?? "overview"}`} />
    </section>
  );
}
