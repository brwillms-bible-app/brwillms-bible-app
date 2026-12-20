import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/zephaniah.json";
import bsb from "@/data/bsb-zephaniah.json";
import cast from "@/data/cast/zephaniah.json";
import cards from "@/data/cards/zephaniah.json";
import scenes from "@/data/ot-scenes/zephaniah.json";
import teaching from "@/data/scene-teaching/zephaniah.json";
import maps from "@/data/maps/zephaniah.json";
import script from "@/data/narration-scripts/zephaniah.json";
import trivia from "@/data/trivia/zephaniah.json";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";
import { inHistoryForBook } from "@/lib/inHistory";
import { ambientTypeForScene } from "@/lib/ambient";

const ROOT = path.resolve(__dirname, "..");

describe("Zephaniah book data (non-audio Definition of Done)", () => {
  it("keeps book disabled & textOnly until audio is recorded", () => {
    expect(book.id).toBe("zephaniah");
    expect(book.slug).toBe("zephaniah");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
  });

  it("includes 3 chapters and 53 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(3);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(bsb.chapters.reduce((n, c) => n + c.verses.length, 0)).toBe(53);
    expect(bsb.chapters.map((c) => c.verses.length)).toEqual([18, 15, 20]);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(cast.people.some((p) => p.id === "narrator" || /narrator/i.test(p.name))).toBe(false);
    expect(cards.cards.some((c) => c.id === "char-narrator" || /narrator/i.test(c.title))).toBe(false);
  });

  it("has WebP and -phone.webp art on disk for every scene and card", () => {
    expect(book.scenes).toHaveLength(6);
    expect(scenes.scenes).toHaveLength(6);
    for (const s of scenes.scenes) {
      const full = path.join(ROOT, "public", s.image);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
      expect(ambientTypeForScene(s.id)).not.toBeNull();
      expect((teaching.scenes as Record<string, unknown>)[s.id]).toBeDefined();
    }
    expect(cards.cards).toHaveLength(6);
    expect(cards.cards.filter((c) => c.type === "character")).toHaveLength(4);
    expect(cards.cards.filter((c) => c.type === "promise")).toHaveLength(2);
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
    expect(inHistoryForBook("zephaniah").length).toBeGreaterThanOrEqual(5);
    expect(BOOK_AUTHORSHIP["zephaniah"]).toBeDefined();
    expect(script.scenes).toHaveLength(6);
    expect(hasTrivia("zephaniah")).toBe(true);
    const t = getTriviaSet("zephaniah");
    expect(t?.questions).toHaveLength(15);
    expect(t?.checkpoints).toHaveLength(3);

    const verseMap = new Map<string, string>();
    for (const ch of bsb.chapters) {
      for (const v of ch.verses) verseMap.set(`${ch.chapter}:${v.verse}`, v.text);
    }
    const allQs = [...trivia.questions, ...trivia.checkpoints.flatMap((cp) => cp.questions)];
    expect(allQs).toHaveLength(30);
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
