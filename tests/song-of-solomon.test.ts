import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/song-of-solomon.json";
import bsb from "@/data/bsb-song-of-solomon.json";
import cardsFile from "@/data/cards/song-of-solomon.json";
import castFile from "@/data/cast/song-of-solomon.json";
import mapsFile from "@/data/maps/song-of-solomon.json";
import scriptsFile from "@/data/narration-scripts/song-of-solomon.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { inHistoryForBook } from "@/lib/inHistory";
import { checkpointsOf, getTriviaSet, TRIVIA_OPTION_COUNT } from "@/lib/trivia";

const root = path.resolve(__dirname, "..");

describe("Song of Solomon (non-audio Definition of Done)", () => {
  it("keeps Song of Solomon hidden (enabled: false, textOnly: true) with all 8 chapters and 117 BSB verses", () => {
    expect(book.slug).toBe("song-of-solomon");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
    expect(bsb.chapters).toHaveLength(8);
    const totalVerses = bsb.chapters.reduce((n, c) => n + c.verses.length, 0);
    expect(totalVerses).toBe(117);
  });

  it("has 10 scenes, 5 timeline sections, and zero Narrator in cast or cards", () => {
    expect(book.scenes).toHaveLength(10);
    expect(castFile.people).toHaveLength(5);
    for (const p of castFile.people) {
      expect(p.id).not.toMatch(/narrator/i);
      expect(p.name).not.toMatch(/narrator/i);
    }
    expect(cardsFile.cards).toHaveLength(7);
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
    for (const id of book.overviewMapIds) expect((mapsFile.maps as Record<string, unknown>)[id]).toBeDefined();
    for (const id of book.overviewRouteIds) expect((mapsFile.routes as Record<string, unknown>)[id]).toBeDefined();

    for (const s of book.scenes) {
      expect(SCENE_AMBIENT_TYPE[s.id], s.id).toBeDefined();
    }

    const hist = inHistoryForBook("song-of-solomon");
    expect(hist.length).toBeGreaterThanOrEqual(5);

    const trivia = getTriviaSet("song-of-solomon");
    expect(trivia).toBeDefined();
    expect(trivia!.questions).toHaveLength(15);
    for (const q of trivia!.questions) {
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
      expect(Array.isArray(q.topics) && q.topics.length > 0).toBe(true);
    }
    expect(checkpointsOf(trivia!)).toHaveLength(3);

    expect(scriptsFile.scenes).toHaveLength(10);
    for (const sc of scriptsFile.scenes) {
      expect(sc.segments.length).toBeGreaterThan(0);
    }
  });
});
