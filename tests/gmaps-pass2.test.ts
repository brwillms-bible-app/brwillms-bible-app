import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { getBookIndex, getRawBookIndex } from "@/lib/books";
import { getScene, maps, routes } from "@/lib/content";
import { OVERVIEW_MAP_LABELS, routesVisibleOnMap } from "@/lib/mapRoutes";
import { placeKeyFromName, scenesForPlaceName } from "@/lib/placeScenes";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => readFileSync(path.join(root, rel), "utf8");

const EGYPT_SCENES = [
  "joseph-and-potiphars-wife",
  "joseph-in-prison",
  "pharaohs-dreams",
  "joseph-over-egypt",
  "brothers-in-egypt",
  "benjamin-goes-down",
  "the-silver-cup",
  "joseph-reveals-himself",
  "jacob-before-pharaoh",
  "ephraim-and-manasseh",
  "jacobs-blessing",
  "meant-for-good",
] as const;

const NOTE_RE = /\(Genesis \d+:\d+(?:-\d+(?::\d+)?)?(?:, \d+:\d+(?:-\d+(?::\d+)?)?)*\)$/;

describe("Egypt close-up map", () => {
  it("adds a Lower Egypt close-up with traditional or approximate places and notes", () => {
    const map = maps.egypt;
    expect(map).toBeDefined();
    expect(map.title).toBe("Egypt in the Time of Joseph");
    expect(map.context).toMatch(/Goshen/);
    expect(map.context).toMatch(/traditional or approximate/i);
    expect(map.zoom).toBeGreaterThanOrEqual(7);
    expect(map.zoom).toBeLessThanOrEqual(9);
    const names = map.places.map((p) => p.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "Goshen / Rameses (approximate site)",
        "On (Heliopolis, traditional site)",
        "The Nile",
        "Memphis (traditional site)",
      ]),
    );
    for (const place of map.places) {
      expect(place.note, place.name).toMatch(NOTE_RE);
      expect(place.note!.endsWith("."), place.name).toBe(false);
      expect(place.note!.length, place.name).toBeLessThan(140);
    }
    expect(map.places.find((p) => p.name.startsWith("On"))?.note).toMatch(/Potiphera, priest of On/);
    expect(map.places.find((p) => p.name === "The Nile")?.note).toMatch(/standing beside the Nile/);
  });

  it("repoints Egypt-set Joseph scenes, and leaves the long journeys on the wide map", () => {
    const raw = getRawBookIndex("genesis")!;
    for (const id of EGYPT_SCENES) {
      expect(getScene(id)?.mapId, id).toBe("egypt");
      expect(raw.scenes.find((s) => s.id === id)?.mapId, id).toBe("egypt");
    }
    expect(getScene("jacob-goes-to-egypt")?.mapId).toBe("ancient-near-east");
    expect(getScene("jacob-goes-to-egypt")?.mapRoute).toBe("beersheba-to-goshen");
    expect(getScene("joseph-buries-jacob")?.mapId).toBe("ancient-near-east");
    expect(getScene("abram-in-egypt")?.mapId).toBe("ancient-near-east");
    expect(getScene("joseph-to-egypt")?.mapId).toBe("canaan");
  });

  it("adds an Egypt region on the Ancient Near East overview without removing Canaan", () => {
    const regions = maps["ancient-near-east"].regions ?? [];
    expect(regions.find((r) => r.id === "canaan")?.openMapId).toBe("canaan");
    const egypt = regions.find((r) => r.id === "egypt");
    expect(egypt?.name).toBe("Egypt");
    expect(egypt?.openMapId).toBe("egypt");
    expect(egypt?.note).toMatch(NOTE_RE);
  });
});

