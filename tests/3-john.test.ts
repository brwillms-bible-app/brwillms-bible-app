import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-3-john.json";
import bookIndex from "@/data/books/3-john.json";
import castData from "@/data/cast/3-john.json";
import cardsData from "@/data/cards/3-john.json";
import mapsData from "@/data/maps/3-john.json";
import otScenes from "@/data/ot-scenes/3-john.json";
import teachingData from "@/data/scene-teaching/3-john.json";
import triviaData from "@/data/trivia/3-john.json";
import scriptData from "@/data/narration-scripts/3-john.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

function official3John(): Map<number, string> {
  const out = new Map<number, string>();
  const lines = fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/);
  for (const line of lines) {
    const m = /^3 John 1:(\d+)\t(.*)$/.exec(line);
    if (m) out.set(Number(m[1]), m[2].trim());
  }
  return out;
}

function parseRange(ref: string): [number, number] {
  const m = /1:(\d+)(?:-(\d+))?/.exec(ref);
  if (!m) throw new Error("bad ref " + ref);
  return [Number(m[1]), Number(m[2] ?? m[1])];
}

describe("3 John (non-audio Definition of Done)", () => {
  it("is live (enabled: true) and stays textOnly (Read only / Audio coming soon) until audio is recorded", () => {
    expect(bookIndex.enabled).toBe(true);
    expect(bookIndex.textOnly).toBe(true);
  });

  it("bundles 1 chapter of verbatim BSB verses with 0 mismatches against data/bsb-official.txt", () => {
    const official = official3John();
    expect(bsb.book).toBe("3 John");
    expect(bsb.chapters).toHaveLength(1);
    const verses = bsb.chapters[0].verses;
    // The official BSB numbers 3 John as 14 verses (Greek versification splits the close into 13-15).
    expect(official.size).toBe(14);
    expect(verses).toHaveLength(official.size);
    const mismatches = verses.filter((v) => official.get(v.verse) !== v.text);
    expect(mismatches).toHaveLength(0);
    expect(verses[0].text).toContain("Gaius");
    expect(verses[verses.length - 1].text).toBe("Instead, I hope to see you soon and speak with you face to face. Peace to you. The friends here send you greetings. Greet each of our friends there by name.");
  });

  it("covers every verse across 5 curated scenes with matching teaching notes, ambient tags, and WebP art", () => {
    expect(bookIndex.scenes).toHaveLength(5);
    expect(otScenes.scenes).toHaveLength(5);
    const covered = new Set<number>();
    for (const scene of bookIndex.scenes) {
      const [a, b] = parseRange(scene.reference);
      for (let v = a; v <= b; v++) covered.add(v);
      expect(teachingData.scenes[scene.id as keyof typeof teachingData.scenes]).toBeDefined();
      expect(SCENE_AMBIENT_TYPE[scene.id as keyof typeof SCENE_AMBIENT_TYPE]).toBeDefined();
      const fullImg = path.join(root, "public", scene.thumbnail);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), "missing " + scene.thumbnail).toBe(true);
      expect(fs.existsSync(phoneImg), "missing phone variant for " + scene.thumbnail).toBe(true);
    }
    expect([...covered].sort((x, y) => x - y)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
  });

  it("has a narration script whose segments reproduce the verbatim BSB text of every scene", () => {
    const official = official3John();
    expect(scriptData.scenes).toHaveLength(5);
    for (const s of scriptData.scenes) {
      const [a, b] = parseRange(s.passage);
      const expected = Array.from({ length: b - a + 1 }, (_, i) => official.get(a + i)).join(" ");
      expect(s.segments.map((g) => g.text).join(" ")).toBe(expected);
      expect(s.segments.every((g) => g.speaker === "narrator")).toBe(true);
    }
  });

  it("has 4 character cards (Elder, Gaius, Diotrephes, Demetrius; no Narrator) and no padded promise cards with WebP + phone art", () => {
    expect(castData.people.map((p) => p.id)).toEqual(["john-the-elder", "gaius", "diotrephes", "demetrius"]);
    expect(castData.people.some((c) => c.id.includes("narrator"))).toBe(false);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(4);
    expect(promCards).toHaveLength(0);
    expect(cardsData.cards.some((c) => c.id === "char-narrator" || c.id.includes("narrator"))).toBe(false);
    const glanceText = JSON.stringify([bookIndex.glance, bookIndex.intro, castData, cardsData]);
    expect(glanceText.toLowerCase()).not.toContain("narrator");
    for (const card of cardsData.cards) {
      const fullImg = path.join(root, "public", card.portrait);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), "missing " + card.portrait).toBe(true);
      expect(fs.existsSync(phoneImg), "missing phone variant for " + card.portrait).toBe(true);
    }
  });

  it("includes maps, routes, authorship, 5 In History notes, Nave-tagged quiz and chapter 1 checkpoint, and narration script", () => {
    expect(Object.keys(mapsData.maps)).toHaveLength(4);
    expect(Object.keys(mapsData.routes)).toHaveLength(2);
    for (const m of Object.values(mapsData.maps)) {
      expect(m.focusPlaces.length).toBeGreaterThanOrEqual(2);
      expect(m.focusPlaces.length).toBeLessThanOrEqual(3);
    }
    expect(BOOK_AUTHORSHIP["3-john"]).toBeDefined();
    const ih = inHistoryForBook("3-john");
    expect(ih).toHaveLength(5);
    for (const e of ih) expect(JSON.stringify(e)).not.toMatch(/\bProof\b/);
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(1);
    expect(triviaData.checkpoints[0].chapterStart).toBe(1);
    for (const q of [...triviaData.questions, ...triviaData.checkpoints.flatMap((c) => c.questions)]) {
      expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
  });
});
