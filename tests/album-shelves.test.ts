import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { groupCardsByBook, preferCollectionBook, visibleCardsForBook, scenesForBook, type CollectionCard } from "@/lib/cards";
import {
  ALBUM_TYPE_CHIPS,
  INITIAL_SHELF_STATE,
  collapseAllShelves,
  defaultOpenShelfSlug,
  expandAllShelves,
  filterCardsByAlbumType,
  isShelfOpen,
  shelfCountText,
  shelfCounts,
  shelfHeadingText,
  shelfStateForPickedBook,
  toggleShelf,
} from "@/lib/albumShelves";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const allCards = visibleCardsForBook("all");
const groups = groupCardsByBook(allCards);
const scenes = scenesForBook("all");

describe("album type chips", () => {
  it("offers All cards, Characters, Places, Moments, Promises and Journeys, in that order", () => {
    expect(ALBUM_TYPE_CHIPS.map((chip) => chip.label)).toEqual([
      "All cards",
      "Characters",
      "Places",
      "Moments",
      "Promises",
      "Journeys",
    ]);
    expect(ALBUM_TYPE_CHIPS.map((chip) => chip.id)).toEqual(["all", "characters", "places", "moments", "promises", "journeys"]);
  });

  it("filters to one card type and the type filters together cover every card exactly once", () => {
    expect(filterCardsByAlbumType(allCards, "all")).toHaveLength(allCards.length);
    let sum = 0;
    for (const chip of ALBUM_TYPE_CHIPS) {
      if (!chip.type) continue;
      const subset = filterCardsByAlbumType(allCards, chip.id);
      expect(subset.length, chip.id).toBeGreaterThan(0);
      expect(subset.every((card) => card.type === chip.type), chip.id).toBe(true);
      sum += subset.length;
    }
    expect(sum).toBe(allCards.length);
  });

  it("counts follow the filter, shelf by shelf", () => {
    const done = ["creation-light", "creation-sky-sea-land"];
    for (const group of groups) {
      const everyCard = shelfCounts(group.cards, done, scenes);
      expect(everyCard.total).toBe(group.cards.length);
      let earnedByType = 0;
      let totalByType = 0;
      for (const chip of ALBUM_TYPE_CHIPS) {
        if (!chip.type) continue;
        const counts = shelfCounts(filterCardsByAlbumType(group.cards, chip.id), done, scenes);
        earnedByType += counts.earned;
        totalByType += counts.total;
        expect(counts.earned).toBeLessThanOrEqual(counts.total);
      }
      expect(totalByType, group.slug).toBe(everyCard.total);
      expect(earnedByType, group.slug).toBe(everyCard.earned);
    }
    const genesis = groups.find((group) => group.slug === "genesis")!;
    expect(shelfCounts(genesis.cards, [], scenes).earned).toBe(0);
    expect(shelfCounts(genesis.cards, done, scenes).earned).toBeGreaterThan(0);
  });

  it("formats the heading count like “Genesis 1–50 · 40 of 91”", () => {
    expect(shelfCountText({ earned: 40, total: 91 })).toBe("40 of 91");
    expect(shelfHeadingText("Genesis 1–50", { earned: 40, total: 91 })).toBe("Genesis 1–50 · 40 of 91");
    const genesis = groups.find((group) => group.slug === "genesis")!;
    expect(shelfHeadingText(genesis.label, shelfCounts(genesis.cards, [], scenes))).toBe(`Genesis 1–50 · 0 of ${genesis.cards.length}`);
  });
});

describe("God card is single, the narrator has no card, and cards are never double counted", () => {
  it("has no narrator card and exactly one God card, and no card is listed twice on a shelf", () => {
    // Moses and Aaron have a card in Exodus and another in Leviticus (different scenes), so the same id can sit on two
    // different shelves. Within a book every id is unique, and every card lands on exactly one shelf.
    const perBook = allCards.map((card) => `${card.bookId}:${card.id}`);
    expect(new Set(perBook).size).toBe(perBook.length);
    for (const group of groups) {
      const ids = group.cards.map((card) => card.id);
      expect(new Set(ids).size, group.slug).toBe(ids.length);
    }
    expect(allCards.filter((card) => card.characterId === "narrator")).toHaveLength(0);
    expect(allCards.filter((card) => card.characterId === "the_lord")).toHaveLength(1);
    expect(groups.reduce((sum, group) => sum + group.cards.length, 0)).toBe(allCards.length);
    const shown = filterCardsByAlbumType(allCards, "characters").filter((card) => card.characterId === "narrator");
    expect(shown).toHaveLength(0);
  });
});

