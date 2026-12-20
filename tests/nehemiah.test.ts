import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import bsb from "@/data/bsb-nehemiah.json";
import bookIndex from "@/data/books/nehemiah.json";
import otScenes from "@/data/ot-scenes/nehemiah.json";
import cast from "@/data/cast/nehemiah.json";
import cards from "@/data/cards/nehemiah.json";
import maps from "@/data/maps/nehemiah.json";
import trivia from "@/data/trivia/nehemiah.json";
import script from "@/data/narration-scripts/nehemiah.json";
import { ambientTypeForScene } from "@/lib/ambient";
import { BOOK_AUTHORSHIP } from "@/lib/bookAuthorship";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { bookSlugForSceneId } from "@/lib/sceneBookLookup";
import { inHistoryForBook } from "@/lib/inHistory";
import { getTriviaSet, hasTrivia } from "@/lib/trivia";

describe("Nehemiah non-audio build", () => {
  it("contains all 13 chapters and 406 official BSB verses", () => {
    expect(bsb.book).toBe("Nehemiah");
    expect(bsb.chapters).toHaveLength(13);
    const totalVerses = bsb.chapters.reduce((sum, ch) => sum + ch.verses.length, 0);
    expect(totalVerses).toBe(406);
  });

  it("stays disabled and textOnly until audio is recorded", () => {
    expect(bookIndex.enabled).toBe(false);
    expect(bookIndex.textOnly).toBe(true);
    expect(bookIndex.slug).toBe("nehemiah");
  });

  it("has 15 scenes wired into ot-scenes, teaching, ambient, lookup, and WebP art", () => {
    expect(bookIndex.scenes).toHaveLength(15);
    expect(otScenes.scenes).toHaveLength(15);
    expect(script.scenes).toHaveLength(15);
    expect(bookIndex.timelineSections.length).toBeGreaterThanOrEqual(5);

    for (const scene of bookIndex.scenes) {
      expect(bookSlugForSceneId(scene.id)).toBe("nehemiah");
      expect(ambientTypeForScene(scene.id)).not.toBeNull();
      const t = sceneTeaching("nehemiah", scene.id);
      expect(t).not.toBeNull();
      expect(t?.synopsis.length).toBeGreaterThan(20);
      expect(t?.whyItMatters.length).toBeGreaterThan(10);

      const fullArt = path.join(process.cwd(), "public", scene.thumbnail.replace(/^\//, ""));
      const phoneArt = fullArt.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullArt)).toBe(true);
      expect(fs.existsSync(phoneArt)).toBe(true);
    }
  });

  it("never includes the Narrator in cast or collectible cards, and every card has WebP art", () => {
    expect(cast.people.some((p) => p.id.includes("narrator"))).toBe(false);
    expect(cards.cards.some((c) => c.id.includes("narrator"))).toBe(false);
    expect(cast.people.length).toBe(10);
    expect(cards.cards.length).toBe(12);

    for (const card of cards.cards) {
      const fullArt = path.join(process.cwd(), "public", card.portrait.replace(/^\//, ""));
      const phoneArt = fullArt.replace(/\.webp$/, "-phone.webp");
      expect(fs.existsSync(fullArt)).toBe(true);
      expect(fs.existsSync(phoneArt)).toBe(true);
    }
  });

  it("has 4 maps with 2-3 focusPlaces each and 2 routes", () => {
    const mapEntries = Object.values(maps.maps);
    expect(mapEntries).toHaveLength(4);
    expect(Object.keys(maps.routes)).toHaveLength(2);
    for (const m of mapEntries) {
      expect(m.focusPlaces.length).toBeGreaterThanOrEqual(2);
      expect(m.focusPlaces.length).toBeLessThanOrEqual(3);
    }
  });

  it("has verified In History entries, authorship, and verbatim BSB trivia + checkpoints", () => {
    const ih = inHistoryForBook("nehemiah");
    expect(ih.length).toBe(5);
    expect(BOOK_AUTHORSHIP["nehemiah"]).toBeDefined();
    expect(hasTrivia("nehemiah")).toBe(true);
    const t = getTriviaSet("nehemiah");
    expect(t?.questions).toHaveLength(15);
    expect(t?.checkpoints).toHaveLength(5);

    const verseMap = new Map<string, string>();
    for (const ch of bsb.chapters) {
      for (const v of ch.verses) verseMap.set(`${ch.chapter}:${v.verse}`, v.text);
    }
    const allQs = [...trivia.questions, ...trivia.checkpoints.flatMap((cp) => cp.questions)];
    for (const q of allQs) {
      const joined: string[] = [];
      for (let v = q.proof.verseStart; v <= q.proof.verseEnd; v++) {
        joined.push(verseMap.get(`${q.proof.chapter}:${v}`) ?? "");
      }
      expect(joined.join(" ")).toContain(q.proof.quote);
    }
  });
});
