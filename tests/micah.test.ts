import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/micah.json";
import bsb from "@/data/bsb-micah.json";
import cast from "@/data/cast/micah.json";
import cards from "@/data/cards/micah.json";
import scenes from "@/data/ot-scenes/micah.json";
import teaching from "@/data/scene-teaching/micah.json";
import maps from "@/data/maps/micah.json";
import script from "@/data/narration-scripts/micah.json";
import trivia from "@/data/trivia/micah.json";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";
import { inHistoryForBook } from "@/lib/inHistory";
import { ambientTypeForScene } from "@/lib/ambient";

const ROOT = path.resolve(__dirname, "..");

describe("Micah book data (non-audio Definition of Done)", () => {
  it("keeps book disabled & textOnly until audio is recorded", () => {
    expect(book.id).toBe("micah");
    expect(book.slug).toBe("micah");
    expect(book.enabled).toBe(false);
    expect(book.textOnly).toBe(true);
  });

  it("includes all 7 chapters and 105 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(7);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(total).toBe(105);
    expect(bsb.chapters[1].verses).toHaveLength(13);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(cast.people.some((p) => p.id === "narrator" || /narrator/i.test(p.name))).toBe(false);
    expect(cards.cards.some((c) => c.id === "char-narrator" || /narrator/i.test(c.title))).toBe(false);
  });

  it("has WebP and -phone.webp art on disk for every scene and card", () => {
    expect(book.scenes).toHaveLength(10);
    expect(scenes.scenes).toHaveLength(10);
    for (const s of scenes.scenes) {
      const full = path.join(ROOT, "public", s.image);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
      expect(ambientTypeForScene(s.id)).not.toBeNull();
      expect((teaching.scenes as Record<string, unknown>)[s.id]).toBeDefined();
    }
    expect(cards.cards).toHaveLength(8);
    expect(cards.cards.filter((c) => c.type === "character")).toHaveLength(5);
    expect(cards.cards.filter((c) => c.type === "promise")).toHaveLength(3);
    for (const c of cards.cards) {
      const full = path.join(ROOT, "public", c.portrait);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
    }
  });

  it("covers every chapter of Micah with scenes", () => {
    const covered = new Set<number>();
    for (const s of book.scenes) {
      const m = /^Micah (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(s.reference)!;
      const c1 = Number(m[1]);
      const c2 = m[3] ? Number(m[3]) : c1;
      for (let c = c1; c <= c2; c++) covered.add(c);
    }
    expect([...covered].sort((a, b) => a - b)).toEqual(Array.from({ length: 7 }, (_, i) => i + 1));
  });

  it("wires maps, In History, authorship, narration scripts, and verbatim BSB trivia with Nave's topics", () => {
    expect(Object.keys(maps.maps)).toHaveLength(4);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    expect(inHistoryForBook("micah").length).toBeGreaterThanOrEqual(5);
    for (const e of inHistoryForBook("micah")) {
      expect(e.title).not.toMatch(/\bProof\b/);
      expect(e.limits.length).toBeGreaterThan(0);
    }
    expect(BOOK_AUTHORSHIP["micah"]).toBeDefined();
    expect(script.scenes).toHaveLength(10);
    expect(hasTrivia("micah")).toBe(true);
    const t = getTriviaSet("micah");
    expect(t?.questions).toHaveLength(15);
    expect(t?.checkpoints).toHaveLength(3);

    const verseMap = new Map<string, string>();
    for (const ch of bsb.chapters) {
      for (const v of ch.verses) verseMap.set(`${ch.chapter}:${v.verse}`, v.text);
    }
    const allQs = [...trivia.questions, ...trivia.checkpoints.flatMap((cp) => cp.questions)];
    expect(allQs).toHaveLength(33);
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
