"use client";

import type { MapRoute } from "@/lib/content";
import { LazyMapCanvas as MapCanvas } from "./LazyMapCanvas";
import { JourneyListenButton } from "./JourneyListenButton";
import { markersWithScenes } from "@/lib/placeScenes";
import { selectRouteStops } from "@/lib/mapPoints";
import { MapLegend } from "@/components/MapLegend";

/** "The Journey" card: a dashed route line between stops on a MapLibre map. */
export function RouteMapCard({ route, journeyRouteId, journeyFile, bookSlug }: { route: MapRoute; journeyRouteId?: string; journeyFile?: string; bookSlug: string }) {
  const visibleStops = selectRouteStops(route.stops);
  const fallback = (
    <div className="map-fallback">
      {visibleStops.map((s) => s.name).join(" → ")}
    </div>
  );
  return (
    <section className="card map journey" data-testid="route-map">
      <h3>📍 {route.title}</h3>
      <MapCanvas markers={markersWithScenes(visibleStops, bookSlug)} path={route.path} height={300} label={`Map: ${route.title}`} fallback={fallback} />
      <MapLegend
        speech={{
          title: route.title,
          context: route.context,
          journeys: [{ title: route.title, context: route.context, stops: route.stops.map((stop) => stop.name) }],
          places: visibleStops,
        }}
      >
        <p>{route.context}</p>
      </MapLegend>
      {<JourneyListenButton sourceId={journeyRouteId ?? "route"} audioSrc={journeyFile} label="Listen to journey description" />}
      <p className="fineprint">Approximate route. Map tiles © OpenFreeMap / OpenStreetMap contributors.</p>
    </section>
  );
}
