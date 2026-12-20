import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import book from "@/data/books/isaiah.json";
import bsb from "@/data/bsb-isaiah.json";
import cardsFile from "@/data/cards/isaiah.json";
import castFile from "@/data/cast/isaiah.json";
import mapsFile from "@/data/maps/isaiah.json";
import scriptsFile from "@/data/narration-scripts/isaiah.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { inHistoryForBook } from "@/lib/inHistory";
import { checkpointsOf, getTriviaSet, TRIVIA_OPTION_COUNT } from "@/lib/trivia";

const root = process.cwd();

describe("Isaiah non-audio Definition of Done", () => {
  it("keeps Isaiah hidden (enabled: false, textOnly: true) until audio is recorded", () => {
    expect(book.slug).toBe("isaiah");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
  });

  it("contains all 66 verbatim BSB chapters and 1,292 verses", () => {
    expect(bsb.chapters).toHaveLength(66);
    const total = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(total).toBe(1292);
    expect(bsb.chapters[0].verses[0].text).toContain("Isaiah son of Amoz");
    expect(bsb.chapters[65].verses[23].text).toContain("their fire will never be quenched");
  });

  it("organizes 17 curated landmark scenes across the 5 sweeping arcs of Isaiah", () => {
    expect(book.timelineSections).toHaveLength(5);
    expect(book.scenes).toHaveLength(17);
    expect(book.timelineSections[0].fromSceneId).toBe(book.scenes[0].id);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(castFile.people).toHaveLength(8);
    for (const p of castFile.people) {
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
    for (const id of book.overviewMapIds) expect((mapsFile.maps as Record<string, unknown>)[id]).toBeDefined();
    for (const id of book.overviewRouteIds) expect((mapsFile.routes as Record<string, unknown>)[id]).toBeDefined();

    for (const s of book.scenes) {
      expect(SCENE_AMBIENT_TYPE[s.id], s.id).toBeDefined();
    }

    const hist = inHistoryForBook("isaiah");
    expect(hist.length).toBeGreaterThanOrEqual(6);

    const trivia = getTriviaSet("isaiah");
    expect(trivia).toBeDefined();
    expect(trivia!.questions).toHaveLength(15);
    for (const q of trivia!.questions) {
      expect(q.options).toHaveLength(TRIVIA_OPTION_COUNT);
    }
    expect(checkpointsOf(trivia!)).toHaveLength(5);

    expect(scriptsFile.scenes).toHaveLength(17);
    for (const sc of scriptsFile.scenes) {
      expect(sc.segments.length).toBeGreaterThan(0);
    }
  });
});
