import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/jonah.json";
import bsb from "@/data/bsb-jonah.json";
import cast from "@/data/cast/jonah.json";
import cards from "@/data/cards/jonah.json";
import scenes from "@/data/ot-scenes/jonah.json";
import teaching from "@/data/scene-teaching/jonah.json";
import maps from "@/data/maps/jonah.json";
import script from "@/data/narration-scripts/jonah.json";
import trivia from "@/data/trivia/jonah.json";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";
import { inHistoryForBook } from "@/lib/inHistory";
import { ambientTypeForScene } from "@/lib/ambient";
import { findChapterAudio } from "@/lib/speech/audioMap";

const ROOT = path.resolve(__dirname, "..");

describe("Jonah book data (non-audio Definition of Done)", () => {
  it("is live (enabled: true) with narration audio wired (Barry approved, Dec 28, 2026)", () => {
    expect(book.id).toBe("jonah");
    expect(book.slug).toBe("jonah");
    expect(book.enabled).toBe(true);
    expect(book.textOnly).toBe(false);
    for (let ch = 1; ch <= 4; ch++) {
      const entry = findChapterAudio("Jonah", ch);
      expect(entry?.file, `Jonah ${ch} audio`).toBeTruthy();
      expect(fs.existsSync(path.join(ROOT, "public", entry!.file!)), `Jonah ${ch} file`).toBe(true);
    }
  });

  it("includes all 4 chapters and 48 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(4);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(total).toBe(48);
    expect(bsb.chapters[0].verses).toHaveLength(17);
  });

  it("matches every bundled verse verbatim to data/bsb-official.txt", () => {
    const official = new Map<string, string>();
    for (const line of fs.readFileSync(path.join(ROOT, "data", "bsb-official.txt"), "utf8").split(/\r?\n/)) {
      const m = /^Jonah (\d+):(\d+)\t(.*)$/.exec(line);
      if (m) official.set(`${m[1]}:${m[2]}`, m[3].trim());
    }
    expect(official.size).toBe(48);
    for (const ch of bsb.chapters) for (const v of ch.verses) expect(v.text).toBe(official.get(`${ch.chapter}:${v.verse}`));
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

  it("covers every chapter of Jonah with scenes", () => {
    const covered = new Set<number>();
    for (const s of book.scenes) {
      const m = /^Jonah (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(s.reference)!;
      const c1 = Number(m[1]);
      const c2 = m[3] ? Number(m[3]) : c1;
      for (let c = c1; c <= c2; c++) covered.add(c);
    }
    expect([...covered].sort((a, b) => a - b)).toEqual(Array.from({ length: 4 }, (_, i) => i + 1));
  });

  it("wires maps, In History, authorship, narration scripts, and verbatim BSB trivia with Nave's topics", () => {
    expect(Object.keys(maps.maps)).toHaveLength(4);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    expect(inHistoryForBook("jonah").length).toBeGreaterThanOrEqual(5);
    for (const e of inHistoryForBook("jonah")) {
      expect(e.title).not.toMatch(/\bProof\b/);
      expect(e.limits.length).toBeGreaterThan(0);
    }
    expect(BOOK_AUTHORSHIP["jonah"]).toBeDefined();
    expect(script.scenes).toHaveLength(8);
    expect(hasTrivia("jonah")).toBe(true);
    const t = getTriviaSet("jonah");
    expect(t?.questions).toHaveLength(15);
    expect(t?.checkpoints).toHaveLength(3);

    const verseMap = new Map<string, string>();
    for (const ch of bsb.chapters) {
      for (const v of ch.verses) verseMap.set(`${ch.chapter}:${v.verse}`, v.text);
    }
    const allQs = [...trivia.questions, ...trivia.checkpoints.flatMap((cp) => cp.questions)];
    expect(allQs).toHaveLength(34);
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
