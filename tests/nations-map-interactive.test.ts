import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { maps } from "@/lib/content";
import { GENESIS_10_REGIONS } from "@/lib/scenes/genesisExtras";
import { areaCenter, areasToGeoJson, smoothOutline } from "@/lib/mapAreas";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Table of Nations is one interactive map", () => {
  const nations = src("src/components/scene/NationsMap.tsx");

  it("draws the map with MapCanvas, shaded areas, and the thirteen pins from maps.json", () => {
    expect(nations).toContain("<MapCanvas");
    expect(nations).toContain("areas={areas}");
    expect(nations).toContain("placePills");
    expect(nations).toContain('data-testid="nations-map"');
    expect(maps["table-of-nations"].places).toHaveLength(13);
    for (const place of maps["table-of-nations"].places) expect(place.note, place.name).toBeTruthy();
  });

  it("keeps the old painting only as the offline fallback, not as the map", () => {
    const before = nations.split("fallback={")[0];
    expect(before).not.toContain("table-of-nations.svg");
    expect(nations.split("fallback={")[1]).toContain("/art/table-of-nations.svg");
  });

  it("keeps the legend with each son's peoples and verses, the tap note, and the approximate fine print", () => {
    expect(nations).toContain("<MapLegend");
    expect(nations).not.toContain("showTapNote={false}");
    expect(nations).toContain("region.peoples.map");
    expect(nations).toContain("region.refs");
    expect(nations).toContain("approximate");
  });

  it("is the only Table of Nations map on the scene page (the generic MapPanel stays off for it)", () => {
    const page = src("src/app/scene/[id]/page.tsx");
    expect(page).toContain('scene.mapId !== "table-of-nations"');
    expect(page).toContain("<NationsMap");
  });

  it("uses the three family colors and names the shading Japheth, Ham, and Shem", () => {
    expect(GENESIS_10_REGIONS.map((r) => r.son)).toEqual(["Japheth", "Ham", "Shem"]);
    expect(GENESIS_10_REGIONS.map((r) => r.color)).toEqual(["#2f6f6a", "#a5502e", "#9a7418"]);
    for (const region of GENESIS_10_REGIONS) expect(region.outline.length).toBeGreaterThanOrEqual(3);
  });

  it("gives every place a rust pin and a bordered tappable pill, and no pill look on background names", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    const css = src("src/app/globals.css");
    expect(canvas).toContain("placePills");
    expect(canvas).toContain('lab.className = "map-region-label map-place-pill"');
    expect(canvas).toContain("marker.togglePopup()");
    // The pill reuses the region-pill look; pins keep the default rust color (no per-family pin colors).
    expect(canvas).not.toContain('setProperty("--pin"');
    expect(css).toMatch(/\.map-place-pill\s*\{[^}]*pointer-events:\s*auto/);
    // Area names stay plain, non-interactive lettering.
    expect(canvas).toContain('el.className = "map-area-label"');
    expect(css).toMatch(/\.map-area-label\s*\{[^}]*pointer-events:\s*none/);
  });
});

describe("crowded pins stay individually tappable", () => {
  it("keeps pins apart and gives each a compact tap area on the Table of Nations", () => {
    expect(src("src/components/scene/NationsMap.tsx")).toMatch(/^\s*crowded\s*$/m);
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain("CROWDED_PIN_SPACING");
    expect(canvas).toContain("is-compact");
    expect(src("src/app/globals.css")).toMatch(/\.map-pin\.is-compact\s*\{\s*width:\s*36px/);
  });
});

describe("MapCanvas areas layer", () => {
  it("is a generic optional prop, drawn under the basemap names and never tappable", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain("areas?: MapArea[]");
    expect(canvas).toContain('id: "map-areas-fill"');
    expect(canvas).toContain("firstSymbol");
    expect(canvas).toContain('el.style.pointerEvents = "none"');
  });

  it("smooths an outline without moving it far and closes the ring for GeoJSON", () => {
    const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
    const smooth = smoothOutline(square);
    expect(smooth.length).toBe(square.length * 4);
    for (const [x, y] of smooth) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(10);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(10);
    }
    const geo = areasToGeoJson([{ id: "a", color: "#000", outline: square }, { id: "skip", color: "#000", outline: [[0, 0], [1, 1]] }]);
    expect(geo.features).toHaveLength(1);
    const ring = geo.features[0].geometry.coordinates[0];
    expect(ring[0]).toEqual(ring[ring.length - 1]);
  });

  it("centers a label on labelAt when given, else on the middle of the outline", () => {
    expect(areaCenter({ outline: [[0, 0], [10, 20]], labelAt: [3, 4] })).toEqual([3, 4]);
    expect(areaCenter({ outline: [[0, 0], [10, 20]] })).toEqual([5, 10]);
  });
});
