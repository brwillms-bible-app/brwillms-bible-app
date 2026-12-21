import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  IN_HISTORY_BOOKS,
  IN_HISTORY_ENTRIES,
  inHistoryForBook,
  inHistoryForMapPin,
  inHistoryForMapPlaces,
  inHistoryForPerson,
  inHistoryForScene,
} from "@/lib/inHistory";

const DATA_ROOT = path.resolve(process.cwd(), "src/data");
const FORBIDDEN_OVERCLAIM = /\b(?:proof|proves|proven)\b|confirmed as fact/i;

function readJson<T>(relPath: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_ROOT, relPath), "utf8")) as T;
}

function builtSceneIdsForBook(book: string): Set<string> {
  const data = readJson<{ scenes: { id: string; status?: string }[] }>(`books/${book}.json`);
  return new Set(data.scenes.filter((s) => s.status === "built").map((s) => s.id));
}

function castIdsForBook(book: string): Set<string> {
  const data = readJson<
    { id: string }[] | { people?: { id: string }[]; characters?: { id: string }[] }
  >(`cast/${book}.json`);
  const list = Array.isArray(data) ? data : (data.people ?? data.characters ?? []);
  return new Set(list.map((p) => p.id));
}

function mapPlaceNamesForBook(book: string): Set<string> {
  const names = new Set<string>();
  const coreMaps = readJson<Record<string, { places?: { name: string }[] }>>("maps.json");
  const coreEntries = (coreMaps as { maps?: Record<string, { places?: { name: string }[] }> }).maps ?? coreMaps;

  // Book-specific OT map file if present
  const otMapPath = path.join(DATA_ROOT, "maps", `${book}.json`);
  if (fs.existsSync(otMapPath)) {
    const otData = JSON.parse(fs.readFileSync(otMapPath, "utf8")) as {
      maps?: Record<string, { places?: { name: string }[] }>;
    };
    const mapsObj = otData.maps ?? (otData as unknown as Record<string, { places?: { name: string }[] }>);
    for (const m of Object.values(mapsObj)) {
      for (const p of m?.places ?? []) names.add(p.name);
    }
  }

  // Core maps belonging to Genesis / Luke / John
  const coreMapIdsByBook: Record<string, string[]> = {
    genesis: ["ancient-near-east", "canaan", "egypt", "table-of-nations", "primeval-near-east"],
    luke: ["galilee-judea", "bethlehem", "luke-galilee", "luke-jerusalem-emmaus"],
    john: ["john-land", "john-galilee", "john-samaria", "john-jerusalem"],
  };
  for (const mapId of coreMapIdsByBook[book] ?? []) {
    for (const p of coreEntries[mapId]?.places ?? []) names.add(p.name);
  }
  return names;
}

