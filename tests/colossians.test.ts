import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-colossians.json";
import bookIndex from "@/data/books/colossians.json";
import castData from "@/data/cast/colossians.json";
import cardsData from "@/data/cards/colossians.json";
import mapsData from "@/data/maps/colossians.json";
import otScenes from "@/data/ot-scenes/colossians.json";
import teachingData from "@/data/scene-teaching/colossians.json";
import triviaData from "@/data/trivia/colossians.json";
import scriptData from "@/data/narration-scripts/colossians.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

describe("Colossians (non-audio Definition of Done)", () => {
  it("is live (enabled: true) and stays textOnly (Read only / Audio coming soon) until audio is recorded", () => {
    expect(bookIndex.enabled).toBe(true);
    expect(bookIndex.textOnly).toBe(true);
  });

  it("bundles all 4 chapters and 95 verbatim BSB verses", () => {
    expect(bsb.book).toBe("Colossians");
    expect(bsb.chapters).toHaveLength(4);
    const totalVerses = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(totalVerses).toBe(95);
    expect(bsb.chapters[0].verses[0].text).toContain("Timothy");
    expect(bsb.chapters[3].verses[bsb.chapters[3].verses.length - 1].text).toContain("Remember my chains.");
  });

  it("covers all 4 chapters across 7 curated scenes with matching teaching notes, ambient tags, and WebP art", () => {
    expect(bookIndex.scenes).toHaveLength(7);
    expect(otScenes.scenes).toHaveLength(7);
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
    expect(BOOK_AUTHORSHIP["colossians"]).toBeDefined();
    expect(inHistoryForBook("colossians")).toHaveLength(5);
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(4);
    for (const q of triviaData.questions) {
      expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
    expect(scriptData.scenes).toHaveLength(7);
  });
});
