import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  TOTAL_BOOKS,
  TOTAL_CHAPTERS,
  bookStatus,
  chapterKey,
  chaptersFullyCovered,
  chaptersLabel,
  computeBibleProgress,
  percentLabel,
  percentOf,
  type ProgressStructure,
} from "@/lib/bibleProgress";
import { buildProgressStructure, sceneRangesForReference } from "@/lib/bibleProgressStructure";

const src = (file: string) => readFileSync(path.resolve(__dirname, "..", file), "utf8");
const real = buildProgressStructure();
const none = { completedChapterKeys: [], completedSceneIds: [] };
const bySlug = (p: ReturnType<typeof computeBibleProgress>, slug: string) => p.books.find((b) => b.book.slug === slug)!;

describe("whole-Bible progress: the 66 books", () => {
  it("lists all 66 books and 1,189 chapters in canonical order", () => {
    expect(TOTAL_BOOKS).toBe(66);
    expect(TOTAL_CHAPTERS).toBe(1189);
    expect(real.books).toHaveLength(66);
    expect(real.books.map((b) => b.number)).toEqual(Array.from({ length: 66 }, (_, i) => i + 1));
    expect(new Set(real.books.map((b) => b.slug)).size).toBe(66);
    expect(real.books[0]).toMatchObject({ name: "Genesis", slug: "genesis", chapters: 50, section: "Law", testament: "Old Testament" });
    expect(real.books[65]).toMatchObject({ name: "Revelation", chapters: 22, section: "Prophecy", testament: "New Testament" });
  });

  it("marks all 66 books as available now that the whole Bible is live (since Dec 20, 2026)", () => {
    const open = real.books.filter((b) => b.available).map((b) => b.slug);
    expect(open).toEqual(expect.arrayContaining(["genesis", "john", "luke", "numbers", "revelation"]));
    expect(open.length).toBe(66);
    expect(open).toEqual(real.books.map((b) => b.slug));
  });

  it("groups into Law, History, Poetry and Wisdom, the prophets, Gospels, Acts, letters and Revelation", () => {
    const p = computeBibleProgress(real, none);
    expect(p.testaments.map((t) => t.testament)).toEqual(["Old Testament", "New Testament"]);
    const keys = p.testaments.flatMap((t) => t.sections.map((s) => s.key));
    expect(keys).toEqual([
      "ot-law",
      "ot-history",
      "ot-poetry-and-wisdom",
      "ot-major-prophets",
      "ot-minor-prophets",
      "nt-gospels",
      "nt-history",
      "nt-paul-s-letters",
      "nt-general-letters",
      "nt-prophecy",
    ]);
    expect(new Set(keys).size).toBe(keys.length);
    const law = p.testaments[0].sections[0];
    expect(law).toMatchObject({ books: 5, total: 187 });
    expect(p.testaments[0]).toMatchObject({ books: 39, total: 929 });
    expect(p.testaments[1]).toMatchObject({ books: 27, total: 260 });
  });

  it("sections add up to testaments and testaments add up to the whole Bible", () => {
    const p = computeBibleProgress(real, { completedChapterKeys: ["genesis:1", "genesis:2", "john:3"], completedSceneIds: [] });
    for (const t of p.testaments) {
      expect(t.sections.reduce((n, s) => n + s.read, 0)).toBe(t.read);
      expect(t.sections.reduce((n, s) => n + s.total, 0)).toBe(t.total);
      expect(t.sections.reduce((n, s) => n + s.open, 0)).toBe(t.open);
    }
    expect(p.testaments.reduce((n, t) => n + t.read, 0)).toBe(p.overall.read);
    expect(p.overall).toMatchObject({ read: 3, total: 1189, books: 66 });
    expect(p.overall.open).toBe(real.books.filter((b) => b.available).reduce((n, b) => n + b.chapters, 0));
  });
});

