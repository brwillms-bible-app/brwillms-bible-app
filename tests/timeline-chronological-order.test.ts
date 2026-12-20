import { describe, expect, it } from "vitest";
import { bibleTimeline, chronologyRankForSlug, compareBooksChronologically } from "@/lib/bibleTimeline";
import { bookNumberForSlug } from "@/lib/bookSections";
import { BOOKS } from "@/lib/bible/books";

const slugify = (name: string) => name.toLowerCase().replace(/\s+/g, "-");
const allSlugs = BOOKS.map((b) => slugify(b.name));

describe("whole-Bible timeline orders books inside each era chronologically", () => {
  it("has a chronological rank for all 66 books", () => {
    expect(allSlugs).toHaveLength(66);
    for (const slug of allSlugs) {
      expect(chronologyRankForSlug(slug), slug).toBeLessThan(100000);
    }
    expect(chronologyRankForSlug("psalms")).toBe(chronologyRankForSlug("psalm"));
    expect(chronologyRankForSlug("song-of-songs")).toBe(chronologyRankForSlug("song-of-solomon"));
  });

  it("uses sensible traditional placements", () => {
    const before = (a: string, b: string) => expect(compareBooksChronologically(a, b), `${a} before ${b}`).toBeLessThan(0);
    before("genesis", "job");
    before("job", "exodus");
    before("joshua", "judges");
    before("judges", "ruth");
    before("ruth", "1-samuel");
    before("esther", "ezra");
    before("esther", "nehemiah");
    before("ezra", "nehemiah");
    before("amos", "isaiah");
    before("isaiah", "jeremiah");
    before("jeremiah", "ezekiel");
    before("haggai", "esther");
    before("malachi", "mark");
    expect(["mark", "matthew", "luke", "john"].sort(compareBooksChronologically)).toEqual(["mark", "matthew", "luke", "john"]);
    before("john", "acts");
    before("acts", "james");
    before("james", "romans");
    before("romans", "revelation");
    before("3-john", "revelation");
    const ranks = allSlugs.map(chronologyRankForSlug);
    expect(Math.max(...ranks)).toBe(chronologyRankForSlug("revelation"));
  });

  it("falls back to canonical order for ties and unknown slugs", () => {
    expect(chronologyRankForSlug("not-a-book")).toBeGreaterThan(chronologyRankForSlug("revelation"));
    // Same rank (alternate slugs): the tie is broken by canonical number.
    expect(compareBooksChronologically("psalm", "psalms")).toBe((bookNumberForSlug("psalm") ?? 999) - (bookNumberForSlug("psalms") ?? 999));
    expect(compareBooksChronologically("revelation", "unknown-book")).toBeLessThan(0);
  });

  it("lists each era's books in chronological order, with eras still in story order", () => {
    const eras = bibleTimeline();
    const orders = eras.map((e) => e.period.order ?? 0);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    for (const era of eras) {
      const slugs = era.books.map((b) => b.slug);
      expect(slugs, era.period.label).toEqual([...slugs].sort(compareBooksChronologically));
    }
    const conquest = eras.find((e) => e.period.label === "Conquest and judges");
    expect(conquest!.books.map((b) => b.slug)).toEqual(["joshua", "judges", "ruth"]);
  });
});