describe("second-pass Genesis journeys", () => {
  it("draws Abraham to Moriah, Lot fleeing Sodom, and Jacob's family to Egypt", () => {
    for (const id of ["beersheba-to-moriah", "sodom-to-zoar", "beersheba-to-goshen"] as const) {
      const route = routes[id];
      expect(route, id).toBeTruthy();
      expect(route.path.length, id).toBeGreaterThan(1);
      expect(route.stops.length, id).toBeGreaterThanOrEqual(2);
      for (const stop of route.stops) {
        expect(stop.note, `${id}: ${stop.name}`).toMatch(NOTE_RE);
        expect(stop.note!.endsWith("."), `${id}: ${stop.name}`).toBe(false);
      }
    }
    expect(routes["beersheba-to-moriah"].stops.map((s) => s.kind)).toEqual(["start", "end"]);
    expect(routes["sodom-to-zoar"].stops[1]?.name).toMatch(/Zoar/);
    expect(maps.canaan.places.some((p) => p.name.startsWith("Zoar"))).toBe(true);
    expect(getScene("binding-of-isaac")?.mapRoute).toBe("beersheba-to-moriah");
    expect(getScene("lot-flees-sodom")?.mapRoute).toBe("sodom-to-zoar");
  });

  it("shows the new journeys on the hub and keeps John routes unchanged", () => {
    const genesis = getBookIndex("genesis")!;
    const john = getBookIndex("john")!;
    expect(genesis.overviewRouteIds).toEqual([
      "ur-to-haran",
      "haran-to-shechem",
      "beersheba-to-haran",
      "haran-to-peniel",
      "beersheba-to-moriah",
      "sodom-to-zoar",
      "beersheba-to-goshen",
    ]);
    expect(john.overviewRouteIds).toEqual(["judea-to-galilee", "cana-to-capernaum", "bethany-to-jerusalem"]);
    expect(routes["judea-to-galilee"].overviewMapIds).toEqual(["john-land"]);
    // Every John journey stop now opens with content: each stop has its own note (2026-12-12 pin notes).
    expect(routes["judea-to-galilee"].stops.find((s) => s.name === "Judea")?.note).toMatch(/John 4:3-4/);
    expect(routes["judea-to-galilee"].stops.every((s) => Boolean(s.note && s.note.trim()))).toBe(true);
  });

  it("filters close-up journeys so only routes listed for that map appear", () => {
    const entries = getBookIndex("genesis")!.overviewRouteIds.map((id) => ({ id, route: routes[id] }));
    expect(routesVisibleOnMap(entries, "canaan").map((r) => r.id)).toEqual(["beersheba-to-moriah", "sodom-to-zoar"]);
    expect(routesVisibleOnMap(entries, "egypt").map((r) => r.id)).toEqual(["beersheba-to-goshen"]);
    expect(routesVisibleOnMap(entries, "ancient-near-east")).toHaveLength(7);
  });
});

describe("Genesis map switcher", () => {
  it("offers Region, Canaan, and Egypt on the Genesis hub and shares the switcher with other books", () => {
    const book = getRawBookIndex("genesis")!;
    expect(book.overviewMapIds).toEqual(["ancient-near-east", "canaan", "egypt"]);
    expect(getRawBookIndex("john")?.overviewMapIds).toEqual(["john-land", "john-galilee", "john-samaria", "john-jerusalem"]);
    expect(OVERVIEW_MAP_LABELS["ancient-near-east"]).toBe("Region");
    const hub = src("src/components/book/JourneyOverviewMap.tsx");
    expect(hub).toContain("map-switcher");
    expect(hub).toContain("setCloseUpId");
    expect(hub).toContain("Back to the full journey map");
    const page = src("src/app/book/[slug]/page.tsx");
    expect(page).toContain("book.mapId ? maps[book.mapId]");
  });
});

describe("pin popups open related scenes", () => {
  it("maps pin names to scene links, scoped to the book (John pins never list Genesis scenes)", () => {
    expect(placeKeyFromName("Hebron / Mamre")).toBe("hebron");
    expect(placeKeyFromName("Egypt (Memphis)")).toBe("memphis");
    expect(placeKeyFromName("Goshen / Rameses (approximate site)")).toBe("goshen");
    expect(placeKeyFromName("Capernaum")).toBe("capernaum");
    expect(scenesForPlaceName("Capernaum", "genesis")).toEqual([]);
    expect(scenesForPlaceName("Capernaum", "john").map((s) => s.id)).toContain("the-bread-of-life");
    expect(scenesForPlaceName("Sychar and Jacob's well", "john").map((s) => s.id)).toContain("the-woman-at-the-well");
    const hebron = scenesForPlaceName("Hebron / Mamre", "genesis");
    expect(hebron.map((s) => s.id)).toEqual(expect.arrayContaining(["burial-at-machpelah", "abrahams-rest"]));
    expect(scenesForPlaceName("On (Heliopolis, traditional site)", "genesis").map((s) => s.id)).toContain("joseph-over-egypt");
    expect(scenesForPlaceName("Jerusalem", "genesis")).toEqual([]);
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain("map-pin-popup-scenes");
    expect(canvas).toContain('link.href = `/scene/${encodeURIComponent(scene.id)}`');
    // Map standard (Dec 20, 2026): a tapped pin's details, including its scene links, show below the map.
    expect(canvas).toContain("placeInfoByName[p.name] = { name: p.name, note: p.note, scenes: p.scenes");
    expect(canvas).toContain('data-testid="map-place-detail-scene-link"');
    expect(canvas).toContain("Open the close-up map");
    expect(canvas).toContain("MAP_POPUP_Z_INDEX = 30");
    expect(canvas).toContain("MAP_PIN_Z_MAX = 8");
  });
});
