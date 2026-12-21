import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { OT_BOOKS, OT_SECTIONS, otBookAudioPath, otBooksBySection } from "@/lib/otBooks";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Old Testament book synopses", () => {
  it("covers all 39 books in canonical order, grouped by section, with 150-250 character synopses", () => {
    expect(OT_BOOKS).toHaveLength(39);
    expect(OT_BOOKS.map((book) => book.name)).toEqual([
      "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy",
      "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings",
      "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther",
      "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon",
      "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel",
      "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum",
      "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi",
    ]);
    expect(OT_SECTIONS).toEqual(["Law", "History", "Poetry", "Major Prophets", "Minor Prophets"]);
    expect(otBooksBySection().map((group) => [group.section, group.books.length])).toEqual([
      ["Law", 5], ["History", 12], ["Poetry", 5], ["Major Prophets", 5], ["Minor Prophets", 12],
    ]);
    for (const book of OT_BOOKS) {
      expect(book.synopsis.length, book.name).toBeGreaterThanOrEqual(150);
      expect(book.synopsis.length, book.name).toBeLessThanOrEqual(250);
      expect(book.synopsis).not.toMatch(/for kids/i);
    }
  });

  it("places the synopsis on the home page after the story focus, with Listen controls", () => {
    const home = fs.readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
    const homeOrder = home.indexOf("<OtBookSynopses");
    const focusOrder = home.indexOf("<HomeStoryFocus");
    expect(homeOrder).toBeGreaterThan(-1);
    expect(focusOrder).toBeGreaterThan(-1);
    expect(homeOrder).toBeGreaterThan(focusOrder);
    const ui = fs.readFileSync(path.join(root, "src/components/OtBookSynopses.tsx"), "utf8");
    expect(ui).toContain('testId="ot-listen-all"');
    expect(ui).toContain("data-testid={testId}");
    expect(ui).toContain("ot-book-listen-");
    expect(otBookAudioPath("genesis")).toBe("/audio/ot-books/genesis.m4a");
    expect(fs.readFileSync(path.join(root, "src/lib/speech/audioMap.ts"), "utf8")).toContain("ot-books");
  });

  it("is a compact, collapsed-by-default disclosure with all 39 clips available when opened", () => {
    const home = src("src/app/page.tsx");
    const component = src("src/components/OtBookSynopses.tsx");
    const css = src("src/app/globals.css");
    expect(home.indexOf("<OtBookSynopses")).toBeGreaterThan(home.indexOf("<HomeStoryFocus"));
    expect(component).toContain("useState(false)");
    expect(component).toContain("aria-expanded={open}");
    expect(component).toContain('data-testid="ot-books-toggle"');
    expect(component).toContain("Old Testament at a glance:");
    expect(component).toContain("OT_BOOK_COUNT");
    expect(component).toContain("otBooksBySection()");
    expect(component).toContain("ot-book-listen-");
    expect(component).not.toContain("Start the story");
    expect(css).toContain(".ot-books-toggle");
    expect(css).toMatch(/\.ot-books-toggle \{[\s\S]*?min-height: 44px/);
  });
});
