"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
import { MapLayerChips } from "@/components/MapDensityControls";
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
  // Widescreen / ultra-wide (>= 1200px): side-anchored Maps section + full Map Dashboard (Barry, Dec 21, 2026).
  const sectionRef = useRef<HTMLElement>(null);
  const launchRef = useRef<HTMLButtonElement>(null);
  const closeDashRef = useRef<HTMLButtonElement>(null);
  const scrollBeforeDash = useRef(0);
  const [dashboard, setDashboard] = useState(false);
  const openDashboard = useCallback(() => {
    if (typeof window === "undefined" || !window.matchMedia("(min-width: 1200px)").matches) return;
    scrollBeforeDash.current = window.scrollY;
    setDashboard(true);
  }, []);
  const closeDashboard = useCallback(() => setDashboard(false), []);
  useEffect(() => {
    if (!dashboard) return;
    const body = document.body;
    const y = scrollBeforeDash.current;
    const saved = { overflow: body.style.overflow, position: body.style.position, top: body.style.top, width: body.style.width };
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.width = "100%";
    closeDashRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setDashboard(false);
        return;
      }
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const root = sectionRef.current;
      const btn = root?.querySelector<HTMLButtonElement>(e.key === "ArrowLeft" ? '[data-testid="map-place-prev"]' : '[data-testid="map-place-next"]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      btn.click();
    };
    const mq = window.matchMedia("(min-width: 1200px)");
    const onMq = () => {
      if (!mq.matches) setDashboard(false);
    };
    window.addEventListener("keydown", onKey, true);
    mq.addEventListener("change", onMq);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      mq.removeEventListener("change", onMq);
      body.style.overflow = saved.overflow;
      body.style.position = saved.position;
      body.style.top = saved.top;
      body.style.width = saved.width;
      window.scrollTo(0, y);
      launchRef.current?.focus({ preventScroll: true });
    };
  }, [dashboard]);
  const onSectionClickCapture = (e: React.MouseEvent) => {
    if (dashboard) return;
    const t = e.target as HTMLElement;
    if (!t.closest(".map-frame")) return;
    // Never hijack taps on place pills, pins, zoom controls, or region buttons inside the map.
    if (t.closest(".map-place-pill, .map-pin, .maplibregl-ctrl, button, a, .map-region-label")) return;
    openDashboard();
  };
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
    <>
    {dashboard ?
      createPortal(<div className="map-dashboard-backdrop" data-testid="map-dashboard-backdrop" onClick={closeDashboard} />, document.body)
    : null}
    <section
      ref={sectionRef}
      id={embedded ? undefined : "hub-map"}
      className={`hub-section hub-map${dashboard ? " is-map-dashboard" : ""}`}
      aria-labelledby="hub-map-heading"
      data-dashboard={dashboard ? "open" : "closed"}
      role={dashboard ? "dialog" : undefined}
      aria-modal={dashboard ? true : undefined}
      onClickCapture={onSectionClickCapture}
    >
      <div className="map-dashboard-bar">
        <button ref={launchRef} type="button" className="map-dashboard-launch" onClick={openDashboard} data-testid="map-dashboard-open">
          <span aria-hidden="true">⛶</span> Open Map Dashboard
        </button>
        <button ref={closeDashRef} type="button" className="map-dashboard-close" onClick={closeDashboard} data-testid="map-dashboard-close">
          <span aria-hidden="true">←</span> Close map dashboard
        </button>
      </div>
      <h2 id="hub-map-heading">{heading}</h2>
      <div className="map-rail map-rail-left">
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
      </div>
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
        signaturePlaces={activeMap.focusPlaces}
        fallback={fallback}
      />
      <div className="map-rail map-rail-legend">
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
      </div>
      <div className="map-rail map-rail-right">
      <InHistorySection entries={mapHistoryEntries} variant="map" headingId={`in-history-hub-map-${activeId ?? "overview"}`} />
      </div>
    </section>
    </>
  );
}
