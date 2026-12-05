import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import deutCards from "@/data/cards/deuteronomy.json";
import deutCast from "@/data/cast/deuteronomy.json";
import lukeCards from "@/data/cards/luke.json";
import lukeCast from "@/data/cast/luke.json";
import { cardState, characterCardsForJourney, cardsForBook, visibleCardsForBook, type CollectionCard } from "@/lib/cards";
import { getRawBookIndex } from "@/lib/books";

const pub = (p: string) => existsSync(join(process.cwd(), "public", p));

describe("Deuteronomy cast data (dormant until the book is enabled)", () => {
  const cards = (deutCards as { cards: CollectionCard[] }).cards;
  const people = (deutCast as { people: { id: string }[] }).people;
  it("has the seven character cards, each with art on disk and a matching roster entry", () => {
    expect(cards.map((c) => c.id)).toEqual([
      "char-moses", "char-joshua", "char-caleb", "char-aaron",
      "char-levitical-priests", "char-elders-of-israel", "char-new-generation",
    ]);
    for (const c of cards) {
      expect(c.type).toBe("character");
      expect(pub(c.portrait!)).toBe(true);
      expect(people.some((p) => p.id === c.characterId)).toBe(true);
    }
    expect(people).toHaveLength(7);
  });
  it("does not show up in the app while the book stays disabled", () => {
    expect(getRawBookIndex("deuteronomy")).toBeUndefined();
    expect(cardsForBook("deuteronomy")).toEqual([]);
  });
});

describe("Luke cast list", () => {
  const cards = (lukeCards as { cards: CollectionCard[] }).cards;
  it("has nine existing portraits plus Satan as the serpent, all revealed", () => {
    expect(cards).toHaveLength(10);
    const satan = cards.find((c) => c.characterId === "satan")!;
    expect(satan.portrait).toBe("/art/vignettes/char-satan.jpg");
    for (const c of cards) {
      expect(pub(c.portrait!)).toBe(true);
      expect(cardState(c, [])).toBe("unlocked");
    }
  });
  it("roster ids match the card character ids and the journey picks them all", () => {
    const people = (lukeCast as { people: { id: string }[] }).people;
    expect(people.map((p) => p.id).sort()).toEqual(cards.map((c) => c.characterId!).sort());
    expect(characterCardsForJourney("luke")).toHaveLength(10);
  });
  it("stays out of My Album", () => {
    expect(visibleCardsForBook("luke")).toEqual([]);
    expect(visibleCardsForBook("all").some((c) => c.bookId === "luke")).toBe(false);
  });
});

describe("Luke hub roster survives the v1 scope filter", () => {
  it("getBookIndex('luke') keeps all ten people", async () => {
    const { getBookIndex } = await import("@/lib/books");
    expect(getBookIndex("luke")!.cast).toHaveLength(10);
  });
});
