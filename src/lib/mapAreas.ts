/**
 * Shaded areas for MapCanvas: soft, approximate regions drawn under the pins (for example the
 * Genesis 10 lands of Japheth, Ham and Shem). Pure helpers so the shapes can be tested without a browser.
 */
export interface MapArea {
  id: string;
  /** Short name drawn subtly on the area, e.g. "Japheth". Omit for an unlabeled area. */
  name?: string;
  /** Fill and outline color. */
  color: string;
  /** Corner points as [lng, lat], in order. The shape is closed and softened automatically. */
  outline: [number, number][];
  /** Where the name sits as [lng, lat]. Defaults to the middle of the outline. */
  labelAt?: [number, number];
}

/** Round the corners (Chaikin cutting) so an approximate polygon reads as soft land, not a hard-edged shape. */
export function smoothOutline(points: [number, number][], rounds = 2): [number, number][] {
  if (points.length < 3) return points;
  let ring = points;
  for (let round = 0; round < rounds; round++) {
    const next: [number, number][] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const b = ring[(i + 1) % ring.length]!;
      next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    ring = next;
  }
  return ring;
}

/** The middle of an outline's bounding box (used when an area has no labelAt). */
export function areaCenter(area: Pick<MapArea, "outline" | "labelAt">): [number, number] {
  if (area.labelAt) return area.labelAt;
  const lngs = area.outline.map((p) => p[0]);
  const lats = area.outline.map((p) => p[1]);
  return [(Math.min(...lngs) + Math.max(...lngs)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2];
}

/** GeoJSON for the fill and outline layers, one polygon per area, with the color on each feature. */
export function areasToGeoJson(areas: MapArea[]): {
  type: "FeatureCollection";
  features: { type: "Feature"; properties: { id: string; color: string }; geometry: { type: "Polygon"; coordinates: [number, number][][] } }[];
} {
  return {
    type: "FeatureCollection",
    features: areas
      .filter((area) => area.outline.length >= 3)
      .map((area) => {
        const ring = smoothOutline(area.outline);
        return {
          type: "Feature" as const,
          properties: { id: area.id, color: area.color },
          geometry: { type: "Polygon" as const, coordinates: [[...ring, ring[0]!]] },
        };
      }),
  };
}
