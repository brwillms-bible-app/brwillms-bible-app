import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-jude.json";
import bookIndex from "@/data/books/jude.json";
import castData from "@/data/cast/jude.json";
import cardsData from "@/data/cards/jude.json";
import mapsData from "@/data/maps/jude.json";
import otScenes from "@/data/ot-scenes/jude.json";
import teachingData from "@/data/scene-teaching/jude.json";
import triviaData from "@/data/trivia/jude.json";
import scriptData from "@/data/narration-scripts/jude.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

describe("Jude (non-audio Definition of Done)", () => {
  it("is live (enabled: true) and stays textOnly (Read only / Audio coming soon) until audio is recorded", () => {
    expect(bookIndex.enabled).toBe(true);
    expect(bookIndex.textOnly).toBe(true);
  });

  it("bundles 1 chapter and 25 verbatim BSB verses", () => {
    expect(bsb.book).toBe("Jude");
    expect(bsb.chapters).toHaveLength(1);
    const totalVerses = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(totalVerses).toBe(25);
    expect(bsb.chapters[0].verses[0].text).toContain("Jude, a servant of Jesus Christ and a brother of James");
    const last = bsb.chapters[0].verses;
    expect(last[last.length - 1].text).toBe("to the only God our Savior be glory, majesty, dominion, and authority through Jesus Christ our Lord before all time, and now, and for all eternity. Amen.");
  });

  it("matches data/bsb-official.txt verbatim for all 25 verses (0 mismatches)", () => {
    const official = new Map<number, string>();
    for (const line of fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8").split(/\r?\n/)) {
      const m = line.match(/^Jude 1:(\d+)\t(.*)$/);
      if (m) official.set(Number(m[1]), m[2]);
    }
    expect(official.size).toBe(25);
    let mismatches = 0;
    for (const v of bsb.chapters[0].verses) if (official.get(v.verse) !== v.text) mismatches++;
    expect(mismatches).toBe(0);
  });

  it("covers all 25 verses in order across the scenes, teaching notes, and narration script", () => {
    const covered: number[] = [];
    for (const scene of bookIndex.scenes) {
      const m = scene.reference.match(/^Jude 1:(\d+)-(\d+)$/);
      expect(m, scene.reference).toBeTruthy();
      for (let v = Number(m![1]); v <= Number(m![2]); v++) covered.push(v);
    }
    expect(covered).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    const official = bsb.chapters[0].verses.map((v) => v.text).join(" ");
    const narrated = scriptData.scenes.flatMap((sc) => sc.segments.map((sg) => sg.text)).join(" ");
    expect(narrated).toBe(official);
  });

  it("keeps the Narrator out of People/Cast, cards, Book at a Glance, and the intro", () => {
    const text = JSON.stringify([castData.people, cardsData.cards, bookIndex.glance, bookIndex.intro]);
    expect(/narrator/i.test(text)).toBe(false);
  });

  it("covers the chapter across 7 curated scenes with matching teaching notes, ambient tags, and WebP art", () => {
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

  it("has 6 character cards (no Narrator) and 2 promise cards with WebP + phone art", () => {
    expect(castData.people).toHaveLength(6);
    expect(castData.people.some((c) => c.id.includes("narrator"))).toBe(false);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(6);
    expect(promCards).toHaveLength(2);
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
    expect(BOOK_AUTHORSHIP["jude"]).toBeDefined();
    expect(inHistoryForBook("jude")).toHaveLength(6);
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(3);
    for (const q of triviaData.questions) {
      expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
    expect(scriptData.scenes).toHaveLength(7);
    for (const cp of triviaData.checkpoints) {
      expect(cp.questions.length).toBeGreaterThanOrEqual(5);
      expect(cp.questions.length).toBeLessThanOrEqual(8);
      for (const q of cp.questions) expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it("ships every WebP asset at the standard sizes", async () => {
    const sharp = (await import("sharp")).default;
    for (const scene of bookIndex.scenes) {
      const full = path.join(root, "public", scene.thumbnail);
      const m = await sharp(full).metadata();
      expect([m.width, m.height, m.format], scene.thumbnail).toEqual([1280, 720, "webp"]);
      const p = await sharp(full.replace(/\.webp$/, "-phone.webp")).metadata();
      expect([p.width, p.height], scene.thumbnail).toEqual([640, 360]);
    }
    for (const card of cardsData.cards) {
      const full = path.join(root, "public", card.portrait);
      const m = await sharp(full).metadata();
      expect([m.width, m.height, m.format], card.portrait).toEqual([857, 1200, "webp"]);
      const p = await sharp(full.replace(/\.webp$/, "-phone.webp")).metadata();
      expect([p.width, p.height], card.portrait).toEqual([480, 672]);
    }
  });
});
