import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/2-timothy.json";
import bsb from "@/data/bsb-2-timothy.json";
import cast from "@/data/cast/2-timothy.json";
import cards from "@/data/cards/2-timothy.json";
import scenes from "@/data/ot-scenes/2-timothy.json";
import teaching from "@/data/scene-teaching/2-timothy.json";
import maps from "@/data/maps/2-timothy.json";
import trivia from "@/data/trivia/2-timothy.json";
import { ambientTypeForScene } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";
import { getTriviaSet } from "@/lib/trivia";

const ROOT = path.resolve(__dirname, "..");

describe("2 Timothy non-audio Definition of Done", () => {
  it("is live (enabled: true) and stays textOnly (Read only / Audio coming soon) until audio is recorded", () => {
    expect(book.slug).toBe("2-timothy");
    expect(book.enabled).toBe(true);
    expect(book.textOnly).toBe(true);
  });

  it("includes all 4 chapters and 83 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(4);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(total).toBe(83);
    expect(bsb.chapters[0].verses).toHaveLength(18);
    expect(bsb.chapters[1].verses).toHaveLength(26);
    expect(bsb.chapters[2].verses).toHaveLength(17);
    expect(bsb.chapters[3].verses).toHaveLength(22);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(cast.people.some((p) => p.id === "narrator" || /narrator/i.test(p.name))).toBe(false);
    expect(cards.cards.some((c) => c.id === "char-narrator" || /narrator/i.test(c.title))).toBe(false);
  });

  it("has WebP and -phone.webp art on disk for every scene and card", () => {
    expect(book.scenes).toHaveLength(8);
    expect(scenes.scenes).toHaveLength(8);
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

  it("covers every chapter of 2 Timothy with scenes and valid timeline labels", () => {
    const covered = new Set<number>();
    for (const s of book.scenes) {
      const m = /^2 Timothy (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(s.reference);
      expect(m, `bad ref ${s.reference}`).not.toBeNull();
      covered.add(Number(m![1]));
    }
    expect([...covered].sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
    expect(book.timelineEvents).toHaveLength(8);
    for (const te of book.timelineEvents) {
      expect(te.label.length).toBeLessThanOrEqual(35);
    }
  });

  it("wires authorship, maps, In History witnesses, and Nave's-tagged trivia", () => {
    expect(BOOK_AUTHORSHIP["2-timothy"]).toBeDefined();
    expect(Object.keys(maps.maps)).toHaveLength(4);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    expect(inHistoryForBook("2-timothy").length).toBeGreaterThanOrEqual(4);

    const t = getTriviaSet("2-timothy");
    expect(t).toBeDefined();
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
