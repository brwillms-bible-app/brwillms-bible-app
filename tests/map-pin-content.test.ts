import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { scenesForPlaceName } from "@/lib/placeScenes";

const root = process.cwd();
const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));

type Point = { name: string; note?: string };
type MapFile = {
  maps: Record<string, { places: Point[]; regions?: Point[] }>;
  routes: Record<string, { stops: Point[] }>;
};

/** Map and route ids that belong to John or Luke inside the shared maps.json. */
const JOHN_IDS = new Set([
  "john-land",
  "john-galilee",
  "john-samaria",
  "john-jerusalem",
  "judea-to-galilee",
  "cana-to-capernaum",
  "bethany-to-jerusalem",
]);
const LUKE_IDS = new Set(["galilee-judea", "bethlehem", "luke-galilee", "luke-jerusalem-emmaus", "luke-galilee-to-jerusalem"]);

function bookFor(file: string, id: string): string {
  if (file !== "src/data/maps.json") return path.basename(file, ".json");
  if (JOHN_IDS.has(id)) return "john";
  if (LUKE_IDS.has(id)) return "luke";
  return "genesis";
}

function hasContent(p: Point, book: string): boolean {
  return Boolean(p.note && p.note.trim()) || scenesForPlaceName(p.name, book).length > 0;
}

describe("every map pin opens with content", () => {
  const files = [
    "src/data/maps.json",
    "src/data/maps/exodus.json",
    "src/data/maps/leviticus.json",
    "src/data/maps/deuteronomy.json",
    "src/data/maps/ruth.json",
    "src/data/maps/numbers.json",
  ];

  it("gives every place, region, and route stop a note or linked scenes", () => {
    const empty: string[] = [];
    for (const file of files) {
      const data = read(file) as MapFile;
      for (const [id, map] of Object.entries(data.maps)) {
        const book = bookFor(file, id);
        for (const p of [...map.places, ...(map.regions ?? [])]) {
          if (!hasContent(p, book)) empty.push(id + ": " + p.name);
        }
      }
      for (const [id, route] of Object.entries(data.routes)) {
        const book = bookFor(file, id);
        for (const p of route.stops) {
          if (!hasContent(p, book)) empty.push(id + ": " + p.name);
        }
      }
    }
    expect(empty).toEqual([]);
  });
});

describe("Numbers route stops and John pins carry a note", () => {
  const hasNote = (p: Point) => Boolean(p.note && p.note.trim());

  it("gives every Numbers place, region, and route stop a note", () => {
    const data = read("src/data/maps/numbers.json") as MapFile;
    const missing: string[] = [];
    for (const [id, map] of Object.entries(data.maps)) {
      for (const p of [...map.places, ...(map.regions ?? [])]) if (!hasNote(p)) missing.push(id + ": " + p.name);
    }
    for (const [id, route] of Object.entries(data.routes)) {
      for (const p of route.stops) if (!hasNote(p)) missing.push(id + ": " + p.name);
    }
    expect(missing).toEqual([]);
  });

  it("gives every John place and route stop a note, not only linked scenes", () => {
    const data = read("src/data/maps.json") as MapFile;
    const missing: string[] = [];
    for (const [id, map] of Object.entries(data.maps)) {
      if (!JOHN_IDS.has(id)) continue;
      for (const p of [...map.places, ...(map.regions ?? [])]) if (!hasNote(p)) missing.push(id + ": " + p.name);
    }
    for (const [id, route] of Object.entries(data.routes)) {
      if (!JOHN_IDS.has(id)) continue;
      for (const p of route.stops) if (!hasNote(p)) missing.push(id + ": " + p.name);
    }
    expect(missing).toEqual([]);
  });
});

describe("map legends stay collapsed until tapped", () => {
  it("hides the legend body while the details element is closed", () => {
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(css).toContain('details[data-testid="map-legend"]:not([open]) > .map-legend-body { display: none; }');
  });
});
