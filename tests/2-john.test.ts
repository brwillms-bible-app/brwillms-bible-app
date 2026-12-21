import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-2-john.json";
import bookIndex from "@/data/books/2-john.json";
import castData from "@/data/cast/2-john.json";
import cardsData from "@/data/cards/2-john.json";
import mapsData from "@/data/maps/2-john.json";
import otScenes from "@/data/ot-scenes/2-john.json";
import teachingData from "@/data/scene-teaching/2-john.json";
import triviaData from "@/data/trivia/2-john.json";
import scriptData from "@/data/narration-scripts/2-john.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

describe("2 John (non-audio Definition of Done)", () => {
  it("is live (enabled: true) and stays textOnly (Read only / Audio coming soon) until audio is recorded", () => {
    expect(bookIndex.enabled).toBe(true);
    expect(bookIndex.textOnly).toBe(true);
  });

  it("bundles 1 chapter and 13 verbatim BSB verses", () => {
    expect(bsb.book).toBe("2 John");
    expect(bsb.chapters).toHaveLength(1);
    const totalVerses = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(totalVerses).toBe(13);
    expect(bsb.chapters[0].verses[0].text).toContain("The elder");
    const last = bsb.chapters[0].verses;
    expect(last[last.length - 1].text).toBe("The children of your elect sister send you greetings.");
  });

  it("matches data/bsb-official.txt verbatim for all 13 verses (0 mismatches)", () => {
    const official = new Map<number, string>();
    for (const line of fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8").split(/\r?\n/)) {
      const m = line.match(/^2 John 1:(\d+)\t(.*)$/);
      if (m) official.set(Number(m[1]), m[2]);
    }
    expect(official.size).toBe(13);
    let mismatches = 0;
    for (const v of bsb.chapters[0].verses) if (official.get(v.verse) !== v.text) mismatches++;
    expect(mismatches).toBe(0);
  });

  it("covers all 13 verses in order across the scenes, teaching notes, and narration script", () => {
    const covered: number[] = [];
    for (const scene of bookIndex.scenes) {
      const m = scene.reference.match(/^2 John 1:(\d+)-(\d+)$/);
      expect(m, scene.reference).toBeTruthy();
      for (let v = Number(m![1]); v <= Number(m![2]); v++) covered.push(v);
    }
    expect(covered).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
    const official = bsb.chapters[0].verses.map((v) => v.text).join(" ");
    const narrated = scriptData.scenes.flatMap((sc) => sc.segments.map((sg) => sg.text)).join(" ");
    expect(narrated).toBe(official);
  });

  it("keeps the Narrator out of People/Cast, cards, Book at a Glance, and the intro", () => {
    const text = JSON.stringify([castData.people, cardsData.cards, bookIndex.glance, bookIndex.intro]);
    expect(/narrator/i.test(text)).toBe(false);
  });

  it("covers the chapter across 5 curated scenes with matching teaching notes, ambient tags, and WebP art", () => {
    expect(bookIndex.scenes).toHaveLength(5);
    expect(otScenes.scenes).toHaveLength(5);
    for (const scene of bookIndex.scenes) {
      expect(teachingData.scenes[scene.id as keyof typeof teachingData.scenes]).toBeDefined();
      expect(SCENE_AMBIENT_TYPE[scene.id]).toBeDefined();
      const fullImg = path.join(root, "public", scene.thumbnail);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), `missing ${scene.thumbnail}`).toBe(true);
      expect(fs.existsSync(phoneImg), `missing phone variant for ${scene.thumbnail}`).toBe(true);
    }
  });

  it("has 4 character cards (no Narrator) and no padded promise cards with WebP + phone art", () => {
    expect(castData.people).toHaveLength(4);
    expect(castData.people.some((c) => c.id.includes("narrator"))).toBe(false);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(4);
    expect(promCards).toHaveLength(0);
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
    expect(BOOK_AUTHORSHIP["2-john"]).toBeDefined();
    expect(inHistoryForBook("2-john")).toHaveLength(6);
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(3);
    for (const q of triviaData.questions) {
      expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
    expect(scriptData.scenes).toHaveLength(5);
  });
});
