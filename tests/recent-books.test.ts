import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { resolveActiveBook } from "@/lib/activeBook";
import { OT_REGISTRY, OT_REGISTRY_ALL } from "@/lib/otRegistry";
// Branch-agnostic: each book branch enables its own OT book, so the "no scenes yet" example is the first disabled one.
// Once every registered OT book is enabled there is no "no scenes yet" example left; those cases are skipped.
const EMPTY_OT = OT_REGISTRY_ALL.find((b) => !OT_REGISTRY.some((e) => e.slug === b.slug))!;
const EMPTY_OT_NAME = EMPTY_OT ? (EMPTY_OT.index as { name: string }).name : "";

import { formalBookTitle, parseCarouselLabelStyle } from "@/lib/carouselLabel";
import {
  FOCUS_BOOK_EVENT,
  RECENT_BOOKS_EVENT,
  RECENT_BOOKS_STORAGE_KEY,
  clearRecentBooks,
  parseRecentBooks,
  previousRecentBooks,
  readRecentBooks,
  recordRecentBook,
} from "@/lib/recentBooks";
import { SOFT_RESET_CLEARS_EXAMPLES, hardResetAll, softResetProgress } from "@/lib/resetProgress";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    get length() { return store.size; },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(key: string) { return store.has(key) ? store.get(key)! : null; },
    setItem(key: string, value: string) { store.set(key, String(value)); },
    removeItem(key: string) { store.delete(key); },
    clear() { store.clear(); },
  };
}

function install() {
  const localStorage = memoryStorage();
  (globalThis as unknown as { window: unknown; localStorage: unknown }).window = {
    localStorage,
    dispatchEvent() { return true; },
  };
  (globalThis as unknown as { localStorage: unknown }).localStorage = localStorage;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { documentElement: { removeAttribute() { /* no-op */ }, setAttribute() { /* no-op */ } } },
  });
  return localStorage;
}

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe("recent books storage (pba.recentBooks.v1)", () => {
  it("stores book ids and timestamps only, most recent first, without verse text", () => {
    expect(RECENT_BOOKS_STORAGE_KEY).toBe("pba.recentBooks.v1");
    const parsed = parseRecentBooks([
      { id: "exodus", at: 10 },
      { id: "genesis", at: 30 },
      { id: "exodus", at: 20 },
      { id: "", at: 40 },
      { title: "Genesis 1:1", at: 50 },
      { id: "leviticus", at: 5 },
    ]);
    expect(parsed).toEqual([
      { id: "genesis", at: 30 },
      { id: "exodus", at: 10 },
      { id: "leviticus", at: 5 },
    ]);
    expect(JSON.stringify(parsed)).not.toMatch(/Genesis 1:1|In the beginning/);
    expect(previousRecentBooks(parsed, "genesis")).toEqual([
      { id: "exodus", at: 10 },
      { id: "leviticus", at: 5 },
    ]);
    expect(previousRecentBooks(parsed, "genesis").map((item) => item.id)).toHaveLength(2);
  });

  it("records views in localStorage and can be erased with the other pba keys", () => {
    const store = install();
    recordRecentBook("exodus", 100);
    recordRecentBook("genesis", 200);
    recordRecentBook("exodus", 300);
    expect(readRecentBooks().map((item) => item.id)).toEqual(["exodus", "genesis"]);
    expect(store.getItem(RECENT_BOOKS_STORAGE_KEY)).toContain('"id":"exodus"');
    expect(store.getItem(RECENT_BOOKS_STORAGE_KEY)).not.toMatch(/verse|scripture/i);

    expect(SOFT_RESET_CLEARS_EXAMPLES).toContain("pba.recentBooks.v1");
    const soft = softResetProgress();
    expect(soft.cleared).toContain(RECENT_BOOKS_STORAGE_KEY);
    expect(store.getItem(RECENT_BOOKS_STORAGE_KEY)).toBeNull();

    recordRecentBook("genesis", 1);
    const hard = hardResetAll();
    expect(hard.cleared).toContain(RECENT_BOOKS_STORAGE_KEY);
    expect(store.getItem(RECENT_BOOKS_STORAGE_KEY)).toBeNull();
    clearRecentBooks();
  });
});

describe("carousel book label options", () => {
  it("parses ?label=a|b|c and defaults to A", () => {
    expect(parseCarouselLabelStyle(undefined)).toBe("a");
    expect(parseCarouselLabelStyle("")).toBe("a");
    expect(parseCarouselLabelStyle("A")).toBe("a");
    expect(parseCarouselLabelStyle("b")).toBe("b");
    expect(parseCarouselLabelStyle("C")).toBe("c");
    expect(parseCarouselLabelStyle("nope")).toBe("a");
    expect(formalBookTitle("Genesis")).toBe("The Book of Genesis");
  });

  it("wires three preview label styles and recent-book controls, with no dev tip in the UI", () => {
    const home = src("src/app/page.tsx");
    const focus = src("src/components/HomeStoryFocus.tsx");
    const ot = src("src/components/OtBookSynopses.tsx");
    const css = src("src/app/globals.css");
    expect(home).toContain("parseCarouselLabelStyle");
    expect(home).toContain("labelStyle={labelStyle}");
    expect(focus).toContain('data-testid="carousel-book-label"');
    expect(focus).toContain("carousel-book-label-a");
    expect(focus).toContain("carousel-book-label-b");
    expect(focus).toContain("carousel-book-label-c");
    expect(focus).toContain("Now reading ·");
    expect(focus).toContain("formalBookTitle");
    expect(focus).toContain('data-testid="recent-books"');
    expect(focus).toContain("← {name}");
    expect(focus).not.toContain("Back to {name}");
    expect(focus).toContain("focusBook");
    expect(ot).toContain("focusBook(book.slug)");
    expect(ot).toContain("ot-book-focus");
    expect(css).toContain(".carousel-book-label-a");
    expect(css).toContain(".carousel-book-label-b");
    expect(css).toContain(".carousel-book-label-c");
    expect(css).toContain("html[data-theme=\"night\"] .carousel-book-label-a");
    expect(css).toContain("html[data-theme=\"night\"] .recent-books-chip");
    expect(focus).not.toMatch(/preview only|dev tip|\?label=/i);
    expect(ot).not.toMatch(/preview only|dev tip/i);
  });
});

describe("focused book from recent or OT overview", () => {
  it.skipIf(!EMPTY_OT)("can make an OT book without scenes the active home book", () => {
    const book = resolveActiveBook({
      lastSceneId: "creation-light",
      focusedBookId: EMPTY_OT.slug,
    });
    expect(book.slug).toBe(EMPTY_OT.slug);
    expect(book.name).toBe(EMPTY_OT_NAME);
    expect(book.hasScenes).toBe(false);
    expect(book.slides).toEqual([]);
    expect(book.firstScene).toBeNull();
  });

  it("records the book when a scene is opened", () => {
    const recorder = src("src/components/RecordLastScene.tsx");
    expect(recorder).toContain("recordRecentBook");
    expect(recorder).toContain("bookSlugForSceneId");
    expect(FOCUS_BOOK_EVENT).toBe("pba:focus-book");
    expect(RECENT_BOOKS_EVENT).toBe("pba:recent-books");
  });
});
