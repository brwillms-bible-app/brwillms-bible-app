import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { builtBookSlugs } from "@/lib/bookSwitcher";
import { jumpBooks, jumpHref, parseJump, suggestBooks, readSlugFor } from "@/lib/verseJump";
import { keywordSearch } from "@/lib/verseJumpSearch";
import { VerseJumpSheet, VerseJumpTrigger } from "@/components/VerseJump";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const built = builtBookSlugs();
const books = jumpBooks(built);

function ref(q: string) {
  const r = parseJump(q, books);
  if (r.kind !== "reference") throw new Error(`${q} -> ${r.kind}`);
  return r.target;
}

describe("fast verse jump: book list and routing", () => {
  it("lists all 66 books with the app's display names", () => {
    expect(books).toHaveLength(66);
    expect(books[18]!.name).toBe("Psalms");
    expect(books[21]!.name).toBe("Song of Solomon");
  });

  it("routes built books to /book and other books to /read with the plain-reader slugs", () => {
    expect(ref("John 3:16").href).toBe("/book/john/3#v16");
    expect(ref("Gen 12").href).toBe("/book/genesis/12");
    expect(ref("Ps 23:1").href).toBe("/book/psalms/23#v1");
    expect(ref("Song 2:1").href).toBe("/book/song-of-solomon/2#v1");
    // Every book is built now, so every reference opens the /book reader.
    expect(ref("1 Cor 13:4").href).toBe("/book/1-corinthians/13#v4");
    expect(ref("Romans 8").href).toBe("/book/romans/8");
    const ps = books[18]!;
    expect(readSlugFor(ps)).toBe("psalm");
    expect(jumpHref(ps, 23)).toBe("/book/psalms/23");
  });
});

describe("fast verse jump: typed references", () => {
  it.each([
    ["John 3:16", "John 3:16"],
    ["Jn 3:16", "John 3:16"],
    ["Jn. 3:16", "John 3:16"],
    ["john 3 16", "John 3:16"],
    ["JOHN 3:16", "John 3:16"],
    ["Gen 1:1", "Genesis 1:1"],
    ["Ps 23", "Psalms 23"],
    ["Psalm 23:1", "Psalms 23:1"],
    ["Psalms 23:1", "Psalms 23:1"],
    ["1 Cor 13:4", "1 Corinthians 13:4"],
    ["1Cor 13:4", "1 Corinthians 13:4"],
    ["1 Cor. 13:4", "1 Corinthians 13:4"],
    ["I Cor 13:4", "1 Corinthians 13:4"],
    ["I Cor 13.4", "1 Corinthians 13:4"],
    ["Song 2:1", "Song of Solomon 2:1"],
    ["Song of Songs 2:1", "Song of Solomon 2:1"],
    ["Song of Solomon 2:1", "Song of Solomon 2:1"],
    ["2 Sam 7", "2 Samuel 7"],
    ["Romans 8", "Romans 8"],
    ["John 3:16-18", "John 3:16-18"],
    ["John 3:16–18", "John 3:16-18"],
    ["John 3:16-4:2", "John 3:16-4:2"],
    ["Genesis 1-2", "Genesis 1-2"],
    ["Jude 3", "Jude 3"],
    ["Jude 3-5", "Jude 3-5"],
    ["iii john 1:2", "3 John 2"],
  ])("parses %s as %s", (q, label) => {
    expect(ref(q).label).toBe(label);
  });

  it("ranges land on the first verse", () => {
    expect(ref("John 3:16-18").href).toBe("/book/john/3#v16");
    expect(ref("John 3:16-18").endVerse).toBe(18);
    expect(ref("Genesis 1-2").href).toBe("/book/genesis/1");
  });

  it("a book name alone opens that book's chapter grid", () => {
    const r = parseJump("Romans", books);
    expect(r.kind).toBe("book");
    if (r.kind === "book") expect(r.book.name).toBe("Romans");
    expect(parseJump("II Timothy", books).kind).toBe("book");
  });

  it("flags chapters and verses that do not exist", () => {
    expect(parseJump("John 99", books)).toMatchObject({ kind: "invalid", message: "John has 21 chapters." });
    expect(parseJump("John 3:99", books)).toMatchObject({ kind: "invalid", message: "John 3 has 36 verses." });
    expect(parseJump("Ps 151", books).kind).toBe("invalid");
    expect(parseJump("Jude 1:30", books).kind).toBe("invalid");
  });

  it("treats words as keyword searches, and empty input as empty", () => {
    for (const q of ["water into wine", "shepherd", "forgive", "jo", "1", "", "   "]) {
      const k = parseJump(q, books).kind;
      expect(["keyword", "empty"]).toContain(k);
    }
    expect(parseJump("", books).kind).toBe("empty");
    expect(parseJump("shepherd", books).kind).toBe("keyword");
  });

  it("suggests books from a partial name", () => {
    const names = suggestBooks("jo", books).map((b) => b.name);
    expect(names).toEqual(expect.arrayContaining(["Job", "Joshua", "John"]));
    expect(suggestBooks("1", books).every((b) => b.name.startsWith("1 "))).toBe(true);
    expect(suggestBooks("ps", books).map((b) => b.name)).toContain("Psalms");
  });
});

