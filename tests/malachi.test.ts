import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/malachi.json";
import bsb from "@/data/bsb-malachi.json";
import cast from "@/data/cast/malachi.json";
import cards from "@/data/cards/malachi.json";
import scenes from "@/data/ot-scenes/malachi.json";
import teaching from "@/data/scene-teaching/malachi.json";
import maps from "@/data/maps/malachi.json";
import script from "@/data/narration-scripts/malachi.json";
import trivia from "@/data/trivia/malachi.json";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";
import { inHistoryForBook } from "@/lib/inHistory";
import { ambientTypeForScene } from "@/lib/ambient";

const ROOT = path.resolve(__dirname, "..");

describe("Malachi book data (non-audio Definition of Done)", () => {
  it("keeps book disabled & textOnly until audio is recorded", () => {
    expect(book.id).toBe("malachi");
    expect(book.slug).toBe("malachi");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
  });

  it("includes all 4 chapters and 55 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(4);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(total).toBe(55);
    expect(bsb.chapters.map((ch) => ch.verses.length)).toEqual([14, 17, 18, 6]);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(cast.people.some((p) => p.id === "narrator" || /narrator/i.test(p.name))).toBe(false);
    expect(cards.cards.filter((c) => c.type === "character")).toHaveLength(4);
    expect(cards.cards.filter((c) => c.type === "promise")).toHaveLength(3);
    expect(cards.cards.some((c) => c.id === "char-narrator" || /narrator/i.test(c.title))).toBe(false);
  });

  it("has WebP and -phone.webp art on disk for every scene and card", () => {
    expect(book.scenes).toHaveLength(7);
    expect(scenes.scenes).toHaveLength(7);
    for (const s of scenes.scenes) {
      const full = path.join(ROOT, "public", s.image);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
      expect(ambientTypeForScene(s.id)).not.toBeNull();
      expect((teaching.scenes as Record<string, unknown>)[s.id]).toBeDefined();
    }
    expect(cards.cards).toHaveLength(7);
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
    expect(inHistoryForBook("malachi").length).toBeGreaterThanOrEqual(4);
    expect(BOOK_AUTHORSHIP["malachi"]).toBeDefined();
    expect(script.scenes).toHaveLength(7);
    expect(hasTrivia("malachi")).toBe(true);
    const t = getTriviaSet("malachi");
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
