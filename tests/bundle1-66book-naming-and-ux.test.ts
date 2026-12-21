import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { OT_BOOKS } from "@/lib/otBooks";
import { NT_BOOKS } from "@/lib/ntBooks";
import { TIMELINE_BOOKS, resolveTimelineBook } from "@/lib/bookTimeline";
import { jumpBooks, parseJump, suggestBooks } from "@/lib/verseJump";
import { walkingThroughTitle } from "@/lib/walkingThrough";
import { navSectionForPath } from "@/lib/navSections";
import { INITIAL_SHELF_STATE, isShelfOpen } from "@/lib/albumShelves";

const root = path.resolve(__dirname, "..");

describe("All-66-book naming & header consistency (Bundle 1)", () => {
  const allBooks = [...OT_BOOKS, ...NT_BOOKS];

  it("uses identical display names across otBooks/ntBooks, bookTimeline, books/*.json, trivia/*.json, and verseJump", () => {
    expect(allBooks).toHaveLength(66);
    expect(TIMELINE_BOOKS).toHaveLength(66);
    const jBooks = jumpBooks(allBooks.map((b) => b.slug));
    expect(jBooks).toHaveLength(66);

    const tlBySlug = new Map(TIMELINE_BOOKS.map((b) => [b.slug, b.name]));
    const jumpBySlug = new Map(jBooks.map((b) => [b.slug, b.name]));

    for (const book of allBooks) {
      expect(tlBySlug.get(book.slug), `timeline name for ${book.slug}`).toBe(book.name);
      expect(jumpBySlug.get(book.slug), `verseJump name for ${book.slug}`).toBe(book.name);

      const bookJsonPath = path.join(root, "src/data/books", `${book.slug}.json`);
      if (fs.existsSync(bookJsonPath)) {
        const data = JSON.parse(fs.readFileSync(bookJsonPath, "utf8")) as { name?: string };
        expect(data.name, `books/${book.slug}.json name`).toBe(book.name);
      }

      const triviaJsonPath = path.join(root, "src/data/trivia", `${book.slug}.json`);
      if (fs.existsSync(triviaJsonPath)) {
        const data = JSON.parse(fs.readFileSync(triviaJsonPath, "utf8")) as { book?: string };
        expect(data.book, `trivia/${book.slug}.json book`).toBe(book.name);
      }
    }
  });

  it("standardizes song-of-solomon to Song of Solomon while keeping Song of Songs and Canticles searchable", () => {
    const sos = OT_BOOKS.find((b) => b.slug === "song-of-solomon");
    expect(sos?.name).toBe("Song of Solomon");
    expect(resolveTimelineBook("Song of Songs")?.name).toBe("Song of Solomon");
    expect(resolveTimelineBook("Canticles")?.name).toBe("Song of Solomon");

    const jBooks = jumpBooks(allBooks.map((b) => b.slug));
    const parsedAlias = parseJump("Song of Songs 2:1", jBooks);
    expect(parsedAlias.kind).toBe("reference");
    if (parsedAlias.kind === "reference") {
      expect(parsedAlias.target.label).toBe("Song of Solomon 2:1");
      expect(parsedAlias.target.href).toBe("/book/song-of-solomon/2#v1");
    }
    const suggested = suggestBooks("Song of Songs", jBooks);
    expect(suggested.some((b) => b.slug === "song-of-solomon" && b.name === "Song of Solomon")).toBe(true);
    const suggestedCant = suggestBooks("Canticles", jBooks);
    expect(suggestedCant.some((b) => b.slug === "song-of-solomon")).toBe(true);
  });

  it("produces natural Walking through... headers for all 66 books", () => {
    expect(walkingThroughTitle("Psalms")).toBe("Walking through Psalms");
    expect(walkingThroughTitle("Song of Solomon")).toBe("Walking through the Song of Solomon");
    expect(walkingThroughTitle("Genesis")).toBe("Walking through the book of Genesis");
    for (const book of allBooks) {
      const title = walkingThroughTitle(book.name);
      expect(title).not.toContain("book of Psalms");
      expect(title).not.toContain("book of Song of Solomon");
      expect(title).not.toContain("Song of Songs");
      expect(title.startsWith("Walking through ")).toBe(true);
    }
  });
});

describe("Bundle 1 navigation & My Album rules", () => {
  it("A7: highlights Home only on / and My Album only on /collection", () => {
    expect(navSectionForPath("/")).toBe("scenes");
    expect(navSectionForPath("/collection")).toBe("collection");
    for (const route of ["/book/genesis", "/book/genesis/1", "/plans", "/quizzes", "/timeline", "/progress", "/maps", "/meet-jesus"]) {
      expect(navSectionForPath(route), route).toBeNull();
    }
  });

  it("A18: My Album shelves start collapsed by default", () => {
    expect(INITIAL_SHELF_STATE.mode).toBe("none");
    expect(isShelfOpen(INITIAL_SHELF_STATE, "genesis", "genesis")).toBe(false);
    expect(isShelfOpen(INITIAL_SHELF_STATE, "john", "john")).toBe(false);
  });
});
