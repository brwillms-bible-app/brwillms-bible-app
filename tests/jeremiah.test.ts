import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/jeremiah.json";
import bsb from "@/data/bsb-jeremiah.json";
import castFile from "@/data/cast/jeremiah.json";
import cardsFile from "@/data/cards/jeremiah.json";
import mapsFile from "@/data/maps/jeremiah.json";
import scriptsFile from "@/data/narration-scripts/jeremiah.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { inHistoryForBook } from "@/lib/inHistory";
import { getTriviaSet } from "@/lib/trivia";

const root = path.resolve(__dirname, "..");

describe("Jeremiah (non-audio Definition of Done)", () => {
  it("bundles all 52 chapters and 1,364 verbatim BSB verses with enabled: false and textOnly: true", () => {
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
    expect(bsb.chapters).toHaveLength(52);
    const totalVerses = bsb.chapters.reduce((n, c) => n + c.verses.length, 0);
    expect(totalVerses).toBe(1364);
    expect(book.scenes).toHaveLength(16);
    expect(book.timelineSections).toHaveLength(5);
    expect(book.timelineSections[0].fromSceneId).toBe(book.scenes[0].id);
  });

  it("never includes Narrator in cast or collectible cards", () => {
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

  it("has unique living-scenery WebP and -phone.webp assets on disk for every scene and card", () => {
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

  it("wires maps, routes, ambient tags, In History notes, Nave-tagged quiz, and narration scripts cleanly", () => {
    expect(book.overviewMapIds).toHaveLength(4);
    expect(book.overviewRouteIds).toHaveLength(2);
    for (const id of book.overviewMapIds) expect((mapsFile.maps as Record<string, unknown>)[id]).toBeDefined();
    for (const id of book.overviewRouteIds) expect((mapsFile.routes as Record<string, unknown>)[id]).toBeDefined();

    for (const s of book.scenes) {
      expect(SCENE_AMBIENT_TYPE[s.id], s.id).toBeDefined();
    }

    const hist = inHistoryForBook("jeremiah");
    expect(hist.length).toBeGreaterThanOrEqual(5);

    const trivia = getTriviaSet("jeremiah");
    expect(trivia).toBeDefined();
    expect(trivia!.questions).toHaveLength(15);
    expect(trivia!.checkpoints).toHaveLength(5);
    for (const q of trivia!.questions) {
      expect((q as unknown as { topics?: string[] }).topics?.length).toBeGreaterThan(0);
    }

    expect(scriptsFile.scenes).toHaveLength(16);
    const totalSegs = scriptsFile.scenes.reduce((n, s) => n + s.segments.length, 0);
    expect(totalSegs).toBe(165);
  });
});
