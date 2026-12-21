import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  allCollectionCards,
  bookSlugForCard,
  characterCards,
  characterCardsForJourney,
  visibleCardsForBook,
  type CollectionCard,
} from "@/lib/cards";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function card(partial: Partial<CollectionCard> & Pick<CollectionCard, "id" | "bookId" | "passageRef">): CollectionCard {
  return {
    title: partial.title ?? partial.id,
    type: "character",
    sceneId: null,
    blurb: "Test blurb.",
    era: "Primeval",
    ...partial,
  };
}

describe("Journey character cards are scoped to the open book", () => {
  it("shows only Genesis characters when the Journey book is Genesis", () => {
    const journey = characterCardsForJourney("genesis");
    expect(journey.length).toBeGreaterThan(0);
    expect(journey.every((item) => item.type === "character")).toBe(true);
    // Genesis characters include Genesis-tagged cards plus any explicitly linked shared cast cards (e.g. Enoch from Jude).
    const sharedGenesis = new Set(["char-enoch-seventh-from-adam"]);
    expect(journey.every((item) => bookSlugForCard(item) === "genesis" || sharedGenesis.has(item.id))).toBe(true);
    expect(journey.map((item) => item.id)).toEqual(
      expect.arrayContaining(["char-cain", "char-abel", "char-adam", "char-eve", "char-noah", "char-abram", "char-hagar", "char-isaac", "char-jacob", "char-laban", "char-rachel", "char-leah", "char-enoch-seventh-from-adam"]),
    );
    // Existing tagged Genesis characters plus linked shared cast cards come from the live catalog.
    const genesisCharacters = characterCards("genesis");
    expect(journey.map((item) => item.id).sort()).toEqual([...genesisCharacters.map((item) => item.id), ...sharedGenesis].sort());
  });

  it("hides a card tagged to another book in Journey but keeps it in My Collection", () => {
    const moses = card({
      id: "char-moses-test",
      title: "Moses",
      bookId: "exodus",
      book: "Exodus",
      passageRef: "Exodus 2:10",
      characterId: "moses",
      era: "Egypt",
    });
    // Tagging can also come from passageRef alone, or from the optional book field.
    expect(bookSlugForCard({ bookId: "", passageRef: "Exodus 3:1" })).toBe("exodus");
    expect(bookSlugForCard({ bookId: "", passageRef: "", book: "Exodus" })).toBe("exodus");

    const mixed = [...allCollectionCards(), moses];
    const journey = characterCardsForJourney("genesis", mixed);
    expect(journey.some((item) => item.id === "char-adam")).toBe(true);
    expect(journey.some((item) => item.id === "char-moses-test")).toBe(false);
    const exodusJourney = characterCardsForJourney("exodus", mixed);
    expect(exodusJourney.map((item) => item.id)).toContain("char-moses-test");
    const shared = new Set(["char-narrator", "char-the_lord"]);
    expect(exodusJourney.every((item) => bookSlugForCard(item) === "exodus" || shared.has(item.id))).toBe(true);
    expect(exodusJourney.map((item) => item.id)).toEqual(expect.arrayContaining(["char-the_lord"]));
    expect(exodusJourney.map((item) => item.id)).not.toContain("char-narrator");

    // My Collection is the full archive and is not filtered by the Journey book.
    const collection = visibleCardsForBook("genesis");
    expect(collection.some((item) => item.id === "char-adam")).toBe(true);
    expect(mixed.some((item) => item.id === "char-moses-test")).toBe(true);
    expect(src("src/components/collection/CollectionClient.tsx")).toContain("visibleCardsForBook(bookId)");
    expect(src("src/components/collection/CollectionClient.tsx")).not.toContain("characterCardsForJourney");
    expect(src("src/components/book/CastList.tsx")).toContain("characterCardsForJourney(bookId)");
    expect(src("src/components/book/CastList.tsx")).toContain("No characters for this book yet.");
    expect(src("src/components/book/BookHubClient.tsx")).toContain("bookId={book.slug}");
    expect(src("src/components/book/OverviewExtras.tsx")).toContain("bookId={book.slug}");
  });
});