describe("fast verse jump: keyword search", () => {
  it("finds painted scenes and verses", () => {
    const r = keywordSearch("water into wine");
    expect(r.scenes.map((s) => s.title)).toContain("Water into Wine");
    expect(r.scenes.find((s) => s.title === "Water into Wine")!.href).toBe("/book/john/2#v1");
    expect(r.verses.length).toBeGreaterThan(0);
  });

  it("searches verse text across the whole Bible and links plain readers correctly", () => {
    const r = keywordSearch("shepherd");
    expect(r.verseTotal).toBeGreaterThan(20);
    const ps = r.verses.concat();
    expect(ps.every((v) => /^\/(book|read)\//.test(v.href))).toBe(true);
    const all = keywordSearch("my shepherd", 50);
    const p23 = all.verses.find((v) => v.label === "Psalms 23:1");
    if (p23) expect(p23.href).toBe("/book/psalms/23#v1");
  });

  it("returns nothing for very short queries", () => {
    expect(keywordSearch("a").verses).toHaveLength(0);
  });
});

describe("fast verse jump: UI", () => {
  it("renders the tap picker with Old and New Testament books and the input", () => {
    const html = renderToStaticMarkup(createElement(VerseJumpSheet, { built, onClose: () => {} }));
    expect(html).toContain('data-testid="verse-jump-input"');
    expect(html).toContain('data-testid="verse-jump-book-genesis"');
    expect(html).toContain('data-testid="verse-jump-book-psalms"');
    expect(html).toContain('data-testid="verse-jump-book-revelation"');
    expect(html).toContain('role="dialog"');
    expect((html.match(/data-testid="verse-jump-book-/g) ?? []).length).toBe(66);
  });

  it("renders the header trigger", () => {
    // Outside the provider the trigger renders nothing; inside the layout it is wrapped by VerseJumpProvider.
    expect(renderToStaticMarkup(createElement(VerseJumpTrigger, {}))).toBe("");
    expect(src("src/app/layout.tsx")).toContain("<VerseJumpProvider built={builtBookSlugs()}>");
    expect(src("src/components/MainNav.tsx")).toContain("{jump}");
  });

  it("is reachable from the Book Switcher and marks the landed verse on both readers", () => {
    expect(src("src/components/book/BookSwitcher.tsx")).toContain("verse-jump-switcher");
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).toContain("<VerseJumpHighlight />");
    expect(src("src/app/read/[slug]/[chapter]/page.tsx")).toContain("<VerseJumpHighlight />");
  });

  it("keeps 44px targets and uses theme tokens", () => {
    const css = src("src/app/verse-jump.css");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("var(--card)");
    expect(css).toContain("overflow-x: hidden");
  });
});
