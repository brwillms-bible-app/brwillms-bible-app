import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import bookIndex from "@/data/books/1-thessalonians.json";
import bsbData from "@/data/bsb-1-thessalonians.json";
import castData from "@/data/cast/1-thessalonians.json";
import cardsData from "@/data/cards/1-thessalonians.json";
import mapsData from "@/data/maps/1-thessalonians.json";
import scenesData from "@/data/ot-scenes/1-thessalonians.json";
import teachingData from "@/data/scene-teaching/1-thessalonians.json";
import triviaData from "@/data/trivia/1-thessalonians.json";
import scriptData from "@/data/narration-scripts/1-thessalonians.json";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";
import { ambientTypeForScene } from "@/lib/ambient";

const root = path.resolve(__dirname, "..");

describe("1 Thessalonians non-audio Definition of Done", () => {
  it("keeps 1 Thessalonians hidden (enabled: false, textOnly: true) with exact BSB 5-chapter verse counts", () => {
    expect(bookIndex.slug).toBe("1-thessalonians");
    expect(bookIndex.enabled).toBe(false);
    expect(bookIndex.textOnly).toBe(true);
    expect(bookIndex.timelinePhrase.length).toBeLessThanOrEqual(35);

    expect(bsbData.chapters).toHaveLength(5);
    expect(bsbData.chapters.map((c) => c.verses.length)).toEqual([10, 20, 13, 18, 28]);
    const totalVerses = bsbData.chapters.reduce((sum, c) => sum + c.verses.length, 0);
    expect(totalVerses).toBe(89);
  });

  it("wires all 7 scenes, teaching notes, ambient types, and full + phone WebP paintings", () => {
    expect(bookIndex.scenes).toHaveLength(7);
    expect(scenesData.scenes).toHaveLength(7);

    for (const s of bookIndex.scenes) {
      expect(s.status).toBe("built");
      expect(ambientTypeForScene(s.id)).toBeTruthy();
      expect((teachingData.scenes as Record<string, unknown>)[s.id]).toBeTruthy();
      const fullArt = path.join(root, "public", s.thumbnail);
      const phoneArt = fullArt.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullArt), `missing ${fullArt}`).toBe(true);
      expect(fs.existsSync(phoneArt), `missing ${phoneArt}`).toBe(true);
    }
  });

  it("includes 4 character cards and 4 promise cards with zero Narrator entries and all WebP portraits", () => {
    expect(castData.people).toHaveLength(4);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promiseCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(4);
    expect(promiseCards).toHaveLength(4);

    for (const ch of castData.people) {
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
    expect(BOOK_AUTHORSHIP["1-thessalonians"]).toBeTruthy();

    const entries = inHistoryForBook("1-thessalonians");
    expect(entries.length).toBeGreaterThanOrEqual(5);
    for (const entry of entries) {
      expect(entry.limits.length).toBeGreaterThan(20);
      expect(entry.title).not.toMatch(/\bproof\b/i);
    }
  });

  it("includes 15 main quiz questions + 3 checkpoints (30 total) all tagged with Nave's topics", () => {
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(3);
    const allQs = [
      ...triviaData.questions,
      ...triviaData.checkpoints.flatMap((cp) => cp.questions),
    ];
    expect(allQs).toHaveLength(30);
    for (const q of allQs) {
      const topics = (q as { topics?: string[] }).topics;
      expect(Array.isArray(topics) && topics.length > 0, `missing topics on ${q.id}`).toBe(true);
    }
  });

  it("has a complete multi-voice narration script covering all 7 scenes", () => {
    expect(scriptData.scenes).toHaveLength(7);
    const totalSegments = scriptData.scenes.reduce((sum, s) => sum + s.segments.length, 0);
    expect(totalSegments).toBeGreaterThanOrEqual(20);
  });
});
