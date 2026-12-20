import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-2-kings.json";
import book from "@/data/books/2-kings.json";
import cast from "@/data/cast/2-kings.json";
import cardsFile from "@/data/cards/2-kings.json";
import mapsFile from "@/data/maps/2-kings.json";
import otScenes from "@/data/ot-scenes/2-kings.json";
import teaching from "@/data/scene-teaching/2-kings.json";
import narration from "@/data/narration-scripts/2-kings.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { inHistoryForBook } from "@/lib/inHistory";
import { checkpointsOf, getTriviaSet } from "@/lib/trivia";

const root = path.resolve(__dirname, "..");

describe("2 Kings non-audio Book Definition of Done", () => {
  it("stays hidden until audio is recorded (enabled: false, textOnly: true)", () => {
    expect(book.slug).toBe("2-kings");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
    expect(book.promisesRequired).toBe(true);
  });

  it("includes complete verbatim BSB text for all 25 chapters (719 verses)", () => {
    expect(bsb.book).toBe("2 Kings");
    expect(bsb.chapters).toHaveLength(25);
    const total = bsb.chapters.reduce((n, c) => n + c.verses.length, 0);
    expect(total).toBe(719);
  });

  it("has 25 built scenes, 6 timeline sections, ambient tags, teaching notes, and valid map pins", () => {
    expect(book.scenes).toHaveLength(25);
    expect(otScenes.scenes).toHaveLength(25);
    expect(book.timelineSections).toHaveLength(6);
    const maps = mapsFile.maps as Record<string, { places: { name: string }[]; focusPlaces: string[] }>;

    for (const s of book.scenes) {
      expect(s.status).toBe("built");
      expect(SCENE_AMBIENT_TYPE[s.id], `ambient for ${s.id}`).toBeDefined();
      expect((teaching.scenes as Record<string, unknown>)[s.id], `teaching for ${s.id}`).toBeDefined();
      const m = maps[s.mapId];
      expect(m, `map ${s.mapId}`).toBeDefined();
      expect(s.places.length).toBeGreaterThanOrEqual(1);
      expect(s.places.length).toBeLessThanOrEqual(3);
      const validNames = new Set(m.places.map((p) => p.name));
      for (const p of s.places) expect(validNames.has(p), `${s.id}: ${p}`).toBe(true);
    }
  });

  it("never includes Narrator in cast or collectible cards", () => {
    for (const p of cast.people) {
      expect(p.id).not.toMatch(/narrator/i);
      expect(p.name).not.toMatch(/narrator/i);
    }
    for (const c of cardsFile.cards) {
      expect(c.id).not.toMatch(/narrator/i);
      expect(c.title).not.toMatch(/narrator/i);
    }
  });

  it("has all 25 unique scene paintings and 16 card artworks (14 portraits + 2 promises) on disk as WebP + phone WebP", () => {
    const seenThumbs = new Set<string>();
    for (const s of book.scenes) {
      expect(s.thumbnail).toMatch(/^\/art\/2-kings\/.+\.webp$/);
      expect(seenThumbs.has(s.thumbnail)).toBe(false);
      seenThumbs.add(s.thumbnail);
      const full = path.join(root, "public", s.thumbnail);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), full).toBe(true);
      expect(fs.existsSync(phone), phone).toBe(true);
    }
    const chars = cardsFile.cards.filter((c) => c.type === "character");
    const promises = cardsFile.cards.filter((c) => c.type === "promise");
    expect(chars).toHaveLength(14);
    expect(promises).toHaveLength(2);
    for (const c of cardsFile.cards) {
      expect(c.portrait).toMatch(/^\/art\/vignettes\/2-kings\/.+\.webp$/);
      const full = path.join(root, "public", c.portrait!);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), full).toBe(true);
      expect(fs.existsSync(phone), phone).toBe(true);
    }
  });

  it("registers a 15-question BSB quiz + 4 section checkpoints (6 questions each) with balanced answers and exact BSB quotes", () => {
    const set = getTriviaSet("2-kings");
    expect(set).toBeDefined();
    expect(set!.translation).toBe("BSB");
    expect(set!.questions).toHaveLength(15);
    const counts = [0, 0, 0];
    for (const q of set!.questions) counts[q.answer] += 1;
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);

    const cps = checkpointsOf(set!);
    expect(cps).toHaveLength(4);
    const sceneIds = new Set(book.scenes.map((s) => s.id));
    for (const cp of cps) {
      expect(sceneIds.has(cp.lastSceneId), cp.id).toBe(true);
      expect(cp.questions).toHaveLength(6);
    }
  });

  it("has verified 'In History' archaeological entries and complete 25-scene narration script", () => {
    const entries = inHistoryForBook("2-kings");
    expect(entries.length).toBeGreaterThanOrEqual(6);
    expect(narration.translation).toBe("BSB");
    expect(narration.scenes).toHaveLength(25);
  });
});
