import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { inHistoryForBook } from "@/lib/inHistory";
import { checkpointsOf, getTriviaSet, TRIVIA_OPTION_COUNT } from "@/lib/trivia";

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

describe("Esther non-audio Definition of Done", () => {
  const bsb = readJson<BsbBook>("src/data/bsb-esther.json");
  const book = readJson<BookIndex>("src/data/books/esther.json");
  const cast = readJson<CastFile>("src/data/cast/esther.json");
  const otScenes = readJson<{ scenes: { id: string; image?: string }[] }>("src/data/ot-scenes/esther.json");
  const mapsFile = readJson<MapsFile>("src/data/maps/esther.json");
  const cardsFile = readJson<CardsFile>("src/data/cards/esther.json");
  const scriptsFile = readJson<{ scenes: { sceneId: string; segments: { speaker: string; text: string }[] }[] }>(
    "src/data/narration-scripts/esther.json",
  );

  it("has all 10 official BSB chapters (167 verses) and is hidden/textOnly until audio", () => {
    expect(bsb.book).toBe("Esther");
    expect(bsb.chapters).toHaveLength(10);
    const totalVerses = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(totalVerses).toBe(167);
    expect(book.slug).toBe("esther");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
  });

  it("has 12 curated scenes, 6 timeline sections, and 5 discussions", () => {
    expect(book.scenes).toHaveLength(12);
    expect(otScenes.scenes).toHaveLength(12);
    expect(book.timelineSections.length).toBeGreaterThanOrEqual(5);
    expect(book.discussions.length).toBeGreaterThanOrEqual(5);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(cast.people).toHaveLength(8);
    for (const p of cast.people) {
      expect(p.id).not.toMatch(/narrator/i);
      expect(p.name).not.toMatch(/narrator/i);
    }
    expect(cardsFile.cards).toHaveLength(10);
    for (const c of cardsFile.cards) {
      expect(c.id).not.toMatch(/narrator/i);
      expect(c.title).not.toMatch(/narrator/i);
    }
  });

  it("has WebP and -phone.webp assets on disk for every scene and card", () => {
    for (const s of book.scenes) {
      expect(s.thumbnail.endsWith(".webp")).toBe(true);
      const full = path.join(root, "public", s.thumbnail);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), s.thumbnail).toBe(true);
      expect(fs.existsSync(phone), phone).toBe(true);
    }
    for (const c of cardsFile.cards) {
      expect(c.portrait?.endsWith(".webp")).toBe(true);
      const full = path.join(root, "public", c.portrait!);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), c.portrait!).toBe(true);
      expect(fs.existsSync(phone), phone).toBe(true);
    }
  });

  it("wires maps, routes, ambient tags, In History notes, quiz, and narration scripts cleanly", () => {
    expect(book.overviewMapIds).toHaveLength(4);
    expect(book.overviewRouteIds).toHaveLength(2);
    for (const id of book.overviewMapIds) expect(mapsFile.maps[id]).toBeDefined();
    for (const id of book.overviewRouteIds) expect(mapsFile.routes[id]).toBeDefined();

    for (const s of book.scenes) {
      expect(SCENE_AMBIENT_TYPE[s.id], s.id).toBeDefined();
    }

    const hist = inHistoryForBook("esther");
    expect(hist.length).toBeGreaterThanOrEqual(5);

    const trivia = getTriviaSet("esther");
    expect(trivia).toBeDefined();
    expect(trivia!.questions).toHaveLength(15);
    for (const q of trivia!.questions) {
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
    }
    expect(checkpointsOf(trivia!)).toHaveLength(3);

    expect(scriptsFile.scenes).toHaveLength(12);
    for (const sc of scriptsFile.scenes) {
      expect(sc.segments.length).toBeGreaterThan(0);
    }
  });
});