describe("whole-Bible progress: the counting rule", () => {
  it("counts a chapter once the reader has finished it", () => {
    const p = computeBibleProgress(real, { completedChapterKeys: [chapterKey("genesis", 1), chapterKey("genesis", 2), chapterKey("john", 1)], completedSceneIds: [] });
    expect(bySlug(p, "genesis").read).toBe(2);
    expect(bySlug(p, "john").read).toBe(1);
    expect(p.overall.read).toBe(3);
  });

  it("ignores duplicates, unknown books, chapters past the end, and chapter 0", () => {
    const p = computeBibleProgress(real, {
      completedChapterKeys: ["ruth:1", "ruth:1", "ruth:5", "ruth:0", "nonsense:1", "genesis:51", "john:abc"],
      completedSceneIds: ["no-such-scene"],
    });
    expect(bySlug(p, "ruth").read).toBe(1);
    expect(p.overall.read).toBe(1);
  });

  it("never exceeds a book's chapter count even if everything is recorded", () => {
    const keys = real.books.flatMap((b) => Array.from({ length: b.chapters }, (_, i) => chapterKey(b.slug, i + 1)));
    const p = computeBibleProgress(real, { completedChapterKeys: keys, completedSceneIds: [] });
    expect(p.overall.read).toBe(1189);
    expect(percentLabel(p.overall.read, p.overall.total)).toBe("100%");
    expect(p.books.every((b) => bookStatus(b) === "finished")).toBe(true);
  });

  it("counts chapters that finished scenes cover verse for verse, and only those", () => {
    const covered = chaptersFullyCovered([
      { book: 1, sc: 1, sv: 1, ec: 2, ev: 3 }, // Genesis 1:1-2:3: chapter 1 whole, chapter 2 only partly
      { book: 1, sc: 2, sv: 4, ec: 2, ev: 25 },
    ]);
    expect([...covered.get(1)!].sort((a, b) => a - b)).toEqual([1, 2]);
    const partial = chaptersFullyCovered([{ book: 1, sc: 1, sv: 1, ec: 2, ev: 3 }]);
    expect([...partial.get(1)!]).toEqual([1]);
    const gap = chaptersFullyCovered([{ book: 8, sc: 1, sv: 1, ec: 1, ev: 10 }, { book: 8, sc: 1, sv: 12, ec: 1, ev: 22 }]);
    expect(gap.get(8)).toBeUndefined();
    expect(chaptersFullyCovered([{ book: 8, sc: 1, sv: 1, ec: 99, ev: 1 }]).size).toBe(0);
  });

  it("merges scene coverage with finished chapters without counting a chapter twice", () => {
    const structure: ProgressStructure = {
      books: real.books.filter((b) => b.slug === "ruth"),
      sceneRanges: { a: [{ book: 8, sc: 1, sv: 1, ec: 1, ev: 22 }], b: [{ book: 8, sc: 2, sv: 1, ec: 3, ev: 18 }] },
    };
    const p = computeBibleProgress(structure, { completedChapterKeys: ["ruth:1", "ruth:4"], completedSceneIds: ["a", "b", "a"] });
    expect(bySlug(p, "ruth").read).toBe(4);
  });

  it("parses scene references, including ranges across chapters and several passages", () => {
    expect(sceneRangesForReference("Joshua 18:11-19:51")).toEqual([{ book: 6, sc: 18, sv: 11, ec: 19, ev: 51 }]);
    expect(sceneRangesForReference("Genesis 12:3")).toEqual([{ book: 1, sc: 12, sv: 3, ec: 12, ev: 3 }]);
    expect(sceneRangesForReference("Ruth 1:1-5; Ruth 1:6-22")).toHaveLength(2);
    expect(sceneRangesForReference("not a reference")).toEqual([]);
  });

  it("builds scene ranges only for books that are open", () => {
    const openNumbers = new Set(real.books.filter((b) => b.available).map((b) => b.number));
    const ids = Object.keys(real.sceneRanges);
    expect(ids.length).toBeGreaterThan(50);
    for (const id of ids) for (const r of real.sceneRanges[id]) expect(openNumbers.has(r.book)).toBe(true);
  });

  it("finishing every built scene of Genesis reads most of Genesis, none of the closed books", () => {
    const genesisIds = Object.entries(real.sceneRanges).filter(([, r]) => r.some((x) => x.book === 1)).map(([id]) => id);
    const p = computeBibleProgress(real, { completedChapterKeys: [], completedSceneIds: genesisIds });
    expect(bySlug(p, "genesis").read).toBeGreaterThan(20);
    expect(bySlug(p, "genesis").read).toBeLessThanOrEqual(50);
    expect(p.books.filter((b) => !b.book.available).every((b) => b.read === 0)).toBe(true);
  });
});

describe("whole-Bible progress: labels", () => {
  it("never says 0% once something is read or 100% before it is done", () => {
    expect(percentOf(0, 1189)).toBe(0);
    expect(percentOf(1, 1189)).toBe(1);
    expect(percentOf(12, 1189)).toBe(1);
    expect(percentOf(595, 1189)).toBe(50);
    expect(percentOf(1188, 1189)).toBe(99);
    expect(percentOf(1189, 1189)).toBe(100);
    expect(percentOf(5, 0)).toBe(0);
    expect(percentLabel(30, 187)).toBe("16%");
  });

  it("formats counts with thousands separators", () => {
    expect(chaptersLabel(3, 1189)).toBe("3 of 1,189");
  });

  it("names each book's state: coming soon, not started, reading, finished", () => {
    const p = computeBibleProgress(real, { completedChapterKeys: ["john:1"], completedSceneIds: [] });
    // Every book is live now, so an unopened book is "not-started"; "coming-soon" only applies to a book that is not available.
    expect(bookStatus(bySlug(p, "revelation"))).toBe("not-started");
    const revelation = bySlug(p, "revelation");
    expect(bookStatus({ ...revelation, book: { ...revelation.book, available: false } })).toBe("coming-soon");
    expect(bookStatus(bySlug(p, "genesis"))).toBe("not-started");
    expect(bookStatus(bySlug(p, "john"))).toBe("reading");
  });
});

describe("whole-Bible progress: where it appears", () => {
  it("has a /progress page, a Home card, and a link from the whole-Bible timeline", () => {
    expect(src("src/app/progress/page.tsx")).toContain("BibleProgressView");
    expect(src("src/components/dashboard/HomeDashboard.tsx")).toContain("<BibleProgressCard />");
    expect(src("src/components/timeline/BibleTimelineView.tsx")).toContain('href="/progress"');
  });

  it("reads this device's storage only: no accounts, no network call for reader data", () => {
    const hook = src("src/components/progress/useBibleProgress.ts");
    expect(hook).toContain("readCollectionProgress");
    expect(hook).not.toMatch(/localStorage|document\.cookie/);
    expect(hook.match(/fetch\(/g)).toHaveLength(1);
    expect(hook).toContain('"/api/bible-progress"');
  });

  it("keeps tap targets at 44px or more and marks coming-soon books in words", () => {
    const css = src("src/app/bible-progress.css");
    const block = (sel: string) => css.slice(css.indexOf(sel + " {"), css.indexOf("}", css.indexOf(sel + " {")));
    for (const sel of [".bp-section-head", ".bp-book-row", ".bp-expand", ".bp-link"]) expect(block(sel)).toMatch(/min-height:\s*(4[4-9]|[5-9]\d)px/);
    expect(css).toContain('html[data-theme="night"]');
    expect(src("src/components/progress/BibleProgressView.tsx")).toContain("Coming soon");
  });
});
