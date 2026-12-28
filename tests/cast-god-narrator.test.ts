import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  cardForCastPerson,
  characterCardsForJourney,
  cardState,
  getCollectionCard,
  visibleCardsForBook,
  allCollectionCards,
  SHARED_CAST_CARD_IDS,
} from "@/lib/cards";
import { getBookIndex, getRawBookIndex } from "@/lib/books";

const root = path.resolve(__dirname, "..");
const BOOKS = ["genesis", "exodus", "leviticus", "ruth", "john", "deuteronomy", "luke"] as const;
const cast = (book: string) =>
  JSON.parse(fs.readFileSync(path.join(root, "src/data/cast/" + book + ".json"), "utf8")).people as {
    id: string;
    cardId?: string;
  }[];

// Barry, Dec 20 2026: the Narrator is only the audio narration voice and is never shown
// alongside biblical people in People/Cast lists, My Album, or Portraits, and has no card.
describe("The Narrator is never a People/Cast entry or collectible card; one shared God card (Barry, Dec 20 2026)", () => {
  it("keeps no narrator card anywhere, and one God card earned by finishing Day One", () => {
    expect(getCollectionCard("char-narrator")).toBeUndefined();
    expect(allCollectionCards().filter((c) => c.id === "char-narrator" || c.characterId === "narrator")).toHaveLength(0);
    expect(visibleCardsForBook("all").filter((c) => c.characterId === "narrator")).toHaveLength(0);
    const god = getCollectionCard(SHARED_CAST_CARD_IDS.the_lord)!;
    expect(god.bookId).toBe("genesis");
    expect(god.sceneId).toBe("creation-light");
    expect(cardState(god, [])).toBe("locked");
    expect(cardState(god, ["creation-light"])).toBe("unlocked");
    expect(visibleCardsForBook("all").filter((c) => c.id === "char-the_lord")).toHaveLength(1);
  });

  it("never puts the narrator on a book's journey cards, but still shows the shared God card", () => {
    for (const book of BOOKS) {
      const journey = characterCardsForJourney(book);
      expect(journey.some((c) => c.id === "char-narrator" || c.characterId === "narrator"), book).toBe(false);
      expect(journey.find((c) => c.characterId === "the_lord")?.id, book).toBe("char-the_lord");
      const narrator = cast(book).find((p) => p.id === "narrator");
      if (narrator) expect(cardForCastPerson(narrator, journey), book).toBeUndefined();
    }
  });

  it("keeps the narrator out of cast data; audio narration and speaker checks do not use the cast roster", () => {
    for (const book of BOOKS) {
      expect(cast(book).some((p) => p.id === "narrator"), book).toBe(false);
    }
  });

  it("keeps the shared God card on the live Deuteronomy and Luke hubs after v1 scope", () => {
    for (const book of ["deuteronomy", "luke"] as const) {
      const index = getBookIndex(book) ?? getRawBookIndex(book);
      expect(index, book).toBeTruthy();
      expect(index!.cast.some((p) => p.id === "the_lord" && p.cardId === "char-the_lord"), book).toBe(true);
    }
  });
});
