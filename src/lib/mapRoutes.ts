/** App palette colors for overview journey lines: teal, sage, rust, gold. */
export const OVERVIEW_ROUTE_COLORS = ["#2f6f6a", "#3d6b3a", "#a5502e", "#c9a24a"] as const;

export function overviewRouteColor(index: number): string {
  return OVERVIEW_ROUTE_COLORS[index % OVERVIEW_ROUTE_COLORS.length]!;
}

export interface OverviewRoutePath {
  id: string;
  color: string;
  coordinates: [number, number][];
}

/** One colored polyline per overview route that already has a drawn path. */
export function overviewRoutePaths(
  routes: { id: string; route: { path?: [number, number][] } }[],
): OverviewRoutePath[] {
  return routes.flatMap((entry, index) => {
    const coordinates = entry.route.path;
    if (!coordinates || coordinates.length < 2) return [];
    return [{ id: entry.id, color: overviewRouteColor(index), coordinates }];
  });
}

/** Labels for the book-hub map switcher (depth / zoom levels). */
export const OVERVIEW_MAP_LABELS: Record<string, string> = {
  "ancient-near-east": "Region",
  canaan: "Canaan",
  egypt: "Egypt",
  "leviticus-region": "Region",
  "leviticus-sinai": "Sinai",
  "leviticus-sinai-camp": "Camp",
  "ruth-region": "Region",
  "ruth-moab-bethlehem": "Moab-Bethlehem",
  "ruth-bethlehem": "Bethlehem",
  "john-land": "Region",
  "john-galilee": "Galilee",
  "john-jerusalem": "Jerusalem",
  "exodus-wilderness": "Region",
  "exodus-egypt": "Egypt",
  "exodus-sinai": "Sinai",
};

export interface BookOverviewMaps {
  slug?: string;
  name?: string;
  mapId?: string;
  overviewMapIds?: string[];
}

/** Close-up and region maps offered on the book hub switcher. */
export function overviewMapsForBook<T>(
  book: BookOverviewMaps,
  catalog: Record<string, T>,
): { id: string; map: T }[] {
  const ids = book.overviewMapIds ?? (book.mapId ? [book.mapId] : []);
  return ids.flatMap((id) => (catalog[id] ? [{ id, map: catalog[id] }] : []));
}

export function levelListPhrase(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? "";
  if (labels.length === 2) return `${labels[0]} or ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, or ${labels[labels.length - 1]}`;
}

/** Keep a journey on a switched overview map only when the route lists that map. Routes with no list stay visible (John). */
export function routesVisibleOnMap<T extends { id: string; route: { overviewMapIds?: string[] } }>(
  routes: T[],
  mapId: string,
): T[] {
  return routes.filter((entry) => {
    const ids = entry.route.overviewMapIds;
    if (!ids || ids.length === 0) return true;
    return ids.includes(mapId);
  });
}

/** True when a stop sits inside (or just beside) a map's own places, in degrees. */
export function stopFitsMapPlaces(
  stop: { lng: number; lat: number },
  places: { lng: number; lat: number }[],
  pad = 1.2,
): boolean {
  if (places.length === 0) return true;
  const lngs = places.map((place) => place.lng);
  const lats = places.map((place) => place.lat);
  return (
    stop.lng >= Math.min(...lngs) - pad &&
    stop.lng <= Math.max(...lngs) + pad &&
    stop.lat >= Math.min(...lats) - pad &&
    stop.lat <= Math.max(...lats) + pad
  );
}
