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
  timelineSections: { id: string; label: string; fromSceneId: string }[];
  overviewMapIds: string[];
  overviewRouteIds: string[];
  discussions: { id: string }[];
  scenes: { id: string; thumbnail: string; castIds: string[] }[];
};
type MapsFile = { maps: Record<string, unknown>; routes: Record<string, unknown> };
type CardsFile = { cards: { id: string; title: string; type: string; portrait?: string }[] };
type CastFile = { people: { id: string; name: string }[] };

describe("Daniel non-audio Definition of Done", () => {
  const bsb = readJson<BsbBook>("src/data/bsb-daniel.json");
  const book = readJson<BookIndex>("src/data/books/daniel.json");
  const cast = readJson<CastFile>("src/data/cast/daniel.json");
  const otScenes = readJson<{ scenes: { id: string }[] }>("src/data/ot-scenes/daniel.json");
  const mapsFile = readJson<MapsFile>("src/data/maps/daniel.json");
  const cardsFile = readJson<CardsFile>("src/data/cards/daniel.json");
  const scriptsFile = readJson<{ scenes: { sceneId: string; segments: { speaker: string; text: string }[] }[] }>(
    "src/data/narration-scripts/daniel.json",
  );

  it("has all 12 official BSB chapters (357 verses), verbatim, and is hidden/textOnly until audio", () => {
    expect(bsb.book).toBe("Daniel");
    expect(bsb.chapters).toHaveLength(12);
    expect(bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0)).toBe(357);
    const off = new Map<string, string>();
    for (const line of fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8").split("\n")) {
      const m = /^Daniel (\d+):(\d+)\t(.*)$/.exec(line.replace(/\r$/, ""));
      if (m) off.set(`${m[1]}:${m[2]}`, m[3].trim());
    }
    expect(off.size).toBe(357);
    for (const ch of bsb.chapters) for (const v of ch.verses) expect(v.text).toBe(off.get(`${ch.chapter}:${v.verse}`));
    expect(book.slug).toBe("daniel");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
  });

  it("has 12 curated scenes and discussions", () => {
    expect(book.scenes).toHaveLength(12);
    expect(otScenes.scenes).toHaveLength(12);
    expect(book.discussions.length).toBeGreaterThanOrEqual(5);
  });

  it("never includes Narrator in cast, scenes, or collectible cards", () => {
    expect(cast.people).toHaveLength(6);
    for (const p of cast.people) {
      expect(p.id).not.toMatch(/narrator/i);
      expect(p.name).not.toMatch(/narrator/i);
    }
    expect(cardsFile.cards).toHaveLength(9);
    expect(cardsFile.cards.filter((c) => c.type === "character")).toHaveLength(6);
    expect(cardsFile.cards.filter((c) => c.type === "promise")).toHaveLength(3);
    for (const c of cardsFile.cards) {
      expect(c.id).not.toMatch(/narrator/i);
      expect(c.title).not.toMatch(/narrator/i);
    }
    for (const s of book.scenes) for (const c of s.castIds) expect(c).not.toMatch(/narrator/i);
  });

  it("has WebP and -phone.webp assets on disk for every scene and card", () => {
    for (const s of book.scenes) {
      expect(s.thumbnail.endsWith(".webp")).toBe(true);
      const full = path.join(root, "public", s.thumbnail);
      expect(fs.existsSync(full), s.thumbnail).toBe(true);
      expect(fs.existsSync(full.replace(/\.webp$/, "-phone.webp"))).toBe(true);
    }
    for (const c of cardsFile.cards) {
      expect(c.portrait?.endsWith(".webp")).toBe(true);
      const full = path.join(root, "public", c.portrait!);
      expect(fs.existsSync(full), c.portrait!).toBe(true);
      expect(fs.existsSync(full.replace(/\.webp$/, "-phone.webp"))).toBe(true);
    }
  });

  it("wires maps, routes, ambient tags, In History notes, quiz, and narration scripts cleanly", () => {
    expect(book.overviewMapIds).toHaveLength(4);
    expect(book.overviewRouteIds).toHaveLength(2);
    for (const id of book.overviewMapIds) expect(mapsFile.maps[id]).toBeDefined();
    for (const id of book.overviewRouteIds) expect(mapsFile.routes[id]).toBeDefined();
    for (const s of book.scenes) expect(SCENE_AMBIENT_TYPE[s.id], s.id).toBeDefined();

    const hist = inHistoryForBook("daniel");
    expect(hist.length).toBeGreaterThanOrEqual(5);
    for (const h of hist) expect(`${h.title} ${h.summary}`).not.toMatch(/\bproof\b/i);

    const trivia = getTriviaSet("daniel");
    expect(trivia).toBeDefined();
    expect(trivia!.questions).toHaveLength(15);
    for (const q of trivia!.questions) {
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
      expect(Array.isArray(q.topics) && q.topics.length > 0).toBe(true);
    }
    expect(checkpointsOf(trivia!)).toHaveLength(3);

    expect(scriptsFile.scenes).toHaveLength(12);
    for (const sc of scriptsFile.scenes) expect(sc.segments.length).toBeGreaterThan(0);
  });
});
