import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bookIndex from "@/data/books/2-corinthians.json";
import bsb from "@/data/bsb-2-corinthians.json";
import cast from "@/data/cast/2-corinthians.json";
import cards from "@/data/cards/2-corinthians.json";
import maps from "@/data/maps/2-corinthians.json";
import otScenes from "@/data/ot-scenes/2-corinthians.json";
import teaching from "@/data/scene-teaching/2-corinthians.json";
import trivia from "@/data/trivia/2-corinthians.json";
import script from "@/data/narration-scripts/2-corinthians.json";
import { ambientTypeForScene } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";

const ROOT = path.resolve(__dirname, "..");

describe("2 Corinthians (non-audio Definition of Done)", () => {
  it("keeps enabled: false and textOnly: true with all 13 BSB chapters (257 verses)", () => {
    expect(bookIndex.slug).toBe("2-corinthians");
    expect(bookIndex.enabled).toBe(false);
    expect(bookIndex.textOnly).toBe(true);
    expect(bsb.book).toBe("2 Corinthians");
    expect(bsb.chapters).toHaveLength(13);
    const totalVerses = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(totalVerses).toBe(257);
  });

  it("excludes Narrator from cast and collectible cards", () => {
    expect(cast.people).toHaveLength(5);
    expect(cast.people.some((p) => /narrator/i.test(p.id) || /narrator/i.test(p.name))).toBe(false);
    expect(cards.cards.some((c) => /narrator/i.test(c.id) || /narrator/i.test(c.title))).toBe(false);
  });

  it("has 13 scenes, 9 cards (5 character + 4 promise), ambient tags, teaching notes, and 44 WebP files", () => {
    expect(bookIndex.scenes).toHaveLength(13);
    expect(otScenes.scenes).toHaveLength(13);
    for (const s of bookIndex.scenes) {
      const full = path.join(ROOT, "public", s.thumbnail);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
      expect(ambientTypeForScene(s.id)).not.toBeNull();
      expect((teaching.scenes as Record<string, unknown>)[s.id]).toBeDefined();
    }
    expect(cards.cards).toHaveLength(9);
    expect(cards.cards.filter((c) => c.type === "character")).toHaveLength(5);
    expect(cards.cards.filter((c) => c.type === "promise")).toHaveLength(4);
    for (const c of cards.cards) {
      const full = path.join(ROOT, "public", c.portrait);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
    }
  });

  it("wires maps, In History, authorship, narration scripts, and verbatim BSB trivia with Nave's topics", () => {
    expect(Object.keys(maps.maps)).toHaveLength(5);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    expect(inHistoryForBook("2-corinthians").length).toBeGreaterThanOrEqual(5);
    expect(BOOK_AUTHORSHIP["2-corinthians"]).toBeDefined();
    expect(script.scenes).toHaveLength(13);
    expect(hasTrivia("2-corinthians")).toBe(true);
    const t = getTriviaSet("2-corinthians");
    expect(t?.questions).toHaveLength(15);
    expect(t?.checkpoints).toHaveLength(4);

    const verseMap = new Map<string, string>();
    for (const ch of bsb.chapters) {
      for (const v of ch.verses) verseMap.set(`${ch.chapter}:${v.verse}`, v.text);
    }
    const allQs = [...trivia.questions, ...trivia.checkpoints.flatMap((cp) => cp.questions)];
    expect(allQs).toHaveLength(35);
    for (const q of allQs) {
      const joined: string[] = [];
      for (let v = q.proof.verseStart; v <= q.proof.verseEnd; v++) {
        joined.push(verseMap.get(`${q.proof.chapter}:${v}`) ?? "");
      }
      expect(joined.join(" ")).toContain(q.proof.quote);
      expect(Array.isArray((q as { topics?: string[] }).topics)).toBe(true);
      expect(((q as { topics?: string[] }).topics ?? []).length).toBeGreaterThan(0);
    }
  });
});