describe("In History historical witnesses & archaeology", () => {
  it("covers all 8 open books plus Numbers with verified entries", () => {
    expect([...IN_HISTORY_BOOKS].sort()).toEqual(["1-chronicles","1-corinthians","1-john","1-kings","1-peter","1-samuel","1-thessalonians","1-timothy","2-chronicles","2-corinthians","2-john","2-kings","2-peter","2-samuel","2-thessalonians","2-timothy","3-john","acts","amos","colossians","daniel","deuteronomy","ecclesiastes","ephesians","esther","exodus","ezekiel","ezra","galatians","genesis","habakkuk","haggai","hebrews","hosea","isaiah","james","jeremiah","job","joel","john","jonah","joshua","jude","judges","lamentations","leviticus","luke","malachi","mark","matthew","micah","nahum","nehemiah","numbers","obadiah","philemon","philippians","proverbs","psalms","revelation","romans","ruth","song-of-solomon","titus","zechariah","zephaniah"]);
    for (const book of IN_HISTORY_BOOKS) {
      const bookEntries = inHistoryForBook(book);
      expect(bookEntries.length, `expected In History entries for ${book}`).toBeGreaterThanOrEqual(3);
      expect(
        bookEntries.some((e) => (e.sceneIds?.length ?? 0) > 0),
        `expected scene-linked In History entry in ${book}`,
      ).toBe(true);
      expect(
        bookEntries.some((e) => (e.personIds?.length ?? 0) > 0),
        `expected person-linked In History entry in ${book}`,
      ).toBe(true);
      expect(
        bookEntries.some((e) => (e.mapPins?.length ?? 0) > 0),
        `expected map-pin-linked In History entry in ${book}`,
      ).toBe(true);
    }
  });

  it("ensures every entry has unique id and complete source, date, summary, and limits", () => {
    const ids = new Set<string>();
    for (const entry of IN_HISTORY_ENTRIES) {
      expect(ids.has(entry.id), `duplicate entry id ${entry.id}`).toBe(false);
      ids.add(entry.id);
      expect(entry.title.trim().length, `title on ${entry.id}`).toBeGreaterThan(3);
      expect(entry.source.trim().length, `source on ${entry.id}`).toBeGreaterThan(5);
      expect(entry.date.trim().length, `date on ${entry.id}`).toBeGreaterThan(3);
      expect(entry.summary.trim().length, `summary on ${entry.id}`).toBeGreaterThan(30);
      expect(entry.limits.trim().length, `limits on ${entry.id}`).toBeGreaterThan(20);
      const totalLinks =
        (entry.sceneIds?.length ?? 0) +
        (entry.personIds?.length ?? 0) +
        (entry.mapPins?.length ?? 0);
      expect(totalLinks, `entry ${entry.id} must link to at least one scene, person, or map pin`).toBeGreaterThan(0);
    }
  });

  it("never uses forbidden overclaiming language ('proof', 'proves', 'proven')", () => {
    for (const entry of IN_HISTORY_ENTRIES) {
      for (const field of [entry.title, entry.source, entry.date, entry.summary, entry.limits]) {
        expect(field, `overclaim found in ${entry.id}`).not.toMatch(FORBIDDEN_OVERCLAIM);
      }
    }
    const componentSource = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/InHistorySection.tsx"),
      "utf8",
    );
    expect(componentSource).not.toMatch(FORBIDDEN_OVERCLAIM);
  });

  it("every referenced sceneId, personId, and mapPin matches real app data", () => {
    for (const book of IN_HISTORY_BOOKS) {
      const validScenes = builtSceneIdsForBook(book);
      const validPeople = castIdsForBook(book);
      const validPlaces = mapPlaceNamesForBook(book);

      for (const entry of inHistoryForBook(book)) {
        for (const sceneId of entry.sceneIds ?? []) {
          expect(validScenes.has(sceneId), `invalid sceneId "${sceneId}" in ${entry.id} (${book})`).toBe(true);
        }
        for (const personId of entry.personIds ?? []) {
          expect(validPeople.has(personId), `invalid personId "${personId}" in ${entry.id} (${book})`).toBe(true);
        }
        for (const pin of entry.mapPins ?? []) {
          expect(validPlaces.has(pin), `invalid mapPin "${pin}" in ${entry.id} (${book})`).toBe(true);
        }
      }
    }
  });

  it("lookup helpers return exact matches and stay empty where no find applies", () => {
    expect(inHistoryForScene("the-pool-of-bethesda").map((e) => e.id)).toContain("john-pool-of-bethesda");
    expect(inHistoryForPerson("john", "pilate").map((e) => e.id)).toContain("john-pilate-stone");
    expect(inHistoryForMapPin("joshua", "Jericho").map((e) => e.id)).toContain("josh-jericho-tell-es-sultan");
    expect(inHistoryForMapPlaces("john", ["Pool of Bethesda", "Pool of Siloam"]).length).toBe(2);
    expect(inHistoryForScene("creation-light")).toEqual([]);
    expect(inHistoryForPerson("genesis", "adam")).toEqual([]);
  });
});
