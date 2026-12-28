import { describe, expect, it } from "vitest";
import { findChapterAudio } from "@/lib/speech/audioMap";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-galatians.json";
import book from "@/data/books/galatians.json";
import cards from "@/data/cards/galatians.json";
import cast from "@/data/cast/galatians.json";
import maps from "@/data/maps/galatians.json";
import trivia from "@/data/trivia/galatians.json";
import script from "@/data/narration-scripts/galatians.json";
import inHistory from "@/data/in-history.json";

const root = path.resolve(__dirname, "..");

describe("Galatians non-audio Definition of Done", () => {
  it("is live (enabled: true) with narration audio wired (Barry approved, Dec 28, 2026)", () => {
    expect(book.enabled).toBe(true);
    expect(book.textOnly).toBe(false);
    for (let ch = 1; ch <= 6; ch++) {
      const entry = findChapterAudio("Galatians", ch);
      expect(entry?.file, `Galatians ${ch} audio`).toBeTruthy();
      expect(fs.existsSync(path.join(root, "public", entry!.file!)), `Galatians ${ch} file`).toBe(true);
    }
    expect(book.timelinePhrase.length).toBeLessThanOrEqual(35);
  });

  it("contains all 6 chapters and 149 verbatim BSB verses", () => {
    expect(bsb.chapters).toHaveLength(6);
    const counts = bsb.chapters.map((c) => c.verses.length);
    expect(counts).toEqual([24, 21, 29, 31, 26, 18]);
  });

  it("excludes the Narrator from cast and cards and ships all WebP + phone art on disk", () => {
    expect(cast.people.some((p) => p.id === "narrator")).toBe(false);
    expect(cards.cards.some((c) => c.id === "char-narrator")).toBe(false);
    const charCards = cards.cards.filter((c) => c.type === "character");
    const promiseCards = cards.cards.filter((c) => c.type === "promise");
    expect(charCards.length).toBeGreaterThanOrEqual(5);
    expect(promiseCards.length).toBeGreaterThanOrEqual(3);

    for (const s of book.scenes) {
      const full = path.join(root, "public", s.thumbnail);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing scene art ${s.thumbnail}`).toBe(true);
      expect(fs.existsSync(phone), `missing scene phone art ${phone}`).toBe(true);
    }
    for (const c of cards.cards) {
      const full = path.join(root, "public", c.portrait);
      const phone = full.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(full), `missing card art ${c.portrait}`).toBe(true);
      expect(fs.existsSync(phone), `missing card phone art ${phone}`).toBe(true);
    }
  });

  it("has maps with 2-3 focus labels, verified In History entries, and full narration script", () => {
    const mapEntries = Object.values(maps.maps);
    expect(mapEntries).toHaveLength(4);
    for (const m of mapEntries) {
      expect(m.focusPlaces.length).toBeGreaterThanOrEqual(2);
      expect(m.focusPlaces.length).toBeLessThanOrEqual(3);
    }
    const galHistory = (inHistory as { book: string }[]).filter((h) => h.book === "galatians");
    expect(galHistory.length).toBeGreaterThanOrEqual(4);
    expect(script.scenes).toHaveLength(book.scenes.length);
  });

  it("verifies all 45 quiz & checkpoint quotes against verbatim BSB text and Nave's topic tags", () => {
    const verseMap = new Map<string, string>();
    for (const ch of bsb.chapters) {
      for (const v of ch.verses) verseMap.set(`${ch.chapter}:${v.verse}`, v.text);
    }
    const allQs = [...trivia.questions, ...trivia.checkpoints.flatMap((cp) => cp.questions)];
    expect(trivia.questions).toHaveLength(15);
    expect(allQs).toHaveLength(45);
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
