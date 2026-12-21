import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { listBookSlugs, getRawBookIndex } from "@/lib/books";
import { BOOK_AUTHORSHIP, allAuthorshipLines, authorshipFor } from "@/lib/bookAuthorship";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Book at a Glance author credit", () => {
  it("gives every book two concise background-commentary lines", () => {
    const slugs = listBookSlugs();
    expect(slugs.length).toBeGreaterThan(0);
    const rows = allAuthorshipLines();
    expect(rows.map((row) => row.slug).sort()).toEqual([...slugs].sort());
    for (const row of rows) {
      expect(row.writtenBy.trim().length, row.slug).toBeGreaterThan(20);
      expect(row.transmitted.trim().length, row.slug).toBeGreaterThan(20);
      expect(row.writtenBy.length, `${row.slug} writtenBy too long`).toBeLessThanOrEqual(180);
      expect(row.transmitted.length, `${row.slug} transmitted too long`).toBeLessThanOrEqual(200);
      // A line may close a quotation after its final period, e.g. Hebrews: ... 'in truth God knows.'
      expect(/\.[”’"']?$/.test(row.writtenBy), `${row.slug} writtenBy should end with a period`).toBe(true);
      expect(/\.[”’"']?$/.test(row.transmitted), `${row.slug} transmitted should end with a period`).toBe(true);
    }
  });

  it("uses the review wording for Genesis and John, built from the intro fields", () => {
    expect(getRawBookIndex("genesis")?.intro.author).toMatch(/Moses/i);
    expect(getRawBookIndex("john")?.intro.author).toMatch(/John/i);
    expect(authorshipFor("genesis")?.writtenBy).toBe(
      "Traditionally Moses, writing for the people leaving Egypt.",
    );
    expect(authorshipFor("genesis")?.transmitted).toBe(
      "Likely written around 1400s BC (some scholars date it later); copied by scribes and preserved in the Hebrew Scriptures.",
    );
    expect(authorshipFor("john")?.writtenBy).toBe(
      "Traditionally John, one of Jesus’ twelve disciples, writing so that readers may believe.",
    );
    expect(authorshipFor("john")?.transmitted).toBe(
      "Likely written around AD 85–95; copied in the early churches and preserved in the New Testament.",
    );
  });

  it("hedges contested authorship and dates rather than stating them as fact", () => {
    const contested = ["genesis", "exodus", "leviticus", "numbers", "deuteronomy", "joshua", "john"];
    for (const slug of contested) {
      const line = BOOK_AUTHORSHIP[slug]!.writtenBy + " " + BOOK_AUTHORSHIP[slug]!.transmitted;
      expect(line, slug).toMatch(/traditionally|likely|uncertain|debated|unknown|not named|some scholars|some date/i);
    }
  });

  it("renders the two lines on Book at a Glance, labeled as background commentary", () => {
    const glance = src("src/components/book/BookGlance.tsx");
    const page = src("src/app/book/[slug]/page.tsx");
    expect(glance).toContain("authorshipFor");
    expect(glance).toContain('data-testid="glance-author"');
    expect(glance).toContain('data-testid="glance-author-who"');
    expect(glance).toContain('data-testid="glance-author-when"');
    expect(glance).toContain("Background commentary, not Scripture text.");
    expect(page).toContain("intro={intro}");
    expect(src("src/app/friday-fixes.css")).toContain(".book-glance .glance-author");
    expect(src("src/app/friday-fixes.css")).toMatch(/\.glance-author p\s*\{[^}]*overflow-wrap:\s*anywhere/);
  });
});
