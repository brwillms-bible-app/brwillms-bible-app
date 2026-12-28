import { describe, expect, it } from "vitest";
import { findChapterAudio } from "@/lib/speech/audioMap";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-1-peter.json";
import bookIndex from "@/data/books/1-peter.json";
import castData from "@/data/cast/1-peter.json";
import cardsData from "@/data/cards/1-peter.json";
import mapsData from "@/data/maps/1-peter.json";
import otScenes from "@/data/ot-scenes/1-peter.json";
import teachingData from "@/data/scene-teaching/1-peter.json";
import triviaData from "@/data/trivia/1-peter.json";
import scriptData from "@/data/narration-scripts/1-peter.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

describe("1 Peter (non-audio Definition of Done)", () => {
  it("is live (enabled: true) with narration audio wired (Barry approved, Dec 28, 2026)", () => {
    expect(bookIndex.enabled).toBe(true);
    expect(bookIndex.textOnly).toBe(false);
    for (let ch = 1; ch <= 5; ch++) {
      const entry = findChapterAudio("1 Peter", ch);
      expect(entry?.file, `1 Peter ${ch} audio`).toBeTruthy();
      expect(fs.existsSync(path.join(root, "public", entry!.file!)), `1 Peter ${ch} file`).toBe(true);
    }
  });

  it("bundles all 5 chapters and 105 verbatim BSB verses", () => {
    expect(bsb.book).toBe("1 Peter");
    expect(bsb.chapters).toHaveLength(5);
    const totalVerses = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(totalVerses).toBe(105);
    expect(bsb.chapters[0].verses[0].text).toBe("Peter, an apostle of Jesus Christ, To the elect who are exiles of the Dispersion throughout Pontus, Galatia, Cappadocia, Asia, and Bithynia, chosen");
    expect(bsb.chapters[4].verses[bsb.chapters[4].verses.length - 1].text).toBe("Greet one another with a kiss of love. Peace to all of you who are in Christ.");
  });

  it("covers all 5 chapters across 12 curated scenes with matching teaching notes, ambient tags, and WebP art", () => {
    expect(bookIndex.scenes).toHaveLength(12);
    expect(otScenes.scenes).toHaveLength(12);
    for (const scene of bookIndex.scenes) {
      expect(teachingData.scenes[scene.id as keyof typeof teachingData.scenes]).toBeDefined();
      expect(SCENE_AMBIENT_TYPE[scene.id]).toBeDefined();
      const fullImg = path.join(root, "public", scene.thumbnail);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), `missing ${scene.thumbnail}`).toBe(true);
      expect(fs.existsSync(phoneImg), `missing phone variant for ${scene.thumbnail}`).toBe(true);
    }
  });

  it("has 4 character cards (no Narrator) and 5 promise cards with WebP + phone art", () => {
    expect(castData.people).toHaveLength(4);
    expect(castData.people.some((c) => c.id.includes("narrator"))).toBe(false);
    expect(bookIndex.glance.who.some((n) => /narrator/i.test(n))).toBe(false);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(4);
    expect(promCards).toHaveLength(5);
    expect(cardsData.cards.some((c) => c.id === "char-narrator")).toBe(false);
    for (const card of cardsData.cards) {
      const fullImg = path.join(root, "public", card.portrait);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), `missing ${card.portrait}`).toBe(true);
      expect(fs.existsSync(phoneImg), `missing phone variant for ${card.portrait}`).toBe(true);
    }
  });

  it("includes maps, routes, authorship, 6 In History notes, Nave-tagged quiz, and narration script", () => {
    expect(Object.keys(mapsData.maps)).toHaveLength(4);
    expect(Object.keys(mapsData.routes)).toHaveLength(2);
    expect(BOOK_AUTHORSHIP["1-peter"]).toBeDefined();
    expect(inHistoryForBook("1-peter")).toHaveLength(6);
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(5);
    for (const q of triviaData.questions) {
      expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
    expect(scriptData.scenes).toHaveLength(12);
  });
});
