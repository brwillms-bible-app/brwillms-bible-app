import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { maps } from "@/lib/content";
import { MAX_LABELED_MAP_POINTS, preferredPlacesForScene, selectMapPlaces } from "@/lib/mapPoints";
import {
  basemapDuplicateNames,
  mergeRegionsIntoPlaces,
  regionMatchesPlace,
} from "@/lib/mapPlaceStandard";

const src = (p: string) => readFileSync(p, "utf8");

describe("region and place matching", () => {
  it("matches Egypt to Egypt (Memphis) and Hill Country of Canaan to Canaan", () => {
    expect(regionMatchesPlace({ name: "Egypt", openMapId: "egypt", id: "egypt" }, "Egypt (Memphis)")).toBe(true);
    expect(regionMatchesPlace({ name: "Hill Country of Canaan", openMapId: "canaan", id: "canaan" }, "Canaan")).toBe(true);
    expect(regionMatchesPlace({ name: "Egypt", openMapId: "egypt" }, "Ur")).toBe(false);
    expect(regionMatchesPlace({ name: "Hill Country of Canaan", openMapId: "canaan" }, "Haran")).toBe(false);
  });
});

describe("mergeRegionsIntoPlaces", () => {
  it("keeps the Ancient Near East overview to three labels by folding regions into Canaan and Egypt", () => {
    const map = maps["ancient-near-east"];
    const visible = selectMapPlaces(map.places, { focus: map.focusPlaces });
    const { places, leftoverRegions } = mergeRegionsIntoPlaces(visible, map.regions ?? []);
    expect(visible.map((p) => p.name)).toEqual(["Ur", "Canaan", "Egypt (Memphis)"]);
    expect(places).toHaveLength(3);
    expect(leftoverRegions).toEqual([]);
    expect(places.find((p) => p.name === "Canaan")?.regionAction?.region.openMapId).toBe("canaan");
    expect(places.find((p) => p.name === "Egypt (Memphis)")?.regionAction?.region.openMapId).toBe("egypt");
    expect(places.find((p) => p.name === "Ur")?.regionAction).toBeUndefined();
  });

  it("keeps Abram's scene to three labels: Haran, Canaan with the close-up, and leftover Egypt", () => {
    const map = maps["ancient-near-east"];
    const preferred = preferredPlacesForScene("abram-called");
    const visible = selectMapPlaces(map.places, { preferred, focus: map.focusPlaces });
    expect(visible.map((p) => p.name)).toEqual(["Haran", "Canaan"]);
    const { places, leftoverRegions } = mergeRegionsIntoPlaces(visible, map.regions ?? []);
    expect(places).toHaveLength(2);
    expect(places.find((p) => p.name === "Canaan")?.regionAction?.region.openMapId).toBe("canaan");
    expect(leftoverRegions.map((r) => r.name)).toEqual(["Egypt"]);
    expect(places.length + leftoverRegions.length).toBeLessThanOrEqual(MAX_LABELED_MAP_POINTS);
  });

  it("lists Egypt as a basemap name to mute when an app place already uses it", () => {
    expect(basemapDuplicateNames(["Ur", "Canaan", "Egypt (Memphis)"])).toEqual(expect.arrayContaining(["egypt", "مصر"]));
    expect(basemapDuplicateNames(["Haran", "Canaan"])).toEqual([]);
  });
});

describe("map canvas place standard", () => {
  it("renders every interactive place as a pin plus a tappable bordered pill", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    const css = src("src/app/globals.css");
    expect(canvas).toContain("mergeRegionsIntoPlaces");
    expect(canvas).toContain('lab.className = "map-label"');
    expect(canvas).toContain('pill.className = "map-place-pill"');
    expect(canvas).toContain("choosePlaceRef.current(p.name);");
    expect(canvas).toContain("muteBasemapDuplicates");
    expect(canvas).toContain("PIN_HIT_RADIUS");
    expect(css).toMatch(/\.map-label[^}]*border:\s*2px solid #2f6f6a/);
    expect(css).toMatch(/\.map-label[^}]*white-space:\s*nowrap/);
    expect(css).toContain(".map-place-pill");
  });
});
