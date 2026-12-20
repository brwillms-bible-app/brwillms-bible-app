import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getTriviaSet, checkpointsOf, TRIVIA_OPTION_COUNT } from "@/lib/trivia";
import { inHistoryForBook } from "@/lib/inHistory";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";

const root = path.resolve(__dirname, "..");
const readJson = <T,>(rel: string): T => JSON.parse(fs.readFileSync(path.join(root, rel), "utf8")) as T;

type BsbBook = { book: string; chapters: { chapter: number; verses: { verse: number; text: string }[] }[] };
type BookIndex = {
  slug: string;
  enabled: boolean;
  textOnly?: boolean;
  timelineIds: string[];
  timelineSections: { id: string; label: string; fromSceneId: string }[];
  overviewMapIds: string[];
  overviewRouteIds: string[];
  glance: { keyVerse: { ref: string; text: string } };
  discussions: { id: string; prompt: string; scope?: string; sceneId?: string }[];
  scenes: { id: string; order: number; reference: string; thumbnail: string; mapId?: string; places?: string[]; status: string }[];
};
type MapsFile = {
  maps: Record<string, { title: string; focusPlaces?: string[]; places: { name: string; lng: number; lat: number }[] }>;
  routes: Record<string, { title: string; stops: { name: string }[]; path: [number, number][] }>;
};
type CardsFile = {
  bookId: string;
  cards: { id: string; title: string; type: string; characterId?: string; portrait?: string; keyMoment?: string }[];
};
type CastFile = {
  people: { id: string; name: string; role: string; sceneIds: string[] }[];
};
type NarrationFile = {
  _note: string;
  pronunciationRules?: { word: string; phonetic: string; rule: string }[];
  scenes: { sceneId: string; segments: { speaker: string; text: string }[] }[];
};

describe("Job non-audio Definition of Done", () => {
  const bsb = readJson<BsbBook>("src/data/bsb-job.json");
  const book = readJson<BookIndex>("src/data/books/job.json");
  const cast = readJson<CastFile>("src/data/cast/job.json");
  const otScenes = readJson<{ scenes: { id: string; image?: string }[] }>("src/data/ot-scenes/job.json");
  const mapsFile = readJson<MapsFile>("src/data/maps/job.json");
  const cardsFile = readJson<CardsFile>("src/data/cards/job.json");
  const narration = readJson<NarrationFile>("src/data/narration-scripts/job.json");

  it("extracts all 42 chapters and 1,070 verses of Job verbatim", () => {
    expect(bsb.book).toBe("Job");
    expect(bsb.chapters).toHaveLength(42);
    const total = bsb.chapters.reduce((sum, c) => sum + c.verses.length, 0);
    expect(total).toBe(1070);
  });

  it("is registered as enabled: false and textOnly: true", () => {
    expect(book.slug).toBe("job");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
    expect(book.scenes).toHaveLength(14);
    expect(otScenes.scenes).toHaveLength(14);
  });

  it("never includes Narrator in cast or collectible character cards", () => {
    expect(cast.people.some((p) => /narrator/i.test(p.id) || /narrator/i.test(p.name))).toBe(false);
    expect(cardsFile.cards.some((c) => /narrator/i.test(c.id) || /narrator/i.test(c.title))).toBe(false);
    expect(cardsFile.cards.filter((c) => c.type === "character")).toHaveLength(6);
    expect(cardsFile.cards.filter((c) => c.type === "promise")).toHaveLength(2);
  });

  it("has WebP + phone WebP assets on disk for every scene and card", () => {
    for (const s of book.scenes) {
      const full = path.join(root, "public", s.thumbnail);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.existsSync(phone)).toBe(true);
      expect(SCENE_AMBIENT_TYPE[s.id]).toBeTruthy();
    }
    for (const c of cardsFile.cards) {
      const full = path.join(root, "public", c.portrait!);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.existsSync(phone)).toBe(true);
    }
  });

  it("wires maps, routes, and verified In History entries", () => {
    expect(Object.keys(mapsFile.maps)).toHaveLength(3);
    expect(Object.keys(mapsFile.routes)).toHaveLength(2);
    const hist = inHistoryForBook("job");
    expect(hist.length).toBeGreaterThanOrEqual(4);
    for (const h of hist) {
      expect(h.limits.length).toBeGreaterThan(20);
    }
  });

  it("has a complete BSB quiz (15 questions) and 4 section checkpoints", () => {
    const set = getTriviaSet("job");
    expect(set).toBeTruthy();
    expect(set!.questions).toHaveLength(15);
    for (const q of set!.questions) {
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
    }
    const cps = checkpointsOf(set!);
    expect(cps).toHaveLength(4);
  });

  it("documents Barry's Job pronunciation rule (long O, rhymes with 'robe')", () => {
    expect(narration._note).toMatch(/long O/i);
    expect(narration._note).toMatch(/robe/i);
    expect(narration.pronunciationRules?.[0]?.word).toBe("Job");
    expect(narration.pronunciationRules?.[0]?.phonetic).toBe("Jobe");
  });
});
