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

describe("Deuteronomy cast data (enabled on this preview)", () => {
  const cards = (deutCards as { cards: CollectionCard[] }).cards.filter((c) => c.type === "character");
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
    expect(people.filter((p) => p.id !== "narrator" && p.id !== "the_lord")).toHaveLength(7);
    expect(people).toHaveLength(8);
  });
  it("is enabled with the seven character cards available on the journey", () => {
    const book = getRawBookIndex("deuteronomy");
    expect(book).toBeTruthy();
    expect(book!.enabled).toBe(true);
    expect(book!.scenes).toHaveLength(36);
    expect(cardsForBook("deuteronomy").filter((c) => c.type === "character")).toHaveLength(7);
    expect(characterCardsForJourney("deuteronomy").filter((c) => !["char-narrator", "char-the_lord"].includes(c.id))).toHaveLength(7);
    expect(characterCardsForJourney("deuteronomy").map((c) => c.id)[0]).toBe("char-the_lord");
    expect(characterCardsForJourney("deuteronomy").some((c) => c.id === "char-narrator")).toBe(false);
  });
});

describe("Luke cast list", () => {
  const cards = (lukeCards as { cards: CollectionCard[] }).cards.filter((c) => c.type === "character");
  it("has nine existing portraits plus Satan as the serpent, all revealed", () => {
    expect(cards).toHaveLength(10);
    const satan = cards.find((c) => c.characterId === "satan")!;
    expect(satan.portrait).toBe("/art/vignettes/char-satan.webp");
    for (const c of cards) {
      expect(pub(c.portrait!)).toBe(true);
      expect(cardState(c, [])).toBe("unlocked");
    }
  });
  it("roster ids match the card character ids and the journey picks them all", () => {
    const people = (lukeCast as { people: { id: string }[] }).people;
    const localIds = people.map((p) => p.id).filter((id) => id !== "narrator" && id !== "the_lord").sort();
    expect(localIds).toEqual(cards.map((c) => c.characterId!).sort());
    expect(people.some((p) => p.id === "narrator")).toBe(false);
    expect(people.some((p) => p.id === "the_lord")).toBe(true);
    expect(characterCardsForJourney("luke").filter((c) => !['char-narrator', 'char-the_lord'].includes(c.id))).toHaveLength(10);
    expect(characterCardsForJourney("luke").map((c) => c.id)[0]).toBe("char-the_lord");
    expect(characterCardsForJourney("luke").some((c) => c.id === "char-narrator")).toBe(false);
  });
  it("keeps the intro portraits out of My Album; only Luke's promise cards (Dec 19, 2026) are collectible", () => {
    const visible = visibleCardsForBook("luke");
    expect(visible.filter((c) => c.type === "character")).toEqual([]);
    expect(visible.map((c) => c.id)).toEqual(["promise-savior-born", "promise-little-flock", "promise-of-the-father"]);
    expect(visibleCardsForBook("all").filter((c) => c.bookId === "luke" && c.type === "character")).toEqual([]);
  });
});

describe("Luke hub roster survives the v1 scope filter", () => {
  it("getBookIndex('luke') keeps all ten people", async () => {
    const { getBookIndex } = await import("@/lib/books");
    expect(getBookIndex("luke")!.cast).toHaveLength(11);
    expect(getBookIndex("luke")!.cast.filter((p) => p.id === "narrator")).toHaveLength(0);
    expect(getBookIndex("luke")!.cast.filter((p) => p.id === "the_lord")).toHaveLength(1);
  });
});
