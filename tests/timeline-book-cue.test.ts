import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bibleTimeline } from "@/lib/bibleTimeline";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("whole-Bible timeline book-row affordance", () => {
  it("makes the whole book row (name and scene count) one tappable summary", () => {
    const page = src("src/components/timeline/BibleTimelineView.tsx");
    expect(page).toContain("<details");
    expect(page).toContain('className="bible-era-book"');
    expect(page).toContain('className="bible-era-book-summary"');
    expect(page).toContain('className="bible-era-book-label"');
    // Name and count live together inside the same summary, which is the only control.
    const summary = page.slice(page.indexOf("<summary"), page.indexOf("</summary>") + "</summary>".length);
    expect(summary).toContain("{book.name}");
    expect(summary).toContain("book.scenes.length");
    expect(summary).toContain("scene");
    expect(summary).toContain('bible-era-book-chevron');
    expect(summary).toContain('aria-hidden="true"');
    // Finding 15: the trailing cue is an expand indicator (plus/minus), not a navigate chevron.
    expect(summary).toContain("bible-era-book-expand");
    expect(summary).toContain('>+<');
    expect(summary).not.toContain("›");
    // The indicator is not a separate button or link.
    expect(summary).not.toMatch(/<button|<Link|href=/);
    // Era headings stay headings, not the book-row control.
    expect(page).toContain("<h2>{period.label}</h2>");
    expect(page).not.toMatch(/<h2[^>]*bible-era-book-summary/);
  });

  it("keeps books collapsed and does not change scene or book-page behavior", () => {
    const page = src("src/components/timeline/BibleTimelineView.tsx");
    // Books start collapsed (Ruth fix); the row still expands natively on tap.
    expect(page).not.toContain("open={book.scenes.length");
    expect(page).toContain('href={`/scene/${s.id}`}');
    expect(page).toContain('href={`/book/${book.slug}`}');
    expect(page).toContain("Open {book.name}");
    expect(page).toContain('className="bible-era-scene"');
  });

  it("styles the whole summary as a 44px teal-bordered row with a trailing expand indicator", () => {
    const css = src("src/app/friday-fixes.css");
    expect(css).toMatch(/\.bible-era-book-summary[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.bible-era-book-summary[^}]*border:\s*2px solid var\(--accent2/);
    expect(css).toMatch(/\.bible-era-book-summary[^}]*display:\s*flex/);
    expect(css).toMatch(/\.bible-era-book-summary[^}]*cursor:\s*pointer/);
    expect(css).toMatch(/\.bible-era-book-chevron[^}]*color:\s*var\(--accent2/);
    expect(css).toMatch(/\.bible-era-book-chevron[^}]*margin-left:\s*auto/);
    expect(css).toContain(".bible-era-book-summary::-webkit-details-marker");
    expect(css).toContain(".bible-era-book-summary::marker");
    expect(css).toContain("content: none");
    // Do not style empty-era copy as an "opens scenes" row.
    const comingBlock = css.includes("Scenes for this era are coming")
      ? "in css"
      : src("src/components/timeline/BibleTimelineView.tsx");
    expect(src("src/components/timeline/BibleTimelineView.tsx")).toContain("Scenes for this era are coming.");
    expect(src("src/components/timeline/BibleTimelineView.tsx")).toMatch(
      /books\.length === 0 \? \(?\s*<p className="fineprint">Scenes for this era are coming\.<\/p>/,
    );
  });

  it("lists only books that have built scenes in an era, and leaves unbuilt eras without the row cue", () => {
    const eras = bibleTimeline();
    expect(eras.length).toBeGreaterThan(0);
    const withBooks = eras.filter((e) => e.books.length > 0);
    const empty = eras.filter((e) => e.books.length === 0);
    expect(withBooks.map((e) => e.period.label).length).toBeGreaterThanOrEqual(6);
    expect(withBooks.map((e) => e.period.label)).toContain("Primeval story");
    expect(withBooks.map((e) => e.period.label)).toContain("Life of Jesus");
    expect(withBooks.length + empty.length).toBe(eras.length);
    for (const era of withBooks) {
      for (const book of era.books) {
        expect(book.scenes.length, `${era.period.id} ${book.slug}`).toBeGreaterThan(0);
      }
    }
    // Unbuilt books never appear as a book row, so they do not get the "opens scenes" cue.
    const page = src("src/components/timeline/BibleTimelineView.tsx");
    expect(page).toContain("books.map((book)");
    expect(page).not.toMatch(/coming soon/i);
    expect(page).not.toContain("disabled");
  });
});
