import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { maps, routes, scenes } from "@/lib/content";
import { getRawBookIndex } from "@/lib/books";
import {
  MAX_LABELED_MAP_POINTS,
  preferredPlacesForScene,
  selectLabeledPoints,
  selectMapPlaces,
  selectRouteStops,
} from "@/lib/mapPoints";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("map point cap", () => {
  it("caps labeled points at three", () => {
    expect(MAX_LABELED_MAP_POINTS).toBe(3);
    const points = ["A", "B", "C", "D", "E"].map((name) => ({ name }));
    expect(selectLabeledPoints(points).map((p) => p.name)).toEqual(["A", "B", "C"]);
  });

  it("prefers named points, then a map focus list", () => {
    const points = ["Dothan", "Shechem", "Hebron / Mamre", "Beersheba", "Sodom (approximate site)"].map((name) => ({
      name,
    }));
    expect(
      selectLabeledPoints(points, { preferred: ["bethel", "hebron", "sodom"], focus: ["Shechem", "Hebron / Mamre", "Beersheba"] }).map(
        (p) => p.name,
      ),
    ).toEqual(["Hebron / Mamre", "Sodom (approximate site)"]);
    expect(
      selectLabeledPoints(points, { focus: ["Shechem", "Hebron / Mamre", "Beersheba"] }).map((p) => p.name),
    ).toEqual(["Shechem", "Hebron / Mamre", "Beersheba"]);
  });

  it("keeps a route's start, last approach, and end when there are more than three stops", () => {
    const stops = [
      { name: "The sea (possible area)", kind: "start" as const },
      { name: "Marah", kind: "stop" as const },
      { name: "Elim", kind: "stop" as const },
      { name: "Wilderness of Sin", kind: "stop" as const },
      { name: "Rephidim", kind: "stop" as const },
      { name: "Mount Sinai", kind: "end" as const },
    ];
    expect(selectLabeledPoints(stops).map((s) => s.name)).toEqual([
      "The sea (possible area)",
      "Rephidim",
      "Mount Sinai",
    ]);
    expect(selectLabeledPoints(stops).length).toBeLessThanOrEqual(MAX_LABELED_MAP_POINTS);
  });

  it("gives every live map a 2-3 point focus list when it has more than three places", () => {
    for (const [id, map] of Object.entries(maps)) {
      const visible = selectMapPlaces(map.places, { focus: map.focusPlaces });
      expect(visible.length, id).toBeLessThanOrEqual(MAX_LABELED_MAP_POINTS);
      expect(visible.length, id).toBeGreaterThan(0);
      if (map.places.length > MAX_LABELED_MAP_POINTS) {
        expect(map.focusPlaces, id).toBeDefined();
        expect(map.focusPlaces!.length, id).toBeGreaterThanOrEqual(2);
        expect(map.focusPlaces!.length, id).toBeLessThanOrEqual(MAX_LABELED_MAP_POINTS);
        const names = new Set(map.places.map((place) => place.name));
        for (const name of map.focusPlaces!) {
          expect(names.has(name), `${id} focus ${name}`).toBe(true);
        }
      }
    }
  });

  it("keeps the full place catalog so glance and scene pins can still find a location", () => {
    expect(maps.canaan.places.length).toBe(16);
    expect(maps["ancient-near-east"].places.length).toBe(9);
    expect(maps["john-jerusalem"].places.length).toBe(10);
    expect(maps["exodus-wilderness"].places.length).toBe(9);
  });

  it("caps every journey card's labeled stops and leaves the drawn path alone", () => {
    for (const [id, route] of Object.entries(routes)) {
      const visible = selectRouteStops(route.stops);
      expect(visible.length, id).toBeLessThanOrEqual(MAX_LABELED_MAP_POINTS);
      expect(visible.length, id).toBeGreaterThan(0);
      if (route.path) expect(route.path.length, id).toBeGreaterThanOrEqual(2);
    }
    expect(selectRouteStops(routes["exodus-sea-to-sinai"].stops).map((s) => s.name)).toEqual([
      "The sea (possible area)",
      "Rephidim",
      "Mount Sinai",
    ]);
  });

  it("caps visible points for every built scene map", () => {
    const seen = new Set<string>();
    for (const scene of scenes) {
      if (!scene.mapId || scene.mapId === "table-of-nations") continue;
      seen.add(scene.id);
      const map = maps[scene.mapId];
      expect(map, scene.id).toBeDefined();
      const visible = selectMapPlaces(map.places, {
        preferred: preferredPlacesForScene(scene.id),
        focus: map.focusPlaces,
      });
      expect(visible.length, scene.id).toBeLessThanOrEqual(MAX_LABELED_MAP_POINTS);
      expect(visible.length, scene.id).toBeGreaterThan(0);
    }
    for (const slug of ["genesis", "exodus", "leviticus", "ruth", "john"]) {
      const book = getRawBookIndex(slug);
      expect(book, slug).toBeDefined();
      for (const entry of book!.scenes) {
        if (entry.status !== "built" || seen.has(entry.id)) continue;
        const scene = scenes.find((item) => item.id === entry.id);
        const mapId = scene?.mapId;
        if (!mapId || mapId === "table-of-nations") continue;
        const map = maps[mapId];
        const visible = selectMapPlaces(map.places, {
          preferred: preferredPlacesForScene(entry.id),
          focus: map.focusPlaces,
        });
        expect(visible.length, entry.id).toBeLessThanOrEqual(MAX_LABELED_MAP_POINTS);
      }
    }
  });

  it("shows the action places for a scene instead of the whole shared map", () => {
    const crucifixion = selectMapPlaces(maps["john-jerusalem"].places, {
      preferred: preferredPlacesForScene("the-crucifixion"),
      focus: maps["john-jerusalem"].focusPlaces,
    });
    expect(crucifixion.map((p) => p.name)).toEqual(["Golgotha (traditional site)"]);

    const separate = selectMapPlaces(maps.canaan.places, {
      preferred: preferredPlacesForScene("abram-lot-separate"),
      focus: maps.canaan.focusPlaces,
    });
    expect(separate.map((p) => p.name)).toEqual(["Bethel", "Hebron / Mamre", "Sodom (approximate site)"]);

    const overview = selectMapPlaces(maps.canaan.places, { focus: maps.canaan.focusPlaces });
    expect(overview.map((p) => p.name)).toEqual(["Shechem", "Hebron / Mamre", "Beersheba"]);
  });

  it("wires the cap into the scene panel, book hub, journey cards, and glance overlay", () => {
    expect(src("src/components/MapPanel.tsx")).toContain("selectMapPlaces");
    expect(src("src/components/MapPanel.tsx")).toContain("preferredPlaces");
    expect(src("src/components/book/JourneyOverviewMap.tsx")).toContain("selectMapPlaces");
    expect(src("src/components/RouteMapCard.tsx")).toContain("selectRouteStops");
    expect(src("src/components/book/GlanceOverlay.tsx")).toContain("selectLabeledPoints");
    expect(src("src/app/scene/[id]/page.tsx")).toContain("preferredPlacesForScene");
  });
});
