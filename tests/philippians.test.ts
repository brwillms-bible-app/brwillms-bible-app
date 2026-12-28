import { describe, it, expect } from "vitest";
import { findChapterAudio } from "@/lib/speech/audioMap";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/philippians.json";
import bsb from "@/data/bsb-philippians.json";
import cast from "@/data/cast/philippians.json";
import cards from "@/data/cards/philippians.json";
import scenes from "@/data/ot-scenes/philippians.json";
import teaching from "@/data/scene-teaching/philippians.json";
import maps from "@/data/maps/philippians.json";
import trivia from "@/data/trivia/philippians.json";
import { ambientTypeForScene } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { inHistoryForBook } from "@/lib/inHistory";
import { getTriviaSet } from "@/lib/trivia";

const ROOT = path.resolve(__dirname, "..");

describe("Philippians non-audio Definition of Done", () => {
  it("is live (enabled: true) with narration audio wired (Barry approved, Dec 28, 2026)", () => {
    expect(book.slug).toBe("philippians");
    expect(book.enabled).toBe(true);
    expect(book.textOnly).toBe(false);
    for (let ch = 1; ch <= 4; ch++) {
      const entry = findChapterAudio("Philippians", ch);
      expect(entry?.file, `Philippians ${ch} audio`).toBeTruthy();
      expect(fs.existsSync(path.join(ROOT, "public", entry!.file!)), `Philippians ${ch} file`).toBe(true);
    }
  });

  it("includes all 4 chapters and 104 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(4);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(total).toBe(104);
    expect(bsb.chapters[0].verses).toHaveLength(30);
    expect(bsb.chapters[1].verses).toHaveLength(30);
    expect(bsb.chapters[2].verses).toHaveLength(21);
    expect(bsb.chapters[3].verses).toHaveLength(23);
  });

  it("never includes Narrator in cast or collectible cards", () => {
    expect(cast.people.some((p) => p.id === "narrator" || /narrator/i.test(p.name))).toBe(false);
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
    expect(cards.cards).toHaveLength(8);
    expect(cards.cards.filter((c) => c.type === "character")).toHaveLength(4);
    expect(cards.cards.filter((c) => c.type === "promise")).toHaveLength(4);
    for (const c of cards.cards) {
      const full = path.join(ROOT, "public", c.portrait);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing ${full}`).toBe(true);
      expect(fs.existsSync(phone), `missing ${phone}`).toBe(true);
    }
  });

  it("covers every chapter of Philippians with scenes and valid timeline labels", () => {
    const covered = new Set<number>();
    for (const s of book.scenes) {
      const m = /^Philippians (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(s.reference);
      expect(m, `bad ref ${s.reference}`).not.toBeNull();
      covered.add(Number(m![1]));
    }
    expect([...covered].sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
    expect(book.timelineEvents).toHaveLength(7);
    for (const te of book.timelineEvents) {
      expect(te.label.length).toBeLessThanOrEqual(35);
    }
  });

  it("wires authorship, maps, In History witnesses, and Nave's-tagged trivia", () => {
    expect(BOOK_AUTHORSHIP.philippians).toBeDefined();
    expect(Object.keys(maps.maps)).toHaveLength(4);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    expect(inHistoryForBook("philippians").length).toBeGreaterThanOrEqual(4);

    const t = getTriviaSet("philippians");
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
