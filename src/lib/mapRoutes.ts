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
  "john-samaria": "Samaria",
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

/** Padding, in degrees, when testing whether a drawn route stays inside a map's place box. */
export const MAP_ROUTE_BOUNDS_PAD_DEG = 0.5;
const BOUNDS_EPSILON = 1e-9;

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
    // Tiny epsilon so a clip point that lands exactly on the padded box edge
    // (floating-point rounding, e.g. 12.996000000000002 vs 12.996) still counts as inside.
    stop.lng >= Math.min(...lngs) - pad - BOUNDS_EPSILON &&
    stop.lng <= Math.max(...lngs) + pad + BOUNDS_EPSILON &&
    stop.lat >= Math.min(...lats) - pad - BOUNDS_EPSILON &&
    stop.lat <= Math.max(...lats) + pad + BOUNDS_EPSILON
  );
}

/** Path vertices, or stop coordinates when a route has no drawn path. */
export function routeCoordinates(route: {
  path?: [number, number][];
  stops?: { lng: number; lat: number }[];
}): [number, number][] {
  if (route.path && route.path.length > 0) return route.path;
  return (route.stops ?? []).map((stop) => [stop.lng, stop.lat]);
}

/** True when every route vertex sits inside the map's place box (plus a small pad). */
export function routeFitsMapPlaces(
  route: { path?: [number, number][]; stops?: { lng: number; lat: number }[] },
  places: { lng: number; lat: number }[],
  pad = MAP_ROUTE_BOUNDS_PAD_DEG,
): boolean {
  const points = routeCoordinates(route);
  if (points.length === 0 || places.length === 0) return true;
  return points.every(([lng, lat]) => stopFitsMapPlaces({ lng, lat }, places, pad));
}

export type MapPlaceBounds = {
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
};

/** Inclusive place box, expanded by `pad` degrees on every side. */
export function placesBounds(places: { lng: number; lat: number }[], pad = MAP_ROUTE_BOUNDS_PAD_DEG): MapPlaceBounds {
  const lngs = places.map((place) => place.lng);
  const lats = places.map((place) => place.lat);
  return {
    minLng: Math.min(...lngs) - pad,
    maxLng: Math.max(...lngs) + pad,
    minLat: Math.min(...lats) - pad,
    maxLat: Math.max(...lats) + pad,
  };
}

function pointFitsBounds(lng: number, lat: number, box: MapPlaceBounds, epsilon = 1e-9): boolean {
  return (
    lng >= box.minLng - epsilon &&
    lng <= box.maxLng + epsilon &&
    lat >= box.minLat - epsilon &&
    lat <= box.maxLat + epsilon
  );
}

function nearlySame(a: [number, number], b: [number, number], epsilon = 1e-9): boolean {
  return Math.abs(a[0] - b[0]) < epsilon && Math.abs(a[1] - b[1]) < epsilon;
}

/**
 * Point where the segment `from` → `to` first enters `box` (Liang–Barsky).
 * `to` is expected to lie inside the box.
 */
export function segmentEnterPoint(
  from: [number, number],
  to: [number, number],
  box: MapPlaceBounds,
): [number, number] | null {
  const [x0, y0] = from;
  const [x1, y1] = to;
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;
  const clips: [number, number][] = [
    [-dx, x0 - box.minLng],
    [dx, box.maxLng - x0],
    [-dy, y0 - box.minLat],
    [dy, box.maxLat - y0],
  ];
  for (const [p, q] of clips) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) {
      if (t > t1) return null;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return null;
      if (t < t1) t1 = t;
    }
  }
  const t = pointFitsBounds(x0, y0, box) ? 0 : t0;
  return [x0 + t * dx, y0 + t * dy];
}

/**
 * Keep the in-bounds suffix of a path that ends inside the map, starting at the
 * boundary crossing so a long-haul journey can finish on a close-up (e.g. Jacob
 * arriving at Goshen) without drawing the off-map approach.
 */
export function clipPathToMapPlaces(
  path: [number, number][],
  places: { lng: number; lat: number }[],
  pad = MAP_ROUTE_BOUNDS_PAD_DEG,
): [number, number][] {
  if (path.length === 0 || places.length === 0) return path;
  const box = placesBounds(places, pad);
  const last = path[path.length - 1]!;
  if (!pointFitsBounds(last[0], last[1], box)) return [];
  let i = path.length - 1;
  while (i > 0 && pointFitsBounds(path[i - 1]![0], path[i - 1]![1], box)) i -= 1;
  const suffix = path.slice(i) as [number, number][];
  if (i === 0) return suffix;
  const enter = segmentEnterPoint(path[i - 1]!, path[i]!, box);
  if (enter && !nearlySame(enter, suffix[0]!)) return [enter, ...suffix];
  return suffix;
}

/** Destination of a journey: the end stop, else the last stop, else the last path point. */
export function routeDestination(route: {
  path?: [number, number][];
  stops?: { lng: number; lat: number; kind?: string }[];
}): { lng: number; lat: number } | null {
  const endStop = route.stops?.find((stop) => stop.kind === "end") ?? route.stops?.at(-1);
  if (endStop) return { lng: endStop.lng, lat: endStop.lat };
  const last = route.path?.at(-1);
  return last ? { lng: last[0], lat: last[1] } : null;
}

/**
 * Routes to draw on a place map: listed for that map, and either the full path
 * fits the place box, or the destination fits and the path is clipped to the
 * in-bounds suffix that ends there (so a close-up can show arrival at Goshen
 * without a line running off the east edge toward Beersheba).
 */
export function routesDrawnOnMap<
  T extends {
    id: string;
    route: {
      overviewMapIds?: string[];
      path?: [number, number][];
      stops?: { lng: number; lat: number; kind?: string }[];
    };
  },
>(routes: T[], mapId: string, places: { lng: number; lat: number }[], pad = MAP_ROUTE_BOUNDS_PAD_DEG): T[] {
  return routesVisibleOnMap(routes, mapId).flatMap((entry) => {
    if (routeFitsMapPlaces(entry.route, places, pad)) return [entry];
    const end = routeDestination(entry.route);
    if (!end || !stopFitsMapPlaces(end, places, pad)) return [];
    const clipped = clipPathToMapPlaces(routeCoordinates(entry.route), places, pad);
    if (clipped.length < 2) return [];
    return [{ ...entry, route: { ...entry.route, path: clipped } }];
  });
}
