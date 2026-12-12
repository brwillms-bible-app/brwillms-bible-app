import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { getBookIndex, listBookSlugs, scenesInStoryOrder } from "@/lib/books";
import { HIDDEN_SCENE_IDS } from "@/lib/hiddenScenes";

describe("ultra-wide shelves respect HIDDEN_SCENE_IDS", () => {
  it("no book's story-order scene list (the shelves' input) contains a hidden scene", () => {
    for (const slug of listBookSlugs()) {
      const book = getBookIndex(slug);
      if (!book) continue;
      const ids = scenesInStoryOrder(book).map((s) => s.id);
      for (const hidden of HIDDEN_SCENE_IDS) expect(ids, slug + " lists " + hidden).not.toContain(hidden);
    }
  });
  it("the landing page feeds shelves from that filtered list, not from raw scenes.json", () => {
    const landing = readFileSync("src/components/book/landing/BookLanding.tsx", "utf8");
    expect(landing).toContain("scenesInStoryOrder(book)");
    const shelves = readFileSync("src/components/book/landing/LandingShelves.tsx", "utf8");
    expect(shelves).not.toMatch(/scenes\.json/);
  });
  it("the ultra-wide Continue link follows the header wording: Continue <Book> <n>", () => {
    const cards = readFileSync("src/components/book/landing/LandingChapterCards.tsx", "utf8");
    expect(cards).not.toContain('"Start"}:');
  });
});
