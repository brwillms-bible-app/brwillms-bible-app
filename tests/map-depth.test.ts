import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex } from "@/lib/books";
import { maps, routes } from "@/lib/content";
import { OVERVIEW_MAP_LABELS, overviewMapsForBook, routesVisibleOnMap } from "@/lib/mapRoutes";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

type BookWithMaps = { slug: string; name: string; mapId?: string; overviewMapIds?: string[] };

const EXPECTED: Record<string, { labels: string[]; mapIds: string[] }> = {
  genesis: { labels: ["Region", "Canaan", "Egypt"], mapIds: ["ancient-near-east", "canaan", "egypt"] },
  leviticus: { labels: ["Region", "Sinai", "Camp"], mapIds: ["leviticus-region", "leviticus-sinai", "leviticus-sinai-camp"] },
  ruth: { labels: ["Region", "Moab-Bethlehem", "Bethlehem"], mapIds: ["ruth-region", "ruth-moab-bethlehem", "ruth-bethlehem"] },
  john: { labels: ["Region", "Galilee", "Jerusalem"], mapIds: ["john-land", "john-galilee", "john-jerusalem"] },
  exodus: { labels: ["Region", "Egypt", "Sinai"], mapIds: ["exodus-wilderness", "exodus-egypt", "exodus-sinai"] },
};

describe("book map depth-level control", () => {
  it("renders the map-switcher chip tablist the same way as the Genesis pass-2 control", () => {
    const hub = src("src/components/book/JourneyOverviewMap.tsx");
    const css = src("src/app/globals.css");
    expect(hub).toContain('className="map-switcher"');
    expect(hub).toContain('role="tablist"');
    expect(hub).toContain('data-testid="map-switcher"');
    expect(hub).toContain('className={selectedTab ? "chip active" : "chip"}');
    expect(hub).toContain("setCloseUpId");
    expect(hub).toContain("Back to the full journey map");
    expect(css).toContain(".map-switcher { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 12px; }");
  });

  it("each book map with levels supplies its own switcher ids and labels", () => {
    const present = Object.entries(EXPECTED).filter(([slug]) => getRawBookIndex(slug));
    expect(present.length).toBeGreaterThan(0);
    for (const [slug, expected] of present) {
      const book = getRawBookIndex(slug) as BookWithMaps | undefined;
      expect(book, slug).toBeTruthy();
      const ids = book!.overviewMapIds;
      if (!ids || ids.length < 2) continue;
      expect(ids, slug).toEqual(expected.mapIds);
      expect(ids.map((id) => OVERVIEW_MAP_LABELS[id]), slug).toEqual(expected.labels);
      const resolved = overviewMapsForBook(book!, maps);
      expect(resolved.map((item) => item.id), slug).toEqual(expected.mapIds);
      for (const id of ids) {
        expect(maps[id], `${slug}:${id}`).toBeTruthy();
        expect(Array.isArray(maps[id].center), `${slug}:${id} center`).toBe(true);
        expect(typeof maps[id].zoom, `${slug}:${id} zoom`).toBe("number");
      }
    }
  });
});

describe("route visibility by depth level", () => {
  it("keeps local journeys off maps where they would not read clearly", () => {
    const lev = getRawBookIndex("leviticus") as BookWithMaps | undefined;
    if (lev?.overviewMapIds?.includes("leviticus-sinai-camp") && routes["leviticus-the-scapegoat"]) {
      const entries = [{ id: "leviticus-the-scapegoat", route: routes["leviticus-the-scapegoat"] }];
      expect(routesVisibleOnMap(entries, "leviticus-sinai-camp").map((r) => r.id)).toEqual(["leviticus-the-scapegoat"]);
      expect(routesVisibleOnMap(entries, "leviticus-sinai").map((r) => r.id)).toEqual(["leviticus-the-scapegoat"]);
      expect(routesVisibleOnMap(entries, "leviticus-region")).toEqual([]);
    }
    const ruth = getRawBookIndex("ruth") as BookWithMaps | undefined;
    if (ruth?.overviewMapIds?.includes("ruth-region") && routes["ruth-moab-to-bethlehem"]) {
      const entries = [{ id: "ruth-moab-to-bethlehem", route: routes["ruth-moab-to-bethlehem"] }];
      expect(routesVisibleOnMap(entries, "ruth-region").map((r) => r.id)).toEqual(["ruth-moab-to-bethlehem"]);
      expect(routesVisibleOnMap(entries, "ruth-moab-bethlehem").map((r) => r.id)).toEqual(["ruth-moab-to-bethlehem"]);
      expect(routesVisibleOnMap(entries, "ruth-bethlehem")).toEqual([]);
    }
    const john = getRawBookIndex("john") as BookWithMaps | undefined;
    if (john?.overviewMapIds?.includes("john-land") && routes["judea-to-galilee"]) {
      const entries = ["judea-to-galilee", "cana-to-capernaum", "bethany-to-jerusalem"].map((id) => ({
        id,
        route: routes[id],
      }));
      expect(routesVisibleOnMap(entries, "john-land").map((r) => r.id)).toEqual([
        "judea-to-galilee",
        "cana-to-capernaum",
        "bethany-to-jerusalem",
      ]);
      expect(routesVisibleOnMap(entries, "john-galilee").map((r) => r.id)).toEqual(["cana-to-capernaum"]);
      expect(routesVisibleOnMap(entries, "john-jerusalem").map((r) => r.id)).toEqual(["bethany-to-jerusalem"]);
    }
    const exodus = getRawBookIndex("exodus") as BookWithMaps | undefined;
    if (exodus?.overviewMapIds?.includes("exodus-wilderness") && routes["exodus-sea-to-sinai"]) {
      const entries = ["exodus-egypt-to-midian", "exodus-rameses-to-the-sea", "exodus-sea-to-sinai"].map((id) => ({
        id,
        route: routes[id],
      }));
      expect(routesVisibleOnMap(entries, "exodus-wilderness").map((r) => r.id)).toEqual([
        "exodus-egypt-to-midian",
        "exodus-rameses-to-the-sea",
        "exodus-sea-to-sinai",
      ]);
      expect(routesVisibleOnMap(entries, "exodus-egypt").map((r) => r.id)).toEqual([
        "exodus-egypt-to-midian",
        "exodus-rameses-to-the-sea",
      ]);
      expect(routesVisibleOnMap(entries, "exodus-sinai")).toEqual([]);
    }
  });
});
