import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getBookIndex, getRawBookIndex } from "@/lib/books";
import { maps, routes } from "@/lib/content";
import { staticMapFile, findAudioEntry, isSafeAudioFilePath, type AudioEntry } from "@/lib/speech/audioMap";
/** Saved file of an audio entry, if the entry has one (tts-segments entries may carry an optional file). */
const fileOf = (entry: AudioEntry | undefined): string | undefined => (entry && "file" in entry ? entry.file : undefined);

import { getScene } from "@/lib/content";
import { stopFitsMapPlaces } from "@/lib/mapRoutes";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Genesis v1 journey map stays available", () => {
  it("keeps the Ancient Near East context map and the in-scope journey routes", () => {
    const raw = getRawBookIndex("genesis");
    const book = getBookIndex("genesis");
    expect(raw?.mapId).toBe("ancient-near-east");
    expect(book?.mapId).toBe("ancient-near-east");
    expect(maps["ancient-near-east"]?.title).toBe("The Ancient Near East");
    expect(book?.overviewRouteIds).toEqual(["ur-to-haran", "haran-to-shechem", "beersheba-to-haran", "haran-to-peniel", "beersheba-to-moriah", "sodom-to-zoar", "beersheba-to-goshen"]);
    expect(raw?.overviewRouteIds).toContain("haran-to-shechem");
  });

  it("the Journey hub and sticky Map control still target a rendered #hub-map", () => {
    const hub = src("src/app/book/[slug]/page.tsx");
    const client = src("src/components/book/BookHubClient.tsx");
    const extras = src("src/components/book/OverviewExtras.tsx");
    const nav = src("src/components/book/HubStickyNav.tsx");
    const scope = src("src/lib/v1Scope.ts");
    expect(hub).toContain("book.mapId ? maps[book.mapId]");
    expect(client).toContain("JourneyOverviewMap");
    expect(extras).toContain('id="hub-map"');
    expect(extras).toContain("JourneyOverviewMap");
    expect(nav).toContain('id: "hub-map"');
    expect(nav).toContain('label: "Map"');
    expect(scope).not.toMatch(/mapId:\s*undefined/);
  });

  it("creation, Galilee-Judea, and Bethlehem scene maps and .m4a narration still resolve", () => {
    expect(getScene("creation-light")?.mapId).toBe("primeval-near-east");
    expect(getScene("word-was-god")?.mapId).toBe("galilee-judea");
    expect(getScene("shepherds-angels")?.mapId).toBe("bethlehem");
    for (const id of ["ancient-near-east", "galilee-judea", "bethlehem"] as const) {
      const file = staticMapFile(id);
      expect(file, id).toBe(`/audio/map-${id}.m4a`);
      expect(isSafeAudioFilePath(file!)).toBe(true);
      expect(fs.existsSync(path.join(root, "public", file!.slice(1))), file).toBe(true);
    }
    expect(fileOf(findAudioEntry("Genesis 12")?.entry)).toMatch(/\.m4a$/);
  });
});

describe("Genesis map place notes", () => {
  function genesisMapIds() {
    const raw = getRawBookIndex("genesis");
    const ids = new Set<string>();
    if (raw?.mapId) ids.add(raw.mapId);
    for (const scene of raw?.scenes ?? []) {
      if (scene.mapId) ids.add(scene.mapId);
    }
    return ids;
  }

  it("gives every Genesis map place a short note with a Genesis scripture reference", () => {
    const ids = genesisMapIds();
    expect(ids.has("ancient-near-east")).toBe(true);
    expect(ids.has("table-of-nations")).toBe(true);
    expect(ids.has("primeval-near-east")).toBe(true);
    expect(ids.size).toBeGreaterThan(0);

    let places = 0;
    for (const id of ids) {
      const map = maps[id];
      expect(map, id).toBeTruthy();
      expect(map.places.length, id).toBeGreaterThan(0);
      for (const place of map.places) {
        places += 1;
        const label = `${id}: ${place.name}`;
        expect(place.note, label).toBeTruthy();
        expect(place.note, label).toMatch(/\(Genesis \d+:\d+(?:-\d+(?::\d+)?)?(?:, \d+:\d+(?:-\d+(?::\d+)?)?)*\)$/);
        expect(place.note!.length, label).toBeGreaterThan(20);
        expect(place.note!.length, label).toBeLessThan(140);
      }
    }
    expect(places).toBeGreaterThanOrEqual(22);
  });

  it("keeps the Bethel note in the same short form as John's place notes", () => {
    const bethel = maps["ancient-near-east"].places.find((p) => p.name === "Bethel");
    expect(bethel?.note).toBe("Where Jacob dreamed of a ladder to heaven (Genesis 28:10-19)");
  });
});

describe("Genesis media and Egypt close-up journey", () => {
  it("shows the Table of Nations as the readable SVG in the book media section", () => {
    const media = src("src/components/book/MediaSection.tsx");
    expect(media).toContain("NationsMap");
    expect(media).toContain("table-of-nations");
  });

  it("lists Beersheba to Goshen on the wide Near East map and the Egypt close-up", () => {
    expect(routes["beersheba-to-goshen"].overviewMapIds).toEqual(["ancient-near-east", "egypt"]);
    expect(src("src/components/MapPanel.tsx")).toContain("visibleRoutes");
    expect(src("src/components/MapPanel.tsx")).toContain("routesDrawnOnMap");
    const egypt = maps["egypt"].places;
    const beersheba = routes["beersheba-to-goshen"].stops.find((stop) => stop.name === "Beersheba")!;
    const goshen = routes["beersheba-to-goshen"].stops.find((stop) => /Goshen/i.test(stop.name))!;
    expect(stopFitsMapPlaces(beersheba, egypt)).toBe(false);
    expect(stopFitsMapPlaces(goshen, egypt)).toBe(true);
  });
});
