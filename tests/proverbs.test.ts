import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/proverbs.json";
import bsb from "@/data/bsb-proverbs.json";
import otScenes from "@/data/ot-scenes/proverbs.json";
import cast from "@/data/cast/proverbs.json";
import cards from "@/data/cards/proverbs.json";
import maps from "@/data/maps/proverbs.json";
import teaching from "@/data/scene-teaching/proverbs.json";
import trivia from "@/data/trivia/proverbs.json";
import script from "@/data/narration-scripts/proverbs.json";
import { ambientTypeForScene } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";

describe("Proverbs non-audio Definition of Done", () => {
  it("keeps Proverbs disabled and textOnly until audio is recorded", () => {
    expect(book.slug).toBe("proverbs");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
  });

  it("contains all 31 chapters and 915 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(31);
    const totalVerses = bsb.chapters.reduce((s, ch) => s + ch.verses.length, 0);
    expect(totalVerses).toBe(915);
  });

  it("wires all 15 curated scenes with 5W teaching, ambient tags, narration scripts, and WebP art", () => {
    expect(book.scenes).toHaveLength(15);
    expect(otScenes.scenes).toHaveLength(15);
    expect(script.scenes).toHaveLength(15);

    const teachingScenes = teaching.scenes as Record<string, unknown>;
    for (const s of book.scenes) {
      expect(teachingScenes[s.id]).toBeDefined();
      expect(ambientTypeForScene(s.id)).not.toBeNull();
      const fullArt = path.join(process.cwd(), "public", s.thumbnail.replace(/^\//, ""));
      const phoneArt = fullArt.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullArt)).toBe(true);
      expect(fs.existsSync(phoneArt)).toBe(true);
    }
  });

  it("never includes the Narrator in cast or collectible cards, and every card has WebP art", () => {
    expect(cast.people.some((p) => p.id.includes("narrator"))).toBe(false);
    expect(cards.cards.some((c) => c.id.includes("narrator"))).toBe(false);
    expect(cast.people).toHaveLength(8);
    expect(cards.cards).toHaveLength(10);

    for (const card of cards.cards) {
      const fullArt = path.join(process.cwd(), "public", card.portrait.replace(/^\//, ""));
      const phoneArt = fullArt.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullArt)).toBe(true);
      expect(fs.existsSync(phoneArt)).toBe(true);
    }
  });

  it("has 4 maps with 2-3 focusPlaces each and 2 routes", () => {
    const mapEntries = Object.values(maps.maps);
    expect(mapEntries).toHaveLength(4);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    for (const m of mapEntries) {
      expect(m.focusPlaces.length).toBeGreaterThanOrEqual(2);
      expect(m.focusPlaces.length).toBeLessThanOrEqual(3);
    }
  });

  it("has verified In History entries, authorship, and verbatim BSB trivia + checkpoints", () => {
    const ih = inHistoryForBook("proverbs");
    expect(ih).toHaveLength(5);
    expect(BOOK_AUTHORSHIP["proverbs"]).toBeDefined();
    expect(hasTrivia("proverbs")).toBe(true);
    const t = getTriviaSet("proverbs");
    expect(t?.questions).toHaveLength(15);
    expect(t?.checkpoints).toHaveLength(5);

    const verseMap = new Map<string, string>();
    for (const ch of bsb.chapters) {
      for (const v of ch.verses) verseMap.set(`${ch.chapter}:${v.verse}`, v.text);
    }
    const allQs = [...trivia.questions, ...trivia.checkpoints.flatMap((cp) => cp.questions)];
    for (const q of allQs) {
      const joined: string[] = [];
      for (let v = q.proof.verseStart; v <= q.proof.verseEnd; v++) {
        joined.push(verseMap.get(`${q.proof.chapter}:${v}`) ?? "");
      }
      expect(joined.join(" ")).toContain(q.proof.quote);
    }
  });
});
