import { describe, expect, it } from "vitest";
import { getRawBookIndex, getBookIndex } from "@/lib/books";
import { getScene, maps, routes } from "@/lib/content";

/** Abraham–Jacob–Joseph scenes set in Canaan (not long-haul, Ur, Haran, or Egypt). */
const CANAAN_SCENES = [
  "abram-lot-separate",
  "melchizedek-blesses",
  "covenant-promise",
  "hagar-god-who-sees",
  "a-new-name",
  "promise-of-isaac",
  "visitors-at-the-tent",
  "the-mob-at-lots-door",
  "lot-flees-sodom",
  "lot-in-the-cave",
  "abimelech-and-abraham",
  "the-promised-son",
  "binding-of-isaac",
  "burial-at-machpelah",
  "abrahams-rest",
  "two-brothers",
  "the-promise-renewed",
  "isaac-and-rebekah-at-gerar",
  "isaac-and-the-wells",
  "the-stolen-blessing",
  "the-dream-at-bethel",
  "covenant-at-mizpah",
  "jacob-wrestles",
  "brothers-reconcile",
  "dinah-and-shechem",
  "return-to-bethel",
  "rachel-and-benjamin",
  "reuben-and-bilhah",
  "jacobs-twelve-sons",
  "joseph-to-egypt",
  "judah-and-tamar",
] as const;

/** Long-haul, Ur, Haran, or Egypt scenes that should stay on the wide map. */
const WIDE_MAP_SCENES = [
  "ur-to-haran",
  "abram-in-egypt",
  "rebekah-at-the-well",
  "rebekah-goes-to-isaac",
  "jacob-flees",
  "rachel-at-the-well",
  "it-was-leah",
  "sons-in-paddan-aram",
  "jacobs-flocks",
  "jacob-leaves-laban",
  "esaus-line",
  "jacob-goes-to-egypt",
  "joseph-buries-jacob",
] as const;

const REQUIRED_PLACE_NAMES = [
  "Shechem",
  "Bethel",
  "Ai (traditional site)",
  "Hebron / Mamre",
  "Beersheba",
  "Salem / Moriah (traditional site)",
  "Gerar",
  "Dead Sea",
  "Sodom (approximate site)",
  "Peniel / Jabbok",
  "Mizpah (Gilead)",
  "Dothan",
] as const;

describe("Canaan close-up map", () => {
  it("adds a close-up hill-country map in the john-land pattern", () => {
    const map = maps.canaan;
    expect(map).toBeDefined();
    expect(map.title).toBe("The Hill Country of Canaan");
    expect(map.zoom).toBeGreaterThanOrEqual(8);
    expect(map.zoom).toBeLessThanOrEqual(9);
    expect(map.center[0]).toBeCloseTo(35.25, 1);
    expect(map.center[1]).toBeCloseTo(31.75, 1);
    expect(map.context).toMatch(/Shechem/);
    expect(map.context).toMatch(/Beersheba/);
    expect(map.context).toMatch(/traditional or approximate/i);
    const names = map.places.map((p) => p.name);
    for (const name of REQUIRED_PLACE_NAMES) {
      expect(names, name).toContain(name);
    }
  });

  it("gives every new Canaan place a short note with a Genesis reference", () => {
    const map = maps.canaan;
    expect(map.places.length).toBeGreaterThanOrEqual(REQUIRED_PLACE_NAMES.length);
    for (const place of map.places) {
      expect(place.lng, place.name).toBeGreaterThan(34);
      expect(place.lng, place.name).toBeLessThan(37);
      expect(place.lat, place.name).toBeGreaterThan(30.5);
      expect(place.lat, place.name).toBeLessThan(33);
      expect(place.x, place.name).toBeGreaterThanOrEqual(0);
      expect(place.x, place.name).toBeLessThanOrEqual(100);
      expect(place.y, place.name).toBeGreaterThanOrEqual(0);
      expect(place.y, place.name).toBeLessThanOrEqual(100);
      expect(place.note, place.name).toBeTruthy();
      expect(place.note, place.name).toMatch(/Genesis \d+/);
    }
    const sodom = map.places.find((p) => p.name === "Sodom (approximate site)")!;
    expect(sodom.note).toMatch(/cities of the plain/);
    expect(sodom.note).toMatch(/Genesis 13:12/);
    expect(sodom.note).toMatch(/approximate/i);
    expect(sodom.note).not.toMatch(/gore|blood|rape|violat/i);
    const shechem = map.places.find((p) => p.name === "Shechem")!;
    expect(shechem.lng).toBeCloseTo(35.28, 2);
    expect(shechem.lat).toBeCloseTo(32.21, 2);
    const bethel = map.places.find((p) => p.name === "Bethel")!;
    expect(bethel.note).toMatch(/ladder/);
    expect(bethel.note).not.toMatch(/stairway/i);
  });

  it("keeps the book hub default on the wide map", () => {
    const ane = maps["ancient-near-east"];
    expect(ane.title).toBe("The Ancient Near East");
    expect(ane.places.length).toBe(9);
    expect(getRawBookIndex("genesis")?.mapId).toBe("ancient-near-east");
    expect(getBookIndex("genesis")?.mapId).toBe("ancient-near-east");
  });
});

describe("Canaan scene map assignments", () => {
  it("repoints Canaan-set Abraham–Jacob–Joseph scenes to the close-up map", () => {
    const raw = getRawBookIndex("genesis")!;
    for (const id of CANAAN_SCENES) {
      expect(getScene(id)?.mapId, id).toBe("canaan");
      expect(raw.scenes.find((s) => s.id === id)?.mapId, id).toBe("canaan");
    }
  });

  it("keeps long-haul, Ur, Haran, and Egypt-journey scenes on the wide map, and Abram's call on the Ancient Near East map", () => {
    for (const id of WIDE_MAP_SCENES) {
      expect(getScene(id)?.mapId, id).toBe("ancient-near-east");
    }
    const called = getScene("abram-called");
    expect(called?.mapId).toBe("ancient-near-east");
    expect(called?.mapRoute).toBe("haran-to-shechem");
    const rawCalled = getRawBookIndex("genesis")!.scenes.find((s) => s.id === "abram-called");
    expect(rawCalled?.mapId).toBe("ancient-near-east");
    expect(rawCalled?.mapRouteId).toBe("haran-to-shechem");
    expect(getScene("creation-light")?.mapId).toBe("primeval-near-east");
    expect(getScene("ur-to-haran")?.mapRoute).toBe("ur-to-haran");
    expect(getScene("jacob-flees")?.mapRoute).toBe("beersheba-to-haran");
    expect(getScene("jacob-leaves-laban")?.mapRoute).toBe("haran-to-peniel");
  });
});
