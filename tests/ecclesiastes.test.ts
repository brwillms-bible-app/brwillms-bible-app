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
  scenes: { sceneId: string; segments: { speaker: string; text: string }[] }[];
};

describe("Ecclesiastes non-audio Definition of Done", () => {
  const bsb = readJson<BsbBook>("src/data/bsb-ecclesiastes.json");
  const book = readJson<BookIndex>("src/data/books/ecclesiastes.json");
  const cast = readJson<CastFile>("src/data/cast/ecclesiastes.json");
  const otScenes = readJson<{ scenes: { id: string; image?: string }[] }>("src/data/ot-scenes/ecclesiastes.json");
  const mapsFile = readJson<MapsFile>("src/data/maps/ecclesiastes.json");
  const cardsFile = readJson<CardsFile>("src/data/cards/ecclesiastes.json");
  const narration = readJson<NarrationFile>("src/data/narration-scripts/ecclesiastes.json");

  it("extracts all 12 chapters and 222 verses of Ecclesiastes verbatim", () => {
    expect(bsb.book).toBe("Ecclesiastes");
    expect(bsb.chapters).toHaveLength(12);
    const total = bsb.chapters.reduce((sum, c) => sum + c.verses.length, 0);
    expect(total).toBe(222);
  });

  it("is registered as enabled: false and textOnly: true with 12 scenes", () => {
    expect(book.slug).toBe("ecclesiastes");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
    expect(book.scenes).toHaveLength(12);
    expect(otScenes.scenes).toHaveLength(12);
  });

  it("never includes Narrator in cast or collectible character cards", () => {
    expect(cast.people.some((p) => /narrator/i.test(p.id) || /narrator/i.test(p.name))).toBe(false);
    expect(cardsFile.cards.some((c) => /narrator/i.test(c.id) || /narrator/i.test(c.title))).toBe(false);
    expect(cardsFile.cards.filter((c) => c.type === "character")).toHaveLength(4);
    expect(cardsFile.cards.filter((c) => c.type === "promise")).toHaveLength(3);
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
      expect(c.portrait).toBeTruthy();
      const full = path.join(root, "public", c.portrait!);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.existsSync(phone)).toBe(true);
    }
  });

  it("wires maps, routes, and verified In History witnesses", () => {
    expect(Object.keys(mapsFile.maps)).toHaveLength(4);
    expect(Object.keys(mapsFile.routes)).toHaveLength(2);
    for (const id of book.overviewMapIds) expect(mapsFile.maps[id]).toBeTruthy();
    for (const id of book.overviewRouteIds) expect(mapsFile.routes[id]).toBeTruthy();

    const hist = inHistoryForBook("ecclesiastes");
    expect(hist.length).toBeGreaterThanOrEqual(5);
    for (const entry of hist) {
      expect(entry.source).toBeTruthy();
      expect(entry.date).toBeTruthy();
      expect(entry.limits).toBeTruthy();
      expect(/\bproof\b/i.test(entry.title)).toBe(false);
    }
  });

  it("has verbatim BSB trivia questions + checkpoints tagged with Nave's topics", () => {
    const set = getTriviaSet("ecclesiastes");
    expect(set).toBeTruthy();
    expect(set!.questions).toHaveLength(15);
    const cps = checkpointsOf(set!);
    expect(cps).toHaveLength(3);

    const allQs = [...set!.questions, ...cps.flatMap((cp) => cp.questions)];
    expect(allQs).toHaveLength(30);
    for (const q of allQs) {
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(TRIVIA_OPTION_COUNT);
      expect(q.topics && q.topics.length > 0).toBe(true);
      const ch = bsb.chapters.find((c) => c.chapter === q.proof.chapter)!;
      const expected = ch.verses
        .filter((v) => v.verse >= q.proof.verseStart && v.verse <= q.proof.verseEnd)
        .map((v) => v.text)
        .join(" ");
      expect(q.proof.quote).toBe(expected);
    }
  });

  it("has a complete narration script covering all 12 scenes", () => {
    expect(narration.scenes).toHaveLength(12);
    const totalSegments = narration.scenes.reduce((s, sc) => s + sc.segments.length, 0);
    expect(totalSegments).toBeGreaterThan(20);
  });
});
