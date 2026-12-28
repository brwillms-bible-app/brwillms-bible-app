import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OT_BOOKS } from "@/lib/otBooks";
import { NT_BOOKS, NT_SECTIONS, ntBooksBySection } from "@/lib/ntBooks";
import { homeBookLinkHref } from "@/lib/homeBookLink";
import { HomeBookNameLink } from "@/components/HomeBookNameLink";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const NT_ORDER = [
  "matthew", "mark", "luke", "john", "acts",
  "romans", "1-corinthians", "2-corinthians", "galatians", "ephesians", "philippians", "colossians",
  "1-thessalonians", "2-thessalonians", "1-timothy", "2-timothy", "titus", "philemon",
  "hebrews", "james", "1-peter", "2-peter", "1-john", "2-john", "3-john", "jude", "revelation",
];

describe("Home at-a-glance lists show all 66 books (Barry, Dec 20, 2026)", () => {
  it("lists all 27 New Testament books in canonical order and sections", () => {
    expect(NT_BOOKS.map((b) => b.slug)).toEqual(NT_ORDER);
    expect(NT_SECTIONS).toEqual(["Gospels", "The Early Church", "Paul's Letters", "General Letters", "Prophecy"]);
    expect(ntBooksBySection().map((g) => [g.section, g.books.length])).toEqual([
      ["Gospels", 4], ["The Early Church", 1], ["Paul's Letters", 13], ["General Letters", 8], ["Prophecy", 1],
    ]);
    expect(OT_BOOKS).toHaveLength(39);
    expect(OT_BOOKS.length + NT_BOOKS.length).toBe(66);
  });

  it("gives every New Testament book a warm synopsis in our own words with no coming-soon label", () => {
    for (const book of NT_BOOKS) {
      // Luke's approved synopsis (Dec 28, 2026) dropped the outdated "chapters 1-12" status sentence and is 133 characters.
      expect(book.synopsis.length, book.name).toBeGreaterThanOrEqual(book.slug === "luke" ? 130 : 150);
      expect(book.synopsis.length, book.name).toBeLessThanOrEqual(250);
      expect(book.synopsis, book.name).not.toMatch(/coming soon/i);
    }
  });

  it("opens every one of the 66 books from its Home list entry at its book hub", () => {
    for (const book of [...OT_BOOKS, ...NT_BOOKS]) {
      expect(homeBookLinkHref(book.slug), book.slug).toBe(`/book/${book.slug}`);
      const html = renderToStaticMarkup(createElement(HomeBookNameLink, { slug: book.slug, name: book.name, testId: "x" }));
      expect(html, book.slug).toContain(`href="/book/${book.slug}"`);
    }
  });

  it("renders the New Testament list in the same grouped style as the Old Testament list", () => {
    const nt = src("src/components/NtBookSynopses.tsx");
    expect(nt).toContain("New Testament at a glance: {NT_BOOK_COUNT} books");
    expect(nt).toContain("ntBooksBySection()");
    expect(nt).toContain('<details key={group.section} className="ot-books-group">');
    expect(nt).not.toContain("New Testament: the Gospels");
    expect(nt).not.toMatch(/coming soon/i);
    expect(src("src/app/page.tsx")).toContain("<NtBookSynopses");
  });
});
