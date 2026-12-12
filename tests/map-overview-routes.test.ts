import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getBookIndex } from "@/lib/books";
import { routes } from "@/lib/content";
import { OVERVIEW_ROUTE_COLORS, overviewRoutePaths } from "@/lib/mapRoutes";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => readFileSync(path.join(root, rel), "utf8");

describe("hub overview maps draw every journey route", () => {
  it("uses the app palette in order: teal, sage, rust, gold", () => {
    expect([...OVERVIEW_ROUTE_COLORS]).toEqual(["#2f6f6a", "#3d6b3a", "#a5502e", "#c9a24a"]);
  });

  it("builds a colored path for every Genesis and John overview route", () => {
    const genesis = getBookIndex("genesis");
    const john = getBookIndex("john");
    expect(genesis).toBeDefined();
    expect(john).toBeDefined();

    const genesisPaths = overviewRoutePaths(
      genesis!.overviewRouteIds.map((id) => ({ id, route: routes[id] })),
    );
    expect(genesisPaths.map((path) => path.id)).toEqual(genesis!.overviewRouteIds);
    expect(genesisPaths).toHaveLength(7);
    expect(genesisPaths.every((path) => path.coordinates.length > 1)).toBe(true);
    expect(genesisPaths.map((path) => path.color)).toEqual(
      genesis!.overviewRouteIds.map((_, index) => OVERVIEW_ROUTE_COLORS[index % OVERVIEW_ROUTE_COLORS.length]),
    );

    const johnPaths = overviewRoutePaths(
      john!.overviewRouteIds.map((id) => ({ id, route: routes[id] })),
    );
    expect(johnPaths.map((path) => path.id)).toEqual(john!.overviewRouteIds);
    expect(johnPaths).toHaveLength(3);
    expect(johnPaths.every((path) => path.coordinates.length > 1)).toBe(true);
    expect(johnPaths.map((path) => path.color)).toEqual(["#2f6f6a", "#3d6b3a", "#a5502e"]);
  });

  it("JourneyOverviewMap passes every route to MapCanvas and shows a color swatch in the legend", () => {
    const map = src("src/components/book/JourneyOverviewMap.tsx");
    expect(map).not.toMatch(/routes\[0\]\?\.route\.path/);
    expect(map).toContain("overviewRoutePaths(visibleRoutes)");
    expect(map).toContain("paths={paths}");
    expect(map).toContain("hub-map-swatch");
    expect(map).toContain("Each colored line is a journey in the legend.");
    expect(src("src/app/globals.css")).toContain(".hub-map-swatch");
  });

  it("MapCanvas draws each path in its own color and still supports a single path for scene cards", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain("paths?: MapRoutePath[]");
    expect(canvas).toContain("routesToDraw");
    expect(canvas).toContain("route.color");
    expect(canvas).toContain('id: "route"');
    expect(canvas).toContain('color: DEFAULT_ROUTE_COLOR');
    expect(src("src/components/RouteMapCard.tsx")).toContain("path={route.path}");
  });

  it("gives every Genesis overview route stop a short scripture note", () => {
    const genesis = getBookIndex("genesis")!;
    const noteRe = /\(Genesis \d+:\d+(?:-\d+(?::\d+)?)?(?:, \d+:\d+(?:-\d+(?::\d+)?)?)*\)$/;
    for (const id of genesis.overviewRouteIds) {
      const route = routes[id];
      expect(route, id).toBeTruthy();
      expect(route.stops.length, id).toBeGreaterThan(0);
      for (const stop of route.stops) {
        const label = `${id}: ${stop.name}`;
        expect(stop.note, label).toBeTruthy();
        expect(stop.note, label).toMatch(noteRe);
        expect(stop.note!.endsWith("."), label).toBe(false);
      }
    }
    expect(routes["haran-to-shechem"].stops.find((s) => s.name === "Shechem (Canaan)")?.note).toMatch(/oak of Moreh/);
    // John journey stops are unchanged in this pass.
    // Every John journey stop now opens with content: Judea has a note, the others list their scenes.
    expect(routes["judea-to-galilee"].stops.find((s) => s.name === "Judea")?.note).toMatch(/John 4:3-4/);
    expect(routes["judea-to-galilee"].stops.filter((s) => s.name !== "Judea").every((s) => !s.note)).toBe(true);
  });

});
