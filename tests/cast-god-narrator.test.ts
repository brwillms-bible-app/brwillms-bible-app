import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { characterCardsForJourney } from "@/lib/cards";

const root = path.resolve(__dirname, "..");
const cast = (book: string) =>
  JSON.parse(fs.readFileSync(path.join(root, `src/data/cast/${book}.json`), "utf8")).people as { id: string }[];

describe("Who's in this book includes the narrator and God (Barry, Dec 5 2026)", () => {
  for (const book of ["genesis", "exodus", "leviticus", "ruth", "john"]) {
    it(`${book}: narrator and God cards are on the hub grid`, () => {
      const cards = characterCardsForJourney(book);
      const ids = new Set(cards.map((c) => c.characterId));
      expect(ids.has("narrator")).toBe(true);
      expect(ids.has("the_lord")).toBe(true);
      expect(cast(book).some((p) => p.id === "the_lord")).toBe(true);
    });
  }

  it("God cards reuse the light-only art; narrator cards reuse the existing guide art", () => {
    for (const book of ["exodus", "leviticus", "ruth", "john"]) {
      const cards = characterCardsForJourney(book);
      const god = cards.find((c) => c.characterId === "the_lord")!;
      const narrator = cards.find((c) => c.characterId === "narrator")!;
      expect(god.portrait).toBe("/art/vignettes/char-the_lord.jpg");
      expect(narrator.portrait).toBe("/art/vignettes/char-narrator.jpg");
    }
  });

  it("the narrator is rendered once even when the roster lists it", () => {
    const src = fs.readFileSync(path.join(root, "src/components/book/CastList.tsx"), "utf8");
    expect(src).toContain('if (person.id === "narrator") return null;');
  });
});