describe("shelf open and closed state", () => {
  const slugs = ["john", "genesis", "exodus"];
  const defaultSlug = defaultOpenShelfSlug(slugs);

  it("starts with only the current book open (it is first once the current book is moved to the top)", () => {
    const ordered = preferCollectionBook(groups, "john").map((group) => group.slug);
    expect(ordered[0]).toBe("john");
    expect(defaultOpenShelfSlug(ordered)).toBe("john");
    for (const slug of ordered) {
      expect(isShelfOpen(INITIAL_SHELF_STATE, slug, defaultOpenShelfSlug(ordered)), slug).toBe(false);
    }
  });

  it("opens the first shelf when there is no current book", () => {
    const ordered = groups.map((group) => group.slug);
    expect(defaultOpenShelfSlug(ordered)).toBe(ordered[0]);
    expect(ordered[0]).toBe("genesis");
    expect(defaultOpenShelfSlug([])).toBeUndefined();
    expect(isShelfOpen(INITIAL_SHELF_STATE, "genesis", undefined)).toBe(false);
  });

  it("toggles one shelf at a time", () => {
    let state = INITIAL_SHELF_STATE;
    state = toggleShelf(state, "exodus", defaultSlug);
    expect(isShelfOpen(state, "exodus", defaultSlug)).toBe(true);
    expect(isShelfOpen(state, "john", defaultSlug)).toBe(false);
    expect(isShelfOpen(state, "genesis", defaultSlug)).toBe(false);
    state = toggleShelf(state, "john", defaultSlug);
    expect(isShelfOpen(state, "john", defaultSlug)).toBe(true);
    state = toggleShelf(state, "john", defaultSlug);
    expect(isShelfOpen(state, "john", defaultSlug)).toBe(false);
  });

  it("Expand all opens every shelf and Collapse all closes every shelf, including the current book", () => {
    let state = toggleShelf(INITIAL_SHELF_STATE, "exodus", defaultSlug);
    state = collapseAllShelves();
    for (const slug of slugs) expect(isShelfOpen(state, slug, defaultSlug), slug).toBe(false);
    state = toggleShelf(state, "genesis", defaultSlug);
    expect(isShelfOpen(state, "genesis", defaultSlug)).toBe(true);
    expect(isShelfOpen(state, "john", defaultSlug)).toBe(false);
    state = expandAllShelves();
    for (const slug of slugs) expect(isShelfOpen(state, slug, defaultSlug), slug).toBe(true);
    state = toggleShelf(state, "john", defaultSlug);
    expect(isShelfOpen(state, "john", defaultSlug)).toBe(false);
    expect(isShelfOpen(state, "genesis", defaultSlug)).toBe(true);
  });

  it("picking a book in the dropdown opens that book, even right after Collapse all", () => {
    const picked = shelfStateForPickedBook("exodus");
    expect(isShelfOpen(picked, "exodus", "exodus")).toBe(true);
    expect(shelfStateForPickedBook("")).toEqual(INITIAL_SHELF_STATE);
  });
});

describe("My Album wiring", () => {
  const client = read("src/components/collection/CollectionClient.tsx");
  const css = read("src/app/friday-fixes.css");

  it("makes each shelf heading a button with aria-expanded and aria-controls", () => {
    expect(client).toMatch(/<h2 id=\{headingId\}>\s*<button/);
    expect(client).toContain("aria-expanded={open}");
    expect(client).toContain("aria-controls={panelId}");
    expect(client).toContain("shelfCountText(counts)");
    expect(client).toContain("hidden={!open}");
  });

  it("renders the type chips, Expand all, Collapse all and keeps the Book picker", () => {
    expect(client).toContain("ALBUM_TYPE_CHIPS.map");
    expect(client).toContain('data-testid="collection-expand-all"');
    expect(client).toContain('data-testid="collection-collapse-all"');
    expect(client).toContain("Expand all");
    expect(client).toContain("Collapse all");
    expect(client).toContain('data-testid="collection-book-picker"');
    expect(client).toContain('<option value="">All books</option>');
    expect(client).toContain("collapseAllShelves()");
    expect(client).toContain("expandAllShelves()");
    expect(client).toContain("filterCardsByAlbumType(group.cards, typeFilter)");
  });

  it("keeps the earned counter and every card render path", () => {
    expect(client).toContain("albumCardCounts(completedSceneIds)");
    expect(client).toContain("<TradingCard");
    expect(client).toContain("visibleBookGroups.map");
  });

  it("styles the heading toggle with a 44px+ target, theme colours and no overlay on the art", () => {
    const toggle = css.match(/\.collection-shelf-toggle \{[^}]*\}/)?.[0] ?? "";
    expect(toggle).toMatch(/min-height:\s*(4[4-9]|[5-9]\d)px/);
    expect(toggle).toContain("var(--card)");
    expect(toggle).toContain("var(--ink)");
    expect(toggle).not.toMatch(/position:\s*(absolute|fixed|sticky)/);
    const bar = css.match(/\.collection-filters \{[^}]*\}/)?.[0] ?? "";
    expect(bar).toMatch(/position:\s*static/);
    expect(css).toMatch(/\.collection-shelf-panel\[hidden\] \{ display: none; \}/);
    expect(read("src/components/collection/CollectionClient.tsx")).toContain("ExpandMark");
  });

  it("does not hard-code card art, locked hints or coordinates into the shelf styles", () => {
    const block = css.slice(css.indexOf("collapsible book shelves"), css.indexOf("Whole-Bible timeline"));
    expect(block).not.toMatch(/z-index|position:\s*absolute|position:\s*fixed/);
  });
});
