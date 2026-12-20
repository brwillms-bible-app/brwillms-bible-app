import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-1-corinthians.json";
import bookIndex from "@/data/books/1-corinthians.json";
import castData from "@/data/cast/1-corinthians.json";
import cardsData from "@/data/cards/1-corinthians.json";
import mapsData from "@/data/maps/1-corinthians.json";
import otScenes from "@/data/ot-scenes/1-corinthians.json";
import teachingData from "@/data/scene-teaching/1-corinthians.json";
import triviaData from "@/data/trivia/1-corinthians.json";
import scriptData from "@/data/narration-scripts/1-corinthians.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

describe("1 Corinthians (non-audio Definition of Done)", () => {
  it("stays hidden and textOnly until audio is recorded", () => {
    expect(bookIndex.enabled).toBe(false);
    expect(bookIndex.textOnly).toBe(true);
  });

  it("bundles all 16 chapters and 437 verbatim BSB verses", () => {
    expect(bsb.book).toBe("1 Corinthians");
    expect(bsb.chapters).toHaveLength(16);
    const totalVerses = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(totalVerses).toBe(437);
    expect(bsb.chapters[0].verses[0].text).toContain("Sosthenes");
    expect(bsb.chapters[15].verses[bsb.chapters[15].verses.length - 1].text).toContain("Amen.");
  });

  it("covers all 16 chapters across 14 curated scenes with matching teaching notes, ambient tags, and WebP art", () => {
    expect(bookIndex.scenes).toHaveLength(14);
    expect(otScenes.scenes).toHaveLength(14);
    const teachingMap = teachingData.scenes as Record<string, { synopsis: string; whyItMatters: string }>;

    for (const s of bookIndex.scenes) {
      expect(SCENE_AMBIENT_TYPE[s.id], `ambient for ${s.id}`).toBeTruthy();
      expect(teachingMap[s.id]?.synopsis.length, `teaching synopsis for ${s.id}`).toBeGreaterThan(40);
      expect(teachingMap[s.id]?.whyItMatters.length, `whyItMatters for ${s.id}`).toBeGreaterThan(20);
      const fullArt = path.join(root, "public", s.thumbnail);
      const phoneArt = fullArt.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullArt), `missing ${fullArt}`).toBe(true);
      expect(fs.existsSync(phoneArt), `missing ${phoneArt}`).toBe(true);
    }
  });

  it("includes 5 character cards + 4 promise cards with living-scenery WebP assets and ZERO Narrator", () => {
    expect(castData.characters).toHaveLength(5);
    expect(cardsData.cards).toHaveLength(9);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promiseCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(5);
    expect(promiseCards).toHaveLength(4);

    for (const ch of castData.characters) {
      expect(ch.id).not.toMatch(/narrator/i);
      expect(ch.name).not.toMatch(/narrator/i);
    }
    for (const card of cardsData.cards) {
      expect(card.id).not.toBe("char-narrator");
      expect(card.title).not.toMatch(/narrator/i);
      const fullArt = path.join(root, "public", card.portrait);
      const phoneArt = fullArt.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullArt), `missing ${fullArt}`).toBe(true);
      expect(fs.existsSync(phoneArt), `missing ${phoneArt}`).toBe(true);
    }
  });

  it("wires maps, routes, authorship, and verified In History entries", () => {
    expect(Object.keys(mapsData.maps)).toHaveLength(4);
    expect(Object.keys(mapsData.routes)).toHaveLength(2);
    expect(BOOK_AUTHORSHIP["1-corinthians"]).toBeTruthy();

    const entries = inHistoryForBook("1-corinthians");
    expect(entries.length).toBeGreaterThanOrEqual(5);
    for (const entry of entries) {
      expect(entry.limits.length).toBeGreaterThan(20);
      expect(entry.title).not.toMatch(/\bproof\b/i);
    }
  });

  it("includes 15 main quiz questions + 4 checkpoints (35 total) all tagged with Nave's topics", () => {
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(4);
    const allQs = [
      ...triviaData.questions,
      ...triviaData.checkpoints.flatMap((cp) => cp.questions),
    ];
    expect(allQs).toHaveLength(35);
    for (const q of allQs) {
      expect(Array.isArray(q.topics) && q.topics.length > 0, `missing topics on ${q.id}`).toBe(true);
    }
  });

  it("has a complete multi-voice narration script covering all 14 scenes", () => {
    expect(scriptData.scenes).toHaveLength(14);
    const totalSegments = scriptData.scenes.reduce((sum, s) => sum + s.segments.length, 0);
    expect(totalSegments).toBeGreaterThan(100);
  });
});
