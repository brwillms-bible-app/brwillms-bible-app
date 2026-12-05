import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  cardForCastPerson,
  characterCardsForJourney,
  cardState,
  getCollectionCard,
  visibleCardsForBook,
  SHARED_CAST_CARD_IDS,
} from "@/lib/cards";
import { getBookIndex, getRawBookIndex } from "@/lib/books";


const root = path.resolve(__dirname, "..");
const BOOKS = ["genesis", "exodus", "leviticus", "ruth", "john", "deuteronomy", "luke"] as const;
const cast = (book: string) =>
  JSON.parse(fs.readFileSync(path.join(root, `src/data/cast/${book}.json`), "utf8")).people as {
    id: string;
    cardId?: string;
  }[];
const cardsFile = (book: string) =>
  JSON.parse(fs.readFileSync(path.join(root, `src/data/cards/${book}.json`), "utf8")).cards as {
    id: string;
    characterId?: string;
  }[];

describe("One narrator card and one God card, shown in every book's cast list (Barry, Dec 5 2026, 7:27 AM CT)", () => {
  it("keeps a single card of each in the data, earned by finishing Day One", () => {
    const narrator = getCollectionCard(SHARED_CAST_CARD_IDS.narrator)!;
    const god = getCollectionCard(SHARED_CAST_CARD_IDS.the_lord)!;
    expect(narrator.bookId).toBe("genesis");
    expect(god.bookId).toBe("genesis");
    expect(narrator.sceneId).toBe("creation-light");
    expect(god.sceneId).toBe("creation-light");
    expect(cardState(narrator, [])).toBe("locked");
    expect(cardState(god, [])).toBe("locked");
    expect(cardState(narrator, ["creation-light"])).toBe("unlocked");
    expect(cardState(god, ["creation-light"])).toBe("unlocked");
    const all = visibleCardsForBook("all");
    expect(all.filter((c) => c.id === "char-narrator")).toHaveLength(1);
    expect(all.filter((c) => c.id === "char-the_lord")).toHaveLength(1);
    expect(all.filter((c) => c.characterId === "narrator")).toHaveLength(1);
    expect(all.filter((c) => c.characterId === "the_lord")).toHaveLength(1);
  });

  it("does not keep per-book copies in any later book's card file", () => {
    for (const book of BOOKS) {
      const copies = cardsFile(book).filter(
        (c) =>
          c.id !== "char-narrator" &&
          c.id !== "char-the_lord" &&
          (c.characterId === "narrator" ||
            c.characterId === "the_lord" ||
            c.id.includes("narrator") ||
            c.id.includes("the_lord")),
      );
      expect(copies, book).toEqual([]);
      if (book !== "genesis") {
        expect(cardsFile(book).some((c) => c.id === "char-narrator" || c.id === "char-the_lord"), book).toBe(false);
      }
    }
  });

  it("references the same card ids from every book's roster, so each hub list shows them", () => {
    for (const book of BOOKS) {
      const people = cast(book);
      const narrator = people.find((p) => p.id === "narrator")!;
      const god = people.find((p) => p.id === "the_lord")!;
      expect(narrator, book).toBeTruthy();
      expect(god, book).toBeTruthy();
      expect(narrator.cardId, book).toBe("char-narrator");
      expect(god.cardId, book).toBe("char-the_lord");
      const journey = characterCardsForJourney(book);
      const n = journey.find((c) => c.characterId === "narrator")!;
      const g = journey.find((c) => c.characterId === "the_lord")!;
      expect(n.id, book).toBe("char-narrator");
      expect(g.id, book).toBe("char-the_lord");
      expect(cardForCastPerson(narrator, journey)?.id, book).toBe("char-narrator");
      expect(cardForCastPerson(god, journey)?.id, book).toBe("char-the_lord");
    }
  });

  it("still unlocks on another book's hub after Day One, instead of following that book's scenes", () => {
    const narrator = getCollectionCard("char-narrator")!;
    const deutScenes = getRawBookIndex("deuteronomy")!.scenes;
    expect(deutScenes.some((s) => s.id === "creation-light")).toBe(false);
    expect(cardState(narrator, [], deutScenes)).toBe("locked");
    expect(cardState(narrator, ["creation-light"], deutScenes)).toBe("unlocked");
  });

  it("keeps the shared pair on the live Deuteronomy and Luke hubs after v1 scope", () => {
    for (const book of ["deuteronomy", "luke"] as const) {
      const index = getBookIndex(book) ?? getRawBookIndex(book);
      expect(index, book).toBeTruthy();
      expect(index!.cast.some((p) => p.id === "narrator" && p.cardId === "char-narrator"), book).toBe(true);
      expect(index!.cast.some((p) => p.id === "the_lord" && p.cardId === "char-the_lord"), book).toBe(true);
    }
  });
});
