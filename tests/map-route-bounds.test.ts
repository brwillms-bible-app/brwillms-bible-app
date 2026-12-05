import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getScene } from "@/lib/content";
import { maps, routes } from "@/lib/content";
import {
  MAP_ROUTE_BOUNDS_PAD_DEG,
  routeFitsMapPlaces,
  routesDrawnOnMap,
  routesVisibleOnMap,
} from "@/lib/mapRoutes";

const root = path.resolve(__dirname, "..");

function loadMapFiles(): { maps: Record<string, { places?: { lng: number; lat: number }[] }>; routes: Record<string, { overviewMapIds?: string[]; path?: [number, number][]; stops?: { lng: number; lat: number }[] }> } {
  const files = [
    "src/data/maps.json",
    ...readdirSync(path.join(root, "src/data/maps"))
      .filter((name) => name.endsWith(".json"))
      .map((name) => `src/data/maps/${name}`),
  ];
  const allMaps: Record<string, { places?: { lng: number; lat: number }[] }> = {};
  const allRoutes: Record<string, { overviewMapIds?: string[]; path?: [number, number][]; stops?: { lng: number; lat: number }[] }> = {};
  for (const file of files) {
    const data = JSON.parse(readFileSync(path.join(root, file), "utf8")) as {
      maps?: typeof allMaps;
      routes?: typeof allRoutes;
    };
    Object.assign(allMaps, data.maps ?? {});
    Object.assign(allRoutes, data.routes ?? {});
  }
  return { maps: allMaps, routes: allRoutes };
}

describe("route points stay inside the map they are drawn on", () => {
  it("keeps every drawn route vertex inside that map's place bounds", () => {
    const { maps: catalog, routes: allRoutes } = loadMapFiles();
    const failures: string[] = [];
    for (const [mapId, map] of Object.entries(catalog)) {
      const places = map.places ?? [];
      if (places.length === 0) continue;
      const entries = Object.entries(allRoutes).map(([id, route]) => ({ id, route }));
      for (const entry of routesDrawnOnMap(entries, mapId, places)) {
        if (!routeFitsMapPlaces(entry.route, places, MAP_ROUTE_BOUNDS_PAD_DEG)) {
          failures.push(`${entry.id} on ${mapId}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("does not draw the Beersheba-to-Goshen path on the Genesis Egypt close-up", () => {
    const entries = Object.entries(routes).map(([id, route]) => ({ id, route }));
    expect(routesVisibleOnMap(entries, "egypt").map((r) => r.id)).not.toContain("beersheba-to-goshen");
    expect(routesDrawnOnMap(entries, "egypt", maps.egypt.places).map((r) => r.id)).not.toContain(
      "beersheba-to-goshen",
    );
    expect(routesDrawnOnMap(entries, "ancient-near-east", maps["ancient-near-east"].places).map((r) => r.id)).toContain(
      "beersheba-to-goshen",
    );
    expect(routeFitsMapPlaces(routes["beersheba-to-goshen"], maps.egypt.places)).toBe(false);
    expect(routeFitsMapPlaces(routes["beersheba-to-goshen"], maps["ancient-near-east"].places)).toBe(true);
  });

  it("does not draw Moses' flight to Midian on the Exodus Egypt close-up", () => {
    const entries = Object.entries(routes).map(([id, route]) => ({ id, route }));
    expect(routesDrawnOnMap(entries, "exodus-egypt", maps["exodus-egypt"].places).map((r) => r.id)).not.toContain(
      "exodus-egypt-to-midian",
    );
    expect(
      routesDrawnOnMap(entries, "exodus-wilderness", maps["exodus-wilderness"].places).map((r) => r.id),
    ).toContain("exodus-egypt-to-midian");
    expect(routesDrawnOnMap(entries, "exodus-egypt", maps["exodus-egypt"].places).map((r) => r.id)).toContain(
      "exodus-rameses-to-the-sea",
    );
  });
});

describe("Samaria close-up in John", () => {
  it("adds a Samaria map and wires the Woman at the Well scenes to it", () => {
    expect(maps["john-samaria"]).toBeTruthy();
    expect(maps["john-samaria"].title).toMatch(/Samaria/);
    const names = maps["john-samaria"].places.map((place) => place.name);
    expect(names).toEqual(expect.arrayContaining(["Sychar and Jacob's well", "Mount Gerizim", "Shechem"]));
    expect(maps["john-samaria"].places.length).toBeLessThanOrEqual(3);
    expect(getScene("the-woman-at-the-well")?.mapId).toBe("john-samaria");
    expect(getScene("fields-ripe-for-harvest")?.mapId).toBe("john-samaria");
    expect(getScene("the-woman-at-the-well")?.mapRoute).toBe("judea-to-galilee");
  });
});
