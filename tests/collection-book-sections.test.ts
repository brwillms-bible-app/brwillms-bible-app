import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  allCollectionCards,
  bookSlugForCard,
  cardsForCollectionFilter,
  collectionSectionForCard,
  groupCardsByBook,
  visibleCardsForBook,
} from "@/lib/cards";
import { COLLECTION_BOOK_ORDER, scopeLabelForBook } from "@/lib/v1Scope";
import { OT_REGISTRY } from "@/lib/otRegistry";

const root = path.resolve(__dirname, "..");
// Branch-agnostic: each book branch enables its own OT book, so check whichever are enabled here.
// Text-only scaffolds have no cards until their art pass.
const ENABLED_OT = OT_REGISTRY.filter((b) => !(b.index as { textOnly?: boolean }).textOnly).map((b) => b.slug);
const ruthOn = ENABLED_OT.includes("ruth");
const exodusOn = ENABLED_OT.includes("exodus");
// The registry also holds New Testament books; only books shelved before John must sit ahead of John.
const johnAt = COLLECTION_BOOK_ORDER.indexOf("john");
const enabledOt = ENABLED_OT.filter((slug) => COLLECTION_BOOK_ORDER.indexOf(slug) < johnAt);

describe("collection book sections", () => {
  it("gives every visible card a section that matches its book, and keeps OT books out of Genesis", () => {
    const visible = visibleCardsForBook("all");
    for (const slug of ENABLED_OT) expect(visible.some((card) => bookSlugForCard(card) === slug), slug).toBe(true);

    for (const card of visible) {
      const section = collectionSectionForCard(card);
      const book = bookSlugForCard(card);
      expect(section, card.id).toBe(book);
    }

    const groups = groupCardsByBook(visible);
    const slugs = groups.map((group) => group.slug);
    expect(slugs).toContain("genesis");
    expect(slugs).toContain("john");
    for (const slug of enabledOt) expect(slugs).toContain(slug);
    expect(slugs.indexOf("genesis")).toBeLessThan(slugs.indexOf("john"));
    for (const slug of enabledOt) {
      expect(slugs.indexOf("genesis")).toBeLessThan(slugs.indexOf(slug));
      expect(slugs.indexOf(slug)).toBeLessThan(slugs.indexOf("john"));
    }
    expect(slugs).toEqual(COLLECTION_BOOK_ORDER.filter((slug) => slugs.includes(slug)));
    const genesis = groups.find((group) => group.slug === "genesis")!;
    expect(genesis.label).toBe("Genesis 1–50");
    expect(genesis.cards.every((card) => bookSlugForCard(card) === "genesis")).toBe(true);

    for (const slug of enabledOt) {
      const group = groups.find((entry) => entry.slug === slug)!;
      expect(group.label).not.toMatch(/Genesis/);
      expect(group.cards.every((card) => bookSlugForCard(card) === slug)).toBe(true);
      expect(genesis.cards.some((card) => bookSlugForCard(card) === slug)).toBe(false);
      expect(cardsForCollectionFilter(visible, slug).every((card) => bookSlugForCard(card) === slug)).toBe(true);
      expect(cardsForCollectionFilter(visible, "genesis").some((card) => bookSlugForCard(card) === slug)).toBe(false);
    }
    for (const slug of ENABLED_OT) {
      expect(slugs.indexOf("genesis")).toBeLessThan(slugs.indexOf(slug));
      if (enabledOt.includes(slug)) expect(slugs.indexOf(slug)).toBeLessThan(slugs.indexOf("john"));
      const group = groups.find((g) => g.slug === slug)!;
      expect(group.label).toBe(scopeLabelForBook(slug));
      expect(group.label).not.toMatch(/Genesis/);
      expect(group.cards.every((card) => bookSlugForCard(card) === slug)).toBe(true);
      expect(cardsForCollectionFilter(visible, slug).every((card) => bookSlugForCard(card) === slug)).toBe(true);
      expect(cardsForCollectionFilter(visible, "genesis").some((card) => bookSlugForCard(card) === slug)).toBe(false);
    }
    if (ruthOn) {
      expect(groups.find((g) => g.slug === "ruth")!.label).toBe("Ruth 1–4");
      expect(groups.find((g) => g.slug === "ruth")!.cards).toHaveLength(13);
    }
    if (exodusOn) {
      expect(groups.find((g) => g.slug === "exodus")!.label).toBe("Exodus 1–40");
      expect(groups.find((g) => g.slug === "exodus")!.cards).toHaveLength(84);
    }
  });

  it("does not drop a future OT book into the Genesis section", () => {
    const visible = visibleCardsForBook("all");
    const exodusCard = {
      id: "char-moses-test",
      title: "Moses",
      type: "character" as const,
      bookId: "exodus",
      sceneId: null,
      passageRef: "Exodus 3:1",
      blurb: "A test card for section grouping.",
      era: "Egypt and the Exodus",
    };
    const groups = groupCardsByBook([...visible, exodusCard]);
    const slugs = groups.map((group) => group.slug);
    expect(slugs).toContain("exodus");
    expect(slugs.indexOf("genesis")).toBeLessThan(slugs.indexOf("exodus"));
    expect(slugs.indexOf("exodus")).toBeLessThan(slugs.indexOf("john"));
    if (slugs.includes("ruth") && slugs.indexOf("ruth") !== slugs.indexOf("exodus")) {
      expect(slugs.indexOf("exodus")).toBeLessThan(slugs.indexOf("ruth"));
    }
    expect(groups.find((group) => group.slug === "genesis")!.cards.some((card) => card.id === exodusCard.id)).toBe(
      false,
    );
    expect(groups.find((group) => group.slug === "exodus")!.cards.map((card) => card.id)).toContain(exodusCard.id);
  });

  it("labels every registered book from its own name, never a Genesis fallback", () => {
    expect(scopeLabelForBook("genesis")).toBe("Genesis 1–50");
    expect(scopeLabelForBook("john")).toBe("John 1–21");
    expect(scopeLabelForBook("ruth")).toBe(ruthOn ? "Ruth 1–4" : "Ruth");
    expect(scopeLabelForBook("exodus")).toBe(exodusOn ? "Exodus 1–40" : "Exodus");
    expect(scopeLabelForBook("exodus")).not.toMatch(/Genesis/);
    expect(scopeLabelForBook("ruth")).not.toMatch(/Genesis/);
    expect(scopeLabelForBook("leviticus")).not.toMatch(/Genesis/);
    // Stubs without bundled chapters keep the book name only; packs with chapters add the range.
    if (!OT_REGISTRY.some((book) => book.slug === "exodus")) {
      expect(scopeLabelForBook("exodus")).toBe("Exodus");
    }
    for (const entry of OT_REGISTRY) {
      const pack = entry.bsb as { book?: string; chapters?: { chapter: number }[] };
      const chapters = (pack.chapters ?? []).map((c) => c.chapter);
      const label = scopeLabelForBook(entry.slug);
      expect(label).not.toMatch(/Genesis/);
      if (chapters.length > 0) {
        const first = Math.min(...chapters);
        const last = Math.max(...chapters);
        const name = pack.book ?? entry.slug;
        expect(label).toBe(first === last ? `${name} ${first}` : `${name} ${first}–${last}`);
      }
    }
  });

  it("renders one collection shelf per book, not a mixed character bucket or a Genesis fallback", () => {
    const client = fs.readFileSync(path.join(root, "src/components/collection/CollectionClient.tsx"), "utf8");
    const hub = fs.readFileSync(path.join(root, "src/components/book/BookHubClient.tsx"), "utf8");
    expect(client).toContain("groupCardsByBook");
    expect(client).toContain('headingId={"collection-book-" + group.slug}');
    expect(client).not.toContain("groupCardsByEra");
    expect(client).not.toContain('title="Character cards"');
    expect(hub).toContain("scopeLabelForBook(book.slug)");
    expect(hub).not.toMatch(/JOHN_SCOPE_LABEL : SCOPE_LABEL/);
    // Every catalogued card, including those not yet in v1 scope, still maps to its own book.
    for (const card of allCollectionCards()) {
      const slug = bookSlugForCard(card);
      expect(slug, card.id).toBeTruthy();
      expect(collectionSectionForCard(card)).toBe(slug);
    }
  });
});
