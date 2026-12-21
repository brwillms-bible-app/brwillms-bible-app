import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/haggai.json";
import bsb from "@/data/bsb-haggai.json";
import cast from "@/data/cast/haggai.json";
import cards from "@/data/cards/haggai.json";
import scenes from "@/data/ot-scenes/haggai.json";
import teaching from "@/data/scene-teaching/haggai.json";
import maps from "@/data/maps/haggai.json";
import script from "@/data/narration-scripts/haggai.json";
import trivia from "@/data/trivia/haggai.json";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";
import { inHistoryForBook } from "@/lib/inHistory";
import { ambientTypeForScene } from "@/lib/ambient";

const ROOT = path.resolve(__dirname, "..");

describe("Haggai book data (non-audio Definition of Done)", () => {
  it("keeps book enabled (live since the 66-book release) & textOnly until audio is recorded", () => {
    expect(book.id).toBe("haggai");
    expect(book.slug).toBe("haggai");
    expect(book.enabled).toBe(true);
    expect(book.textOnly).toBe(true);
  });

  it("includes 2 chapters and 38 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(2);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(total).toBe(38);
    expect(bsb.chapters[0].verses).toHaveLength(15);
    expect(bsb.chapters[1].verses).toHaveLength(23);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(cast.people.some((p) => p.id === "narrator" || /narrator/i.test(p.name))).toBe(false);
    expect(cards.cards.some((c) => c.id === "char-narrator" || /narrator/i.test(c.title))).toBe(false);
  });

  it("has WebP and -phone.webp art on disk for every scene and card", () => {
    expect(book.scenes).toHaveLength(5);
    expect(scenes.scenes).toHaveLength(5);
    for (const s of scenes.scenes) {
      const full = path.join(ROOT, "public", s.image);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
      expect(ambientTypeForScene(s.id)).not.toBeNull();
      expect((teaching.scenes as Record<string, unknown>)[s.id]).toBeDefined();
    }
    expect(cards.cards).toHaveLength(7);
    expect(cards.cards.filter((c) => c.type === "character")).toHaveLength(4);
    expect(cards.cards.filter((c) => c.type === "promise")).toHaveLength(3);
    for (const c of cards.cards) {
      const full = path.join(ROOT, "public", c.portrait);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
    }
  });

  it("wires maps, In History, authorship, narration scripts, and verbatim BSB trivia with Nave's topics", () => {
    expect(Object.keys(maps.maps)).toHaveLength(4);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    expect(inHistoryForBook("haggai").length).toBeGreaterThanOrEqual(5);
    expect(BOOK_AUTHORSHIP["haggai"]).toBeDefined();
    expect(script.scenes).toHaveLength(5);
    expect(hasTrivia("haggai")).toBe(true);
    const t = getTriviaSet("haggai");
    expect(t?.questions).toHaveLength(15);
    expect(t?.checkpoints).toHaveLength(3);

    const verseMap = new Map<string, string>();
    for (const ch of bsb.chapters) {
      for (const v of ch.verses) verseMap.set(`${ch.chapter}:${v.verse}`, v.text);
    }
    const allQs = [...trivia.questions, ...trivia.checkpoints.flatMap((cp) => cp.questions)];
    expect(allQs).toHaveLength(31);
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
