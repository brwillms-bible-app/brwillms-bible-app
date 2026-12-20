import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getTriviaSet, checkpointsOf, TRIVIA_OPTION_COUNT } from "@/lib/trivia";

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
  people: { id: string; name: string; sceneIds: string[] }[];
};

describe("2 Chronicles non-audio Definition of Done", () => {
  const bsb = readJson<BsbBook>("src/data/bsb-2-chronicles.json");
  const book = readJson<BookIndex>("src/data/books/2-chronicles.json");
  const otScenes = readJson<{ scenes: { id: string; image?: string }[] }>("src/data/ot-scenes/2-chronicles.json");
  const mapsFile = readJson<MapsFile>("src/data/maps/2-chronicles.json");
  const cardsFile = readJson<CardsFile>("src/data/cards/2-chronicles.json");
  const castFile = readJson<CastFile>("src/data/cast/2-chronicles.json");

  it("keeps textOnly=true and enabled=false while audio is held, with 36 BSB chapters and 21 scenes", () => {
    expect(bsb.chapters).toHaveLength(36);
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
    expect(book.scenes).toHaveLength(21);
    expect(otScenes.scenes).toHaveLength(21);
    expect(book.timelineSections).toHaveLength(6);
    expect(book.timelineSections[0].fromSceneId).toBe(book.scenes[0].id);
    expect(book.discussions.length).toBeGreaterThanOrEqual(22);
  });

  it("never includes char-narrator in cast or collectible cards", () => {
    expect(castFile.people.some((p) => p.id.includes("narrator"))).toBe(false);
    expect(cardsFile.cards.some((c) => c.id.includes("narrator") || c.characterId === "narrator")).toBe(false);
  });

  it("matches exact BSB text on glance keyVerse (2 Chronicles 7:14)", () => {
    const ch7 = bsb.chapters.find((c) => c.chapter === 7);
    const v14 = ch7?.verses.find((v) => v.verse === 14)?.text;
    expect(book.glance.keyVerse.ref).toBe("2 Chronicles 7:14");
    expect(book.glance.keyVerse.text).toBe(v14);
  });

  it("wires 5 maps (strictly 2-3 focus labels each) and 2 routes across all 21 scenes", () => {
    expect(book.overviewMapIds).toHaveLength(5);
    expect(book.overviewRouteIds).toHaveLength(2);
    for (const id of book.overviewMapIds) {
      const m = mapsFile.maps[id];
      expect(m, id).toBeDefined();
      const labels = m.focusPlaces?.length ?? m.places.length;
      expect(labels).toBeGreaterThanOrEqual(2);
      expect(labels).toBeLessThanOrEqual(3);
    }
    for (const id of book.overviewRouteIds) {
      const r = mapsFile.routes[id];
      expect(r, id).toBeDefined();
      expect(r.path.length).toBeGreaterThan(1);
    }
    for (const s of book.scenes) {
      expect(s.mapId, s.id).toBeTruthy();
      const m = mapsFile.maps[s.mapId!];
      expect(m, s.id).toBeDefined();
      expect(s.places?.length ?? 0).toBeGreaterThanOrEqual(2);
      expect(s.places?.length ?? 0).toBeLessThanOrEqual(3);
      const validNames = new Set(m.places.map((p) => p.name));
      for (const p of s.places ?? []) expect(validNames.has(p), s.id + ": " + p).toBe(true);
    }
  });

  it("has all 21 unique scene paintings, 15 character portraits, and 2 promise cards on disk as WebP + phone WebP", () => {
    for (const s of book.scenes) {
      expect(s.thumbnail).toMatch(/^\/art\/2-chronicles\/.+\.webp$/);
      const full = path.join(root, "public", s.thumbnail);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), full).toBe(true);
      expect(fs.existsSync(phone), phone).toBe(true);
    }
    for (const s of otScenes.scenes) {
      expect(s.image).toMatch(/^\/art\/2-chronicles\/.+\.webp$/);
    }
    const chars = cardsFile.cards.filter((c) => c.type === "character");
    const promises = cardsFile.cards.filter((c) => c.type === "promise");
    expect(chars).toHaveLength(15);
    expect(promises).toHaveLength(2);
    for (const c of cardsFile.cards) {
      expect(c.portrait).toMatch(/^\/art\/vignettes\/2-chronicles\/.+\.webp$/);
      const full = path.join(root, "public", c.portrait!);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), full).toBe(true);
      expect(fs.existsSync(phone), phone).toBe(true);
    }
  });

  it("registers a 15-question BSB quiz + 3 section checkpoints (6 questions each) with exact BSB quotes", () => {
    const set = getTriviaSet("2-chronicles");
    expect(set).toBeDefined();
    expect(set!.translation).toBe("BSB");
    expect(set!.questions).toHaveLength(15);
    const counts = [0, 0, 0];
    for (const q of set!.questions) counts[q.answer] += 1;
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);

    const cps = checkpointsOf(set!);
    expect(cps).toHaveLength(3);
    const sceneIds = new Set(book.scenes.map((s) => s.id));
    const allQs = [...set!.questions, ...cps.flatMap((c) => c.questions)];
    for (const c of cps) {
      expect(sceneIds.has(c.lastSceneId), c.id).toBe(true);
      expect(c.questions.length).toBeGreaterThanOrEqual(5);
      expect(c.questions.length).toBeLessThanOrEqual(8);
    }
    for (const q of allQs) {
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
      expect(new Set(q.options).size).toBe(TRIVIA_OPTION_COUNT);
      const ch = bsb.chapters.find((c) => c.chapter === q.proof.chapter);
      const text = (ch?.verses ?? [])
        .filter((v) => v.verse >= q.proof.verseStart && v.verse <= q.proof.verseEnd)
        .map((v) => v.text)
        .join(" ");
      expect(text, q.id).toContain(q.proof.quote);
      expect(q.proof.quote, q.id).not.toMatch(/["']/);
    }
  });
});
