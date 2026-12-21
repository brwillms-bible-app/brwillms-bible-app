import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-1-john.json";
import bookIndex from "@/data/books/1-john.json";
import castData from "@/data/cast/1-john.json";
import cardsData from "@/data/cards/1-john.json";
import mapsData from "@/data/maps/1-john.json";
import otScenes from "@/data/ot-scenes/1-john.json";
import teachingData from "@/data/scene-teaching/1-john.json";
import triviaData from "@/data/trivia/1-john.json";
import scriptData from "@/data/narration-scripts/1-john.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

describe("1 John (non-audio Definition of Done)", () => {
  it("is live (enabled: true) and stays textOnly (Read only / Audio coming soon) until audio is recorded", () => {
    expect(bookIndex.enabled).toBe(true);
    expect(bookIndex.textOnly).toBe(true);
  });

  it("bundles all 5 chapters and 105 verbatim BSB verses", () => {
    expect(bsb.book).toBe("1 John");
    expect(bsb.chapters).toHaveLength(5);
    const totalVerses = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(totalVerses).toBe(105);
    expect(bsb.chapters[0].verses[0].text).toContain("this is the Word of life.");
    expect(bsb.chapters[4].verses[bsb.chapters[4].verses.length - 1].text).toContain("keep yourselves from idols.");
  });

  it("covers all 5 chapters across 11 curated scenes with matching teaching notes, ambient tags, and WebP art", () => {
    expect(bookIndex.scenes).toHaveLength(11);
    expect(otScenes.scenes).toHaveLength(11);
    for (const scene of bookIndex.scenes) {
      expect(teachingData.scenes[scene.id as keyof typeof teachingData.scenes]).toBeDefined();
      expect(SCENE_AMBIENT_TYPE[scene.id]).toBeDefined();
      const fullImg = path.join(root, "public", scene.thumbnail);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), `missing ${scene.thumbnail}`).toBe(true);
      expect(fs.existsSync(phoneImg), `missing phone variant for ${scene.thumbnail}`).toBe(true);
    }
  });

  it("has 4 character cards (no Narrator) and 4 promise cards with WebP + phone art", () => {
    expect(castData.people).toHaveLength(4);
    expect(castData.people.some((c) => c.id.includes("narrator"))).toBe(false);
    expect(bookIndex.glance.who.some((n) => /narrator/i.test(n))).toBe(false);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(4);
    expect(promCards).toHaveLength(4);
    expect(cardsData.cards.some((c) => c.id === "char-narrator")).toBe(false);
    for (const card of cardsData.cards) {
      const fullImg = path.join(root, "public", card.portrait);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), `missing ${card.portrait}`).toBe(true);
      expect(fs.existsSync(phoneImg), `missing phone variant for ${card.portrait}`).toBe(true);
    }
  });

  it("includes maps, routes, authorship, 5 In History notes, Nave-tagged quiz, and narration script", () => {
    expect(Object.keys(mapsData.maps)).toHaveLength(4);
    expect(Object.keys(mapsData.routes)).toHaveLength(2);
    expect(BOOK_AUTHORSHIP["1-john"]).toBeDefined();
    expect(inHistoryForBook("1-john")).toHaveLength(5);
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(5);
    for (const q of [...triviaData.questions, ...triviaData.checkpoints.flatMap((c) => c.questions)]) {
      expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
    expect(scriptData.scenes).toHaveLength(11);
  });
});
