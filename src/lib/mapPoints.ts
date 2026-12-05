import sceneMapPlacesData from "@/data/sceneMapPlaces.json";
import { findBookScene } from "@/lib/books";
import { normalizePlaceName, placeKeyFromName } from "@/lib/placeScenes";
import type { MapPlace, RouteStop } from "@/lib/content";

/** Visible labeled points on a map or journey card. */
export const MAX_LABELED_MAP_POINTS = 3;

const sceneMapPlaces = sceneMapPlacesData as Record<string, unknown>;

export function placeNamesMatch(placeName: string, preferred: string): boolean {
  if (placeName === preferred) return true;
  const left = normalizePlaceName(placeName);
  const right = normalizePlaceName(preferred);
  if (left === right) return true;
  const leftKey = placeKeyFromName(placeName);
  const rightKey = placeKeyFromName(preferred);
  if (leftKey && rightKey && leftKey === rightKey) return true;
  if (leftKey && leftKey === right) return true;
  if (rightKey && rightKey === left) return true;
  return false;
}

function pickByNames<T extends { name: string }>(points: T[], names: string[], max: number): T[] {
  const used = new Set<number>();
  const selected: T[] = [];
  for (const name of names) {
    const index = points.findIndex((point, i) => !used.has(i) && placeNamesMatch(point.name, name));
    if (index < 0) continue;
    used.add(index);
    selected.push(points[index]!);
    if (selected.length >= max) break;
  }
  return selected;
}

function routeAnchorPoints<T extends { name: string; kind?: string }>(points: T[], max: number): T[] | undefined {
  const start = points.find((point) => point.kind === "start");
  const end = points.find((point) => point.kind === "end");
  if (!start || !end || start === end) return undefined;
  const middle = points.filter((point) => point !== start && point !== end);
  const selected = [start];
  if (max >= 3 && middle.length > 0) {
    selected.push(middle[middle.length - 1]!);
  }
  selected.push(end);
  return selected.slice(0, max);
}

/**
 * At most `max` labeled points: preferred names first (a scene or glance),
 * then a map's focus list, then a route's start / last stop / end.
 */
export function selectLabeledPoints<T extends { name: string; kind?: string }>(
  points: T[],
  options?: { preferred?: string[]; focus?: string[]; max?: number },
): T[] {
  const max = options?.max ?? MAX_LABELED_MAP_POINTS;
  if (points.length <= max) return points;

  if (options?.preferred?.length) {
    const preferred = pickByNames(points, options.preferred, max);
    // A scene or glance that named its places should not be padded with overview pins.
    if (preferred.length > 0) return preferred;
  }

  if (options?.focus?.length) {
    const focused = pickByNames(points, options.focus, max);
    if (focused.length > 0) return focused;
  }

  const routePoints = routeAnchorPoints(points, max);
  if (routePoints) return routePoints;

  return points.slice(0, max);
}

export function selectMapPlaces(
  places: MapPlace[],
  options?: { preferred?: string[]; focus?: string[] },
): MapPlace[] {
  return selectLabeledPoints(places, options);
}

export function selectRouteStops(stops: RouteStop[], options?: { preferred?: string[] }): RouteStop[] {
  return selectLabeledPoints(stops, options);
}

/** Scene-specific pins when the book index or override list names them. */
export function preferredPlacesForScene(sceneId: string): string[] | undefined {
  const override = sceneMapPlaces[sceneId];
  if (Array.isArray(override) && override.every((name) => typeof name === "string") && override.length > 0) {
    return (override as string[]).slice(0, MAX_LABELED_MAP_POINTS);
  }
  const places = findBookScene(sceneId)?.entry.places;
  if (places && places.length > 0) return places.slice(0, MAX_LABELED_MAP_POINTS);
  return undefined;
}

/** Copy start/end kinds from journey stops onto matching map places (Goshen gets the gold end pin). */
export function applyRouteStopKinds<P extends { name: string; kind?: "start" | "end" | "stop" }>(
  places: P[],
  routeList: { route: { stops?: { name: string; kind?: "start" | "end" | "stop" }[] } }[],
): P[] {
  return places.map((place) => {
    let kind = place.kind;
    for (const { route } of routeList) {
      for (const stop of route.stops ?? []) {
        if (stop.kind && placeNamesMatch(place.name, stop.name)) kind = stop.kind;
      }
    }
    return kind === place.kind ? place : { ...place, kind };
  });
}

/** Add a drawn route's start/end pins when those places are on the map but were not selected. */
export function includeDrawnRoutePlaces<P extends { name: string }>(
  selected: P[],
  catalog: P[],
  routeList: { route: { stops?: { name: string; kind?: string }[] } }[],
): P[] {
  const extra: P[] = [];
  const present = (name: string, list: P[]) => list.some((place) => placeNamesMatch(place.name, name));
  for (const { route } of routeList) {
    for (const stop of route.stops ?? []) {
      if (stop.kind !== "start" && stop.kind !== "end") continue;
      if (present(stop.name, selected) || present(stop.name, extra)) continue;
      const match = catalog.find((place) => placeNamesMatch(place.name, stop.name));
      if (match) extra.push(match);
    }
  }
  return extra.length ? [...selected, ...extra] : selected;
}
