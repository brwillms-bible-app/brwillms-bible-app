import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import zechariahBsb from "@/data/bsb-zechariah.json";
import zechariahBook from "@/data/books/zechariah.json";
import zechariahScenes from "@/data/ot-scenes/zechariah.json";
import zechariahCast from "@/data/cast/zechariah.json";
import zechariahCards from "@/data/cards/zechariah.json";
import zechariahMaps from "@/data/maps/zechariah.json";
import zechariahTeaching from "@/data/scene-teaching/zechariah.json";
import zechariahScripts from "@/data/narration-scripts/zechariah.json";
import zechariahTrivia from "@/data/trivia/zechariah.json";
import { ambientTypeForScene } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";

const root = path.resolve(__dirname, "..");

describe("Zechariah (non-audio Definition of Done)", () => {
  it("keeps enabled: false and textOnly: true until audio recording", () => {
    expect(zechariahBook.enabled).toBe(false);
    expect(zechariahBook.textOnly).toBe(true);
  });

  it("extracts all 14 chapters and 211 verbatim BSB verses", () => {
    expect(zechariahBsb.book).toBe("Zechariah");
    expect(zechariahBsb.chapters).toHaveLength(14);
    const total = zechariahBsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(total).toBe(211);
    expect(zechariahBsb.chapters[0].verses[0].text).toContain("eighth month of the second year of Darius");
    expect(zechariahBsb.chapters[8].verses[8].text).toContain("riding on a donkey");
    expect(zechariahBsb.chapters[13].verses[20].text).toContain("Canaanite in the house of the LORD of Hosts");
  });

  it("covers all 14 chapters with 14 scenes, teaching notes, ambient tags, and WebP assets", () => {
    expect(zechariahBook.scenes).toHaveLength(14);
    expect(zechariahScenes.scenes).toHaveLength(14);
    for (const s of zechariahBook.scenes) {
      expect((zechariahTeaching.scenes as Record<string, unknown>)[s.id]).toBeTruthy();
      expect(ambientTypeForScene(s.id)).toBeTruthy();
      const fullPath = path.join(root, "public", s.thumbnail);
      const phonePath = fullPath.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullPath), `missing ${fullPath}`).toBe(true);
      expect(fs.existsSync(phonePath), `missing ${phonePath}`).toBe(true);
    }
  });

  it("has 5 character cards + 4 promise cards, excludes Narrator, and has all WebP portraits", () => {
    expect(zechariahCast.people).toHaveLength(5);
    expect(zechariahCards.cards).toHaveLength(9);
    expect(zechariahCards.cards.filter((c) => c.type === "character")).toHaveLength(5);
    expect(zechariahCards.cards.filter((c) => c.type === "promise")).toHaveLength(4);
    for (const p of zechariahCast.people) {
      expect(p.id).not.toContain("narrator");
      expect(p.name.toLowerCase()).not.toContain("narrator");
    }
    for (const c of zechariahCards.cards) {
      expect(c.id).not.toContain("narrator");
      const fullPath = path.join(root, "public", c.portrait);
      const phonePath = fullPath.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullPath), `missing ${fullPath}`).toBe(true);
      expect(fs.existsSync(phonePath), `missing ${phonePath}`).toBe(true);
    }
  });

  it("has authorship, maps, routes, In History witnesses, narration scripts, and Nave's-tagged trivia", () => {
    expect(BOOK_AUTHORSHIP.zechariah).toBeTruthy();
    expect(Object.keys(zechariahMaps.maps)).toHaveLength(4);
    expect(Object.keys(zechariahMaps.routes)).toHaveLength(2);
    expect(inHistoryForBook("zechariah").length).toBeGreaterThanOrEqual(5);
    expect(zechariahScripts.scenes).toHaveLength(14);
    expect(zechariahTrivia.questions).toHaveLength(15);
    expect(zechariahTrivia.checkpoints).toHaveLength(4);
    for (const q of zechariahTrivia.questions) {
      expect(q.topics.length).toBeGreaterThan(0);
    }
  });
});
