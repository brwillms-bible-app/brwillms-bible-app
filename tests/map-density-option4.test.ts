/** Option 4 crowded maps: story-era / lineage filter chips, quiet micro-dots, and tap spotlight. */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { maps } from "@/lib/content";
import {
  ALL_LAYER_ID,
  citedChapters,
  eraLayersForMap,
  layersForPlace,
  nationsLayers,
  nationsLineage,
  pinDensityState,
} from "@/lib/mapDensity";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Table of Nations lineage chips", () => {
  const names = maps["table-of-nations"].places.map((p) => p.name);
  const layers = nationsLayers(names);

  it("offers All · Shem · Ham · Japheth with every place counted once", () => {
    expect(layers.map((l) => l.label)).toEqual(["All", "Shem", "Ham", "Japheth"]);
    expect(layers[0].places).toHaveLength(names.length);
    const familyTotal = layers.slice(1).reduce((sum, l) => sum + l.places.length, 0);
    expect(familyTotal).toBe(names.length);
  });

  it("reads each place's family from its data tag", () => {
    expect(nationsLineage("Javan (Japheth)")).toBe("Japheth");
    expect(nationsLineage("Canaan (Ham)")).toBe("Ham");
    expect(nationsLineage("Aram (Shem)")).toBe("Shem");
    expect(nationsLineage("Ur")).toBeNull();
  });

  it("wires the chips, density mode, and spotlight strip into NationsMap", () => {
    const nations = src("src/components/scene/NationsMap.tsx");
    expect(nations).toContain("<MapLayerChips");
    expect(nations).toContain("density={{");
    // Map standard (Dec 20, 2026): the shared detail card below the map replaces the old spotlight strip.
    expect(nations).not.toContain("MapSpotlightStrip");
    expect(src("src/components/MapCanvas.tsx")).toContain('data-testid="map-place-detail"');
    expect(nations).toContain("<MapLegend");
  });
});

describe("story-era chips on book overview maps", () => {
  it("reads chapter citations from place notes", () => {
    expect(citedChapters("Abram built an altar (Genesis 12:6-7, 33:18)", "Genesis")).toEqual([12, 33]);
    expect(citedChapters("Jacob dreamed (Genesis 28:10-19, 35:1-7)", "Genesis")).toEqual([28, 35]);
    expect(citedChapters("captured by ambush (Joshua 7-8)", "Joshua")).toEqual([7, 8]);
  });

  it("groups the Genesis Canaan map into Abraham · Isaac & Jacob · Joseph", () => {
    const layers = eraLayersForMap("genesis", "canaan", maps.canaan.places)!;
    expect(layers).toBeTruthy();
    expect(layers[0].id).toBe(ALL_LAYER_ID);
    expect(layers.map((l) => l.label)).toEqual(["All", "Abraham", "Isaac & Jacob", "Joseph"]);
    const abraham = layers.find((l) => l.id === "abraham")!;
    expect(abraham.places).toContain("Hebron / Mamre");
    const joseph = layers.find((l) => l.id === "joseph")!;
    expect(joseph.places).toContain("Dothan");
  });

  it("puts Ur and Haran in Abraham's era on the Ancient Near East map", () => {
    const layers = eraLayersForMap("genesis", "ancient-near-east", maps["ancient-near-east"].places)!;
    const abraham = layers.find((l) => l.id === "abraham")!;
    expect(abraham.places).toEqual(expect.arrayContaining(["Ur", "Haran", "Canaan"]));
  });

  it("splits other dense book maps into chapter segments and leaves small maps alone", () => {
    const joshua = JSON.parse(src("src/data/maps/joshua.json"));
    const joshuaMaps = joshua.maps ?? joshua;
    const dense = eraLayersForMap("joshua", "joshua-land-of-canaan", joshuaMaps["joshua-land-of-canaan"].places)!;
    expect(dense.length).toBeGreaterThanOrEqual(3);
    expect(dense.length).toBeLessThanOrEqual(5);
    expect(dense[0].label).toBe("All");
    expect(eraLayersForMap("joshua", "joshua-hill-country", joshuaMaps["joshua-hill-country"].places)).toBeNull();
    expect(eraLayersForMap("john", "john-jerusalem", maps["john-jerusalem"].places)).toBeNull();
  });

  it("names the eras a place belongs to for the spotlight strip", () => {
    const layers = eraLayersForMap("genesis", "canaan", maps.canaan.places);
    expect(layersForPlace(layers, "Shechem")).toEqual(["Abraham", "Isaac & Jacob"]);
  });
});

describe("quiet micro-dots and tap spotlight", () => {
  const layers = nationsLayers(maps["table-of-nations"].places.map((p) => p.name));
  const all = layers[0];
  const shem = layers.find((l) => l.id === "shem")!;

  it("keeps every unselected pin quiet when All is active", () => {
    for (const name of all.places) expect(pinDensityState(all, name)).toBe("quiet");
    expect(pinDensityState(undefined, "Aram (Shem)")).toBe("quiet");
  });

  it("shows the active family's places in full color and fades the others", () => {
    expect(pinDensityState(shem, "Aram (Shem)")).toBe("layer");
    expect(pinDensityState(shem, "Canaan (Ham)")).toBe("quiet");
  });

  it("styles quiet dots smaller, layer dots full, and the spotlight with a gold halo", () => {
    const css = src("src/app/globals.css");
    expect(css).toMatch(/\.map-pin\.is-quiet::after\s*\{[^}]*width:\s*8px/);
    expect(css).toMatch(/\.map-pin\.is-spotlight::after\s*\{[^}]*#d9a52a/);
    expect(css).toContain(".map-spotlight-strip");
    expect(css).toContain('html[data-theme="night"] .map-spotlight-strip');
  });

  it("keeps density pins keyboard- and screen-reader-friendly and keeps leader lines", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain('item.el.setAttribute("aria-pressed", isSpot ? "true" : "false")');
    expect(canvas).toContain("densityRef.current.onSpotlight?.(name)");
    expect(canvas).toContain("map-leader-lines");
    const chips = src("src/components/MapDensityControls.tsx");
    expect(chips).toContain("aria-pressed={pressed}");
    expect(chips).toContain("/scene/${scene.id}");
  });

  it("shows every place on browsed book maps, while scene maps keep the 2-3 point standard", () => {
    expect(src("src/components/MapPanel.tsx")).toContain("browseAllPlaces\n          ? activeMap.places");
    expect(src("src/components/collection/AlbumMapPopup.tsx")).toContain("browseAllPlaces");
    expect(src("src/app/scene/[id]/page.tsx")).not.toContain("browseAllPlaces");
  });
});
