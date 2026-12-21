import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-2-peter.json";
import bookIndex from "@/data/books/2-peter.json";
import castData from "@/data/cast/2-peter.json";
import cardsData from "@/data/cards/2-peter.json";
import mapsData from "@/data/maps/2-peter.json";
import otScenes from "@/data/ot-scenes/2-peter.json";
import teachingData from "@/data/scene-teaching/2-peter.json";
import triviaData from "@/data/trivia/2-peter.json";
import scriptData from "@/data/narration-scripts/2-peter.json";
import { SCENE_AMBIENT_TYPE } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

type Verse = { verse: number; text: string };

function officialVerses(): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8").split("\n")) {
    const m = line.replace(/\r$/, "").match(/^2 Peter (\d+):(\d+)\t(.*)$/);
    if (m) out.set(`${m[1]}:${m[2]}`, m[3].replace(/\r$/, ""));
  }
  return out;
}

describe("2 Peter (non-audio Definition of Done)", () => {
  it("is live (enabled: true) and stays textOnly (Read only / Audio coming soon) until audio is recorded", () => {
    expect(bookIndex.enabled).toBe(true);
    expect(bookIndex.textOnly).toBe(true);
  });

  it("bundles all 3 chapters and 61 verbatim BSB verses", () => {
    expect(bsb.book).toBe("2 Peter");
    expect(bsb.chapters).toHaveLength(3);
    expect(bsb.chapters.map((ch) => ch.verses.length)).toEqual([21, 22, 18]);
    const official = officialVerses();
    expect(official.size).toBe(61);
    let total = 0;
    for (const ch of bsb.chapters) {
      for (const v of ch.verses as Verse[]) {
        total++;
        expect(v.text, `2 Peter ${ch.chapter}:${v.verse}`).toBe(official.get(`${ch.chapter}:${v.verse}`));
      }
    }
    expect(total).toBe(61);
  });

  it("covers all 3 chapters across 7 curated scenes with matching teaching notes, ambient tags, and WebP art", () => {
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
    // Every verse of every chapter belongs to exactly one scene.
    const covered = new Set<string>();
    for (const scene of bookIndex.scenes) {
      const m = scene.reference.match(/^2 Peter (\d+):(\d+)-(\d+):(\d+)$/)!;
      for (let v = Number(m[2]); v <= Number(m[4]); v++) {
        const key = `${m[1]}:${v}`;
        expect(covered.has(key), `verse ${key} in two scenes`).toBe(false);
        covered.add(key);
      }
    }
    expect(covered.size).toBe(61);
  });

  it("has 4 character cards (no Narrator) and 4 promise cards with WebP + phone art", () => {
    expect(castData.people).toHaveLength(4);
    expect(castData.people.some((c) => c.id.includes("narrator"))).toBe(false);
    expect(bookIndex.glance.who.some((n) => /narrator/i.test(n))).toBe(false);
    expect(bookIndex.intro.keyPeople.some((n) => /narrator/i.test(n))).toBe(false);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(4);
    expect(promCards).toHaveLength(4);
    expect(cardsData.cards.some((c) => c.id === "char-narrator" || /narrator/i.test(c.title))).toBe(false);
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
    expect(BOOK_AUTHORSHIP["2-peter"]).toBeDefined();
    const notes = inHistoryForBook("2-peter");
    expect(notes).toHaveLength(5);
    for (const n of notes) {
      expect(JSON.stringify(n)).not.toMatch(/\bProof\b/);
      expect(n.limits.length).toBeGreaterThan(20);
    }
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(3);
    const all = [...triviaData.questions, ...triviaData.checkpoints.flatMap((cp) => cp.questions)];
    expect(all).toHaveLength(33);
    for (const q of all) {
      expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
    expect(scriptData.scenes).toHaveLength(7);
  });
});
