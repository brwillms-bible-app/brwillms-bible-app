import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/romans.json";
import bsb from "@/data/bsb-romans.json";
import cast from "@/data/cast/romans.json";
import cards from "@/data/cards/romans.json";
import scenes from "@/data/ot-scenes/romans.json";
import teaching from "@/data/scene-teaching/romans.json";
import maps from "@/data/maps/romans.json";
import script from "@/data/narration-scripts/romans.json";
import trivia from "@/data/trivia/romans.json";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";
import { inHistoryForBook } from "@/lib/inHistory";
import { ambientTypeForScene } from "@/lib/ambient";

const ROOT = path.resolve(__dirname, "..");

describe("Romans book data (non-audio Definition of Done)", () => {
  it("keeps book disabled & textOnly until audio is recorded", () => {
    expect(book.id).toBe("romans");
    expect(book.slug).toBe("romans");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
  });

  it("includes all 16 chapters and 433 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(16);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(total).toBe(433);
    expect(bsb.chapters[7].verses).toHaveLength(39);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(cast.people.some((p) => p.id === "narrator" || /narrator/i.test(p.name))).toBe(false);
    expect(cards.cards.some((c) => c.id === "char-narrator" || /narrator/i.test(c.title))).toBe(false);
  });

  it("has WebP and -phone.webp art on disk for every scene and card", () => {
    expect(book.scenes).toHaveLength(16);
    expect(scenes.scenes).toHaveLength(16);
    for (const s of scenes.scenes) {
      const full = path.join(ROOT, "public", s.image);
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

  it("covers every chapter of Romans with scenes", () => {
    const covered = new Set<number>();
    for (const s of book.scenes) {
      const m = /^Romans (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(s.reference)!;
      const c1 = Number(m[1]);
      const c2 = m[3] ? Number(m[3]) : c1;
      for (let c = c1; c <= c2; c++) covered.add(c);
    }
    expect([...covered].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
  });

  it("wires maps, In History, authorship, narration scripts, and verbatim BSB trivia with Nave's topics", () => {
    expect(Object.keys(maps.maps)).toHaveLength(4);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    expect(inHistoryForBook("romans").length).toBeGreaterThanOrEqual(5);
    for (const e of inHistoryForBook("romans")) {
      expect(e.title).not.toMatch(/\bProof\b/);
      expect(e.limits.length).toBeGreaterThan(0);
    }
    expect(BOOK_AUTHORSHIP["romans"]).toBeDefined();
    expect(script.scenes).toHaveLength(16);
    expect(hasTrivia("romans")).toBe(true);
    const t = getTriviaSet("romans");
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
