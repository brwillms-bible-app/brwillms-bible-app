import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bookIndex from "@/data/books/revelation.json";
import bsbData from "@/data/bsb-revelation.json";
import castData from "@/data/cast/revelation.json";
import cardsData from "@/data/cards/revelation.json";
import otScenesData from "@/data/ot-scenes/revelation.json";
import teachingData from "@/data/scene-teaching/revelation.json";
import mapsData from "@/data/maps/revelation.json";
import triviaData from "@/data/trivia/revelation.json";
import scriptData from "@/data/narration-scripts/revelation.json";
import { ambientTypeForScene } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

describe("Book of Revelation (non-audio Definition of Done)", () => {
  it("is hidden (enabled: false, textOnly: true) with timelinePhrase <= 32 chars and timelineSections", () => {
    expect(bookIndex.id).toBe("revelation");
    expect(bookIndex.enabled).toBe(false);
    expect(bookIndex.textOnly).toBe(true);
    expect(bookIndex.timelinePhrase.length).toBeLessThanOrEqual(32);
    expect(bookIndex.timelineSections.length).toBeGreaterThanOrEqual(4);
  });

  it("matches verbatim BSB text across all 22 chapters and 404 verses (0 mismatches)", () => {
    expect(bsbData.chapters).toHaveLength(22);
    const official = fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8").split(/\r?\n/);
    const expected = new Map<string, string>();
    for (const line of official) {
      const m = line.match(/^Revelation\s+(\d+):(\d+)\t(.*)$/);
      if (m) expected.set(`${m[1]}:${m[2]}`, m[3]);
    }
    expect(expected.size).toBe(404);
    let count = 0;
    for (const ch of bsbData.chapters) {
      for (const v of ch.verses) {
        const key = `${ch.chapter}:${v.verse}`;
        expect(v.text, `BSB mismatch at ${key}`).toBe(expected.get(key));
        count++;
      }
    }
    expect(count).toBe(404);
  });

  it("has 18 scenes with teaching notes, ambient types, and WebP + phone art", () => {
    expect(bookIndex.scenes).toHaveLength(18);
    expect(otScenesData.scenes).toHaveLength(18);
    const teachingMap = teachingData.scenes as Record<string, { synopsis: string; whyItMatters: string }>;
    for (const s of bookIndex.scenes) {
      expect(teachingMap[s.id]?.synopsis.length).toBeGreaterThan(40);
      expect(teachingMap[s.id]?.whyItMatters.length).toBeGreaterThan(20);
      expect(ambientTypeForScene(s.id)).toBeTruthy();
      const fullImg = path.join(root, "public", s.thumbnail);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), `missing ${s.thumbnail}`).toBe(true);
      expect(fs.existsSync(phoneImg), `missing phone variant for ${s.thumbnail}`).toBe(true);
    }
  });

  it("has 6 character cards (ZERO Narrator) and 4 promise cards with WebP + phone art", () => {
    expect(castData.people).toHaveLength(6);
    expect(castData.people.some((c) => c.id.includes("narrator"))).toBe(false);
    expect(bookIndex.glance.who.some((n) => /narrator/i.test(n))).toBe(false);
    expect(bookIndex.intro.keyPeople.some((n) => /narrator/i.test(n))).toBe(false);
    const charCards = cardsData.cards.filter((c) => c.type === "character");
    const promCards = cardsData.cards.filter((c) => c.type === "promise");
    expect(charCards).toHaveLength(6);
    expect(promCards).toHaveLength(4);
    expect(cardsData.cards.some((c) => c.id === "char-narrator" || /narrator/i.test(c.title))).toBe(false);
    for (const card of cardsData.cards) {
      const fullImg = path.join(root, "public", card.portrait);
      const phoneImg = fullImg.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullImg), `missing ${card.portrait}`).toBe(true);
      expect(fs.existsSync(phoneImg), `missing phone variant for ${card.portrait}`).toBe(true);
    }
  });

  it("includes 4 maps, 2 routes, authorship, 7 In History notes, Nave-tagged quiz, and narration script", () => {
    expect(Object.keys(mapsData.maps)).toHaveLength(4);
    expect(Object.keys(mapsData.routes)).toHaveLength(2);
    expect(BOOK_AUTHORSHIP["revelation"]).toBeDefined();
    const notes = inHistoryForBook("revelation");
    expect(notes).toHaveLength(7);
    for (const n of notes) {
      expect(JSON.stringify(n)).not.toMatch(/\bProof\b/);
      expect(n.limits.length).toBeGreaterThan(20);
    }
    expect(triviaData.questions).toHaveLength(15);
    expect(triviaData.checkpoints).toHaveLength(18);
    const all = [...triviaData.questions, ...triviaData.checkpoints.flatMap((cp) => cp.questions)];
    expect(all).toHaveLength(105);
    for (const q of all) {
      expect((q as { topics?: string[] }).topics?.length ?? 0).toBeGreaterThan(0);
    }
    expect(scriptData.scenes).toHaveLength(18);
  });
});
