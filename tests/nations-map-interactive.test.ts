import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { maps } from "@/lib/content";
import { GENESIS_10_REGIONS } from "@/lib/scenes/genesisExtras";
import { areaCenter, areasToGeoJson, smoothOutline } from "@/lib/mapAreas";
import { popupShiftToFit } from "@/lib/mapPopupFrame";
import { selectMapPlaces } from "@/lib/mapPoints";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Table of Nations is one interactive map", () => {
  const nations = src("src/components/scene/NationsMap.tsx");

  it("draws the map with MapCanvas and shaded areas; maps.json keeps all thirteen places", () => {
    expect(nations).toContain("<MapCanvas");
    expect(nations).toContain("areas={areas}");
    expect(nations).toContain("pillPlaces={pillPlaces}");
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

  it("shows only the 2–3 focus-place pins and pills, and no pill look on background names", () => {
    const map = maps["table-of-nations"];
    const pills = selectMapPlaces(map.places, { focus: map.focusPlaces }).map((place) =>
      place.name.replace(/\s*\((Japheth|Ham|Shem)\)$/, ""),
    );
    expect(pills).toEqual(["Javan", "Canaan", "Aram"]);
    expect(pills.length).toBeLessThanOrEqual(3);
    expect(nations).toContain("selectMapPlaces");
    expect(nations).toContain("selectMapPlaces(map.places, { focus: map.focusPlaces }).map");
    expect(nations).toContain("pillPlaces={pillPlaces}");
    const canvas = src("src/components/MapCanvas.tsx");
    const css = src("src/app/globals.css");
    expect(canvas).toContain("pillPlaces");
    // Merged with the map place standard: focus places use the shared bordered pill, which opens the pin's card.
    expect(canvas).toContain('pill.className = "map-place-pill"');
    expect(canvas).toContain("const showPill = !pillPlaces?.length || pillPlaces.includes(p.name)");
    expect(canvas).toContain("el.click()");
    expect(canvas).toContain('nameEl.className = "map-popup-place"');
    expect(canvas).toContain("keepPopupInFrame");
    expect(canvas).toContain("popupShiftToFit");
    expect(canvas).not.toContain('setProperty("--pin"');
    expect(css).toMatch(/\.map-place-pill\s*\{[^}]*pointer-events:\s*auto/);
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

describe("edge popups stay inside a 390-wide map frame", () => {
  const frame = { left: 0, top: 0, right: 390, bottom: 420 };

  it("shifts a card that hangs past the right or top edge back inside", () => {
    // Madai / Elam sit on the east edge; a 220px card above the pin can spill off the top-right.
    const madai = popupShiftToFit({ left: 250, top: -20, right: 470, bottom: 80 }, frame);
    expect(250 + madai.dx).toBeGreaterThanOrEqual(6);
    expect(470 + madai.dx).toBeLessThanOrEqual(384);
    expect(-20 + madai.dy).toBeGreaterThanOrEqual(6);
    const elam = popupShiftToFit({ left: 200, top: 10, right: 420, bottom: 110 }, frame);
    expect(420 + elam.dx).toBeLessThanOrEqual(384);
    expect(10 + elam.dy).toBeGreaterThanOrEqual(6);
  });

  it("shifts Joktan's clans up when the card would run off the bottom of the frame", () => {
    const joktan = popupShiftToFit({ left: 180, top: 340, right: 400, bottom: 460 }, frame);
    expect(400 + joktan.dx).toBeLessThanOrEqual(384);
    expect(460 + joktan.dy).toBeLessThanOrEqual(414);
    expect(340 + joktan.dy).toBeGreaterThanOrEqual(6);
  });
});
