/** Auto-fit on filter chip change: the camera plan for single-place, few-place, multi-place, and "All" chips. */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { maps } from "@/lib/content";
import { eraLayersForMap, nationsLayers } from "@/lib/mapDensity";
import {
  LAYER_FIT_MAX_ZOOM,
  boundsOf,
  layerFitPlan,
  layerFitPoints,
} from "@/lib/mapLayerFit";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const basePadding = { top: 36, bottom: 52, left: 44, right: 60 };
const phone = { width: 330, height: 320 };

const canaan = maps.canaan;
const canaanLayers = eraLayersForMap(undefined, "canaan", canaan.places)!;
const layer = (label: string) => canaanLayers.find((l) => l.label === label)!;

function planFor(places: { name: string; lng: number; lat: number }[], layerPlaces: string[] | null) {
  return layerFitPlan({ places, layerPlaces, size: phone, basePadding, baseMaxZoom: 8.2 });
}

describe("Genesis Hill Country of Canaan chip auto-fit", () => {
  it("has the story-era chips the reader sees", () => {
    expect(canaanLayers.map((l) => l.label)).toEqual(["All", "Abraham", "Isaac & Jacob", "Joseph"]);
  });

  it("\"All\" returns to the opening framing of the whole map", () => {
    expect(planFor(canaan.places, null)).toEqual({ kind: "all" });
    expect(layerFitPoints(canaan.places, null)).toHaveLength(canaan.places.length);
  });

  it("Abraham frames every Abraham place and nothing outside the chip", () => {
    const abraham = layer("Abraham");
    const plan = planFor(canaan.places, abraham.places);
    expect(plan.kind).toBe("fit");
    if (plan.kind !== "fit") return;
    expect(plan.points).toHaveLength(abraham.places.length);
    const chosen = canaan.places.filter((p) => abraham.places.includes(p.name));
    for (const p of chosen) {
      expect(p.lng).toBeGreaterThanOrEqual(plan.bounds.west);
      expect(p.lng).toBeLessThanOrEqual(plan.bounds.east);
      expect(p.lat).toBeGreaterThanOrEqual(plan.bounds.south);
      expect(p.lat).toBeLessThanOrEqual(plan.bounds.north);
    }
    expect(plan.bounds).toEqual(boundsOf(chosen.map((p) => [p.lng, p.lat])));
    // Comfortable padding on every side so edge pins and their pills are not clipped.
    for (const side of ["top", "bottom", "left", "right"] as const) {
      expect(plan.padding[side]).toBeGreaterThanOrEqual(basePadding[side]);
    }
  });

  it("Joseph (2 places) frames both places with extra context and a capped zoom", () => {
    const joseph = layer("Joseph");
    expect(joseph.places).toHaveLength(2);
    const plan = planFor(canaan.places, joseph.places);
    if (plan.kind !== "fit") throw new Error("expected fit");
    expect(plan.points).toHaveLength(2);
    expect(plan.padding.left).toBeGreaterThan(basePadding.left);
    expect(plan.padding.top).toBeGreaterThan(basePadding.top);
    expect(plan.maxZoom).toBeLessThanOrEqual(LAYER_FIT_MAX_ZOOM);
  });
});

describe("single-place chips keep context", () => {
  const ane = maps["ancient-near-east"];
  const aneLayers = eraLayersForMap(undefined, "ancient-near-east", ane.places)!;

  it("a lone place gets generous padding and never over-zooms", () => {
    const joseph = aneLayers.find((l) => l.label === "Joseph")!;
    expect(joseph.places).toHaveLength(1);
    const plan = layerFitPlan({ places: ane.places, layerPlaces: joseph.places, size: phone, basePadding, baseMaxZoom: 4 });
    if (plan.kind !== "fit") throw new Error("expected fit");
    expect(plan.points).toHaveLength(1);
    expect(plan.bounds.west).toBe(plan.bounds.east);
    expect(plan.padding.left).toBeGreaterThanOrEqual(Math.round(phone.width * 0.22));
    expect(plan.padding.right).toBeGreaterThanOrEqual(Math.round(phone.width * 0.22));
    expect(plan.padding.top).toBeGreaterThanOrEqual(Math.round(phone.height * 0.22));
    expect(plan.padding.bottom).toBeGreaterThanOrEqual(Math.round(phone.height * 0.22));
    expect(plan.maxZoom).toBeLessThanOrEqual(LAYER_FIT_MAX_ZOOM);
    expect(plan.maxZoom).toBeGreaterThanOrEqual(4);
  });

  it("a chip whose places are not on the map leaves the camera alone", () => {
    expect(planFor(canaan.places, ["Nowhere"])).toEqual({ kind: "none" });
  });
});

describe("Table of Nations family chips", () => {
  const nations = maps["table-of-nations"];
  const plain = (name: string) => name.replace(/\s*\((Japheth|Ham|Shem)\)\s*$/, "");
  const layers = nationsLayers(nations.places.map((p) => p.name));

  it("each family chip frames its own places", () => {
    const places = nations.places.map((p) => ({ ...p, name: plain(p.name) }));
    for (const fam of layers.slice(1)) {
      const wanted = fam.places.map(plain);
      const plan = planFor(places, wanted);
      if (plan.kind !== "fit") throw new Error("expected fit");
      expect(plan.points).toHaveLength(wanted.length);
      expect(wanted.length).toBeGreaterThan(1);
    }
    expect(planFor(places, null)).toEqual({ kind: "all" });
  });
});

describe("MapCanvas wiring", () => {
  const canvas = src("src/components/MapCanvas.tsx");

  it("refits only when the active filter chip changes, not on spotlight taps", () => {
    expect(canvas).toContain("if (lastLayerKeyRef.current === densityLayerKey) return;");
    expect(canvas).toContain("fitLayerRef.current();");
    // The effect depends on the spotlight only to restyle pins; the refit is guarded by the layer key.
    const guard = canvas.indexOf("if (lastLayerKeyRef.current === densityLayerKey) return;");
    const fit = canvas.indexOf("fitLayerRef.current();", guard);
    expect(guard).toBeGreaterThan(-1);
    expect(fit).toBeGreaterThan(guard);
  });

  it("animates the fit and respects reduced motion", () => {
    expect(canvas).toContain("prefers-reduced-motion: reduce");
    expect(canvas).toMatch(/m\.fitBounds\(bounds, \{ padding: plan\.padding, duration, maxZoom: plan\.maxZoom \}\)/);
  });

  it("every chip-bearing map shares MapCanvas, so they all auto-fit", () => {
    for (const file of ["src/components/MapPanel.tsx", "src/components/scene/NationsMap.tsx", "src/components/book/JourneyOverviewMap.tsx"]) {
      expect(src(file)).toContain("MapLayerChips");
      expect(src(file)).toContain("layerPlaces:");
    }
  });
});
