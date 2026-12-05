import type { MapRegion } from "@/lib/content";
import { shortMapLabel, shortRegionLabel } from "@/lib/mapDeclutter";
import { MAX_LABELED_MAP_POINTS, placeNamesMatch } from "@/lib/mapPoints";

/** Action copied from a region onto a matching place so one pin and pill can open the close-up. */
export interface RegionAction {
  label: string;
  region: MapRegion;
}

/**
 * True when a region chip and a place are the same location, e.g. "Egypt" and
 * "Egypt (Memphis)", or "Hill Country of Canaan" and "Canaan".
 */
export function regionMatchesPlace(
  region: { name: string; openMapId?: string; id?: string },
  placeName: string,
): boolean {
  if (placeNamesMatch(placeName, region.name)) return true;
  if (region.openMapId && placeNamesMatch(placeName, region.openMapId)) return true;
  if (region.id && placeNamesMatch(placeName, region.id)) return true;

  const place = placeName.trim().toLowerCase();
  const regionName = region.name.trim().toLowerCase();
  if (!place || !regionName) return false;
  if (place === regionName) return true;
  if (place.startsWith(`${regionName} `) || place.startsWith(`${regionName} (`) || place.startsWith(`${regionName} /`)) {
    return true;
  }
  if (
    regionName.startsWith(`${place} `) ||
    regionName.endsWith(` ${place}`) ||
    regionName.includes(` of ${place}`) ||
    regionName.includes(` ${place} `)
  ) {
    return true;
  }

  const shortPlace = shortMapLabel(placeName).trim().toLowerCase();
  const shortRegion = shortRegionLabel(region.name).trim().toLowerCase();
  if (shortPlace && shortPlace === regionName) return true;
  if (shortRegion && shortRegion === place) return true;
  return false;
}

function regionActionFor(region: MapRegion): RegionAction {
  return {
    label: region.openMapId ? "Open the close-up map" : "Zoom to this region",
    region,
  };
}

/**
 * Attach close-up actions to matching visible places, then keep leftover region
 * chips only when the map still has room under the 2–3 label limit.
 */
export function mergeRegionsIntoPlaces<P extends { name: string }>(
  places: P[],
  regions: MapRegion[],
  max = MAX_LABELED_MAP_POINTS,
): { places: (P & { regionAction?: RegionAction })[]; leftoverRegions: MapRegion[] } {
  const used = new Set<number>();
  const merged = places.map((place) => {
    const index = regions.findIndex((region, i) => !used.has(i) && regionMatchesPlace(region, place.name));
    if (index < 0) return { ...place };
    used.add(index);
    return { ...place, regionAction: regionActionFor(regions[index]!) };
  });
  const leftover = regions.filter((_, i) => !used.has(i));
  const room = Math.max(0, max - merged.length);
  return { places: merged, leftoverRegions: leftover.slice(0, room) };
}

/**
 * Basemap country names that would repeat an app place (e.g. the tile "Egypt"
 * next to the Egypt pill). Only obvious country duplicates are listed so
 * orientation names such as Turkey or Iraq stay on the map.
 */
export function basemapDuplicateNames(placeNames: string[]): string[] {
  const names = new Set<string>();
  for (const raw of placeNames) {
    const name = raw.trim();
    const wrapped = name.match(/^(.+?)\s*\(([^)]+)\)$/);
    const country = (wrapped ? wrapped[1] : name.split(/[/,]/)[0] ?? name).trim();
    if (/^egypt$/i.test(country) || /^egypt\b/i.test(name)) {
      names.add("egypt");
      names.add("مصر");
    }
  }
  return [...names];
}
