import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import book from "@/data/books/1-timothy.json";
import bsb from "@/data/bsb-1-timothy.json";
import cast from "@/data/cast/1-timothy.json";
import cards from "@/data/cards/1-timothy.json";
import scenes from "@/data/ot-scenes/1-timothy.json";
import teaching from "@/data/scene-teaching/1-timothy.json";
import maps from "@/data/maps/1-timothy.json";
import scripts from "@/data/narration-scripts/1-timothy.json";
import trivia from "@/data/trivia/1-timothy.json";
import { inHistoryForBook } from "@/lib/inHistory";
import { getTriviaSet } from "@/lib/trivia";
import { ambientTypeForScene } from "@/lib/ambient";

const PUBLIC_DIR = path.join(process.cwd(), "public");

describe("1 Timothy non-audio Definition of Done", () => {
  it("keeps 1 Timothy live (enabled: true) and marked textOnly until audio is recorded", () => {
    expect(book.slug).toBe("1-timothy");
    expect(book.enabled).toBe(true);
    expect(book.textOnly).toBe(true);
  });

  it("includes all 6 chapters and 113 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(6);
    const total = bsb.chapters.reduce((n, ch) => n + ch.verses.length, 0);
    expect(total).toBe(113);
  });

  it("has 6 curated scenes with teaching notes, ambient tags, maps, and WebP + phone art", () => {
    expect(book.scenes).toHaveLength(6);
    expect(scenes.scenes).toHaveLength(6);
    for (const s of book.scenes) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(teaching.scenes[s.id as keyof typeof teaching.scenes]).toBeDefined();
      expect(ambientTypeForScene(s.id)).not.toBeNull();
      expect(maps.maps[s.mapId as keyof typeof maps.maps]).toBeDefined();
      const fullPath = path.join(PUBLIC_DIR, s.thumbnail.replace(/^\//, ""));
      const phonePath = fullPath.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullPath)).toBe(true);
      expect(fs.existsSync(phonePath)).toBe(true);
    }
    for (const s of book.scenes) {
      expect(s.title.length).toBeLessThanOrEqual(60);
    }
  });

  it("excludes Narrator from cast and collectible cards and ships full + phone WebP portraits", () => {
    expect(cast.people.length).toBe(3);
    for (const p of cast.people) {
      expect(p.id).not.toContain("narrator");
      expect(p.name.toLowerCase()).not.toContain("narrator");
    }
    expect(cards.cards.length).toBe(6);
    for (const c of cards.cards) {
      expect(c.id).not.toContain("narrator");
      expect(c.title.toLowerCase()).not.toContain("narrator");
      const fullPath = path.join(PUBLIC_DIR, c.portrait.replace(/^\//, ""));
      const phonePath = fullPath.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullPath)).toBe(true);
      expect(fs.existsSync(phonePath)).toBe(true);
    }
  });

  it("has full narration scripts for all 6 scenes and 4 In History notes", () => {
    expect(scripts.scenes).toHaveLength(6);
    const notes = inHistoryForBook("1-timothy");
    expect(notes.length).toBe(4);
    for (const n of notes) {
      expect(n.limits.length).toBeGreaterThan(10);
    }
  });

  it("has 15 main quiz questions + 3 checkpoints (30 total), all verbatim BSB quotes and Nave-tagged", () => {
    const t = getTriviaSet("1-timothy");
    expect(t).toBeDefined();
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
