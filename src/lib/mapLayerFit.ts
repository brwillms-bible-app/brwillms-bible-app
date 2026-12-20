/**
 * Auto-fit on filter chip change (Barry, Dec 20, 2026): when the reader taps a story-era / lineage chip
 * on a crowded map, the camera fits the places that chip shows, with comfortable padding. Small
 * selections are kept from over-zooming into blank terrain, and "All" returns to the opening framing.
 * Pure helpers so the bounds and zoom choices can be unit tested without MapLibre.
 */

export type LngLat = [number, number];

export type Padding = { top: number; bottom: number; left: number; right: number };

/** Never zoom a filtered view in past this, however close its places are. */
export const LAYER_FIT_MAX_ZOOM = 9.5;
/** A single place keeps at least this much map around it on every side (as a share of the map size). */
export const SINGLE_PLACE_MIN_CONTEXT = 0.22;
/** Two places keep at least this much map between them and the edges. */
export const FEW_PLACES_MIN_CONTEXT = 0.16;

export type LayerFitPlan =
  | { kind: "all" }
  | { kind: "none" }
  | {
      kind: "fit";
      points: LngLat[];
      bounds: { west: number; south: number; east: number; north: number };
      padding: Padding;
      maxZoom: number;
    };

/** Places a chip shows: every place for "All" (null), otherwise the chip's own places. */
export function layerFitPoints(
  places: { name: string; lng: number; lat: number }[],
  layerPlaces: string[] | null | undefined,
): LngLat[] {
  const chosen = layerPlaces ? places.filter((p) => layerPlaces.includes(p.name)) : places;
  return chosen.map((p) => [p.lng, p.lat] as LngLat);
}

export function boundsOf(points: LngLat[]) {
  const lngs = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return { west: Math.min(...lngs), south: Math.min(...lats), east: Math.max(...lngs), north: Math.max(...lats) };
}

/**
 * Camera plan after a chip change.
 * - "All" (layerPlaces null/undefined): restore the opening framing of the whole map.
 * - A chip with places: fit exactly those places; one or two places get extra padding and a lower
 *   max zoom so they stay in context instead of filling the screen with blank terrain.
 * - A chip whose places are not on this map: leave the camera alone.
 */
export function layerFitPlan(opts: {
  places: { name: string; lng: number; lat: number }[];
  layerPlaces: string[] | null | undefined;
  size: { width: number; height: number };
  basePadding: Padding;
  /** The map's own opening zoom cap, so a filtered view never zooms in past the whole-map view's cap by much. */
  baseMaxZoom: number;
}): LayerFitPlan {
  if (!opts.layerPlaces) return { kind: "all" };
  const points = layerFitPoints(opts.places, opts.layerPlaces);
  if (points.length === 0) return { kind: "none" };
  const { width, height } = opts.size;
  const share = points.length === 1 ? SINGLE_PLACE_MIN_CONTEXT : points.length === 2 ? FEW_PLACES_MIN_CONTEXT : 0;
  const padX = Math.round(width * share);
  const padY = Math.round(height * share);
  const padding: Padding = {
    top: Math.max(opts.basePadding.top, padY),
    bottom: Math.max(opts.basePadding.bottom, padY),
    left: Math.max(opts.basePadding.left, padX),
    right: Math.max(opts.basePadding.right, padX),
  };
  const maxZoom = points.length <= 2 ? Math.min(LAYER_FIT_MAX_ZOOM, Math.max(opts.baseMaxZoom, 8)) : LAYER_FIT_MAX_ZOOM + 1.5;
  return { kind: "fit", points, bounds: boundsOf(points), padding, maxZoom };
}
