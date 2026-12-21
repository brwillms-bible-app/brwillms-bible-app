import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { builtBookSlugs } from "@/lib/bookSwitcher";
import { jumpBooks, parseJump } from "@/lib/verseJump";
import { keywordSearch } from "@/lib/verseJumpSearch";
import { CURATED_PASSAGES } from "@/lib/curatedPassages";
import { personProfile } from "@/lib/personProfile";

const root = path.resolve(__dirname, "..");
const built = builtBookSlugs();
const books = jumpBooks(built);

describe("jump search groups: People", () => {
  it("finds people across open books and links to /person/<book>/<id>", () => {
    const r = keywordSearch("pilate");
    expect(r.people.map((p) => p.href)).toContain("/person/john/pilate");
    const moses = keywordSearch("moses");
    expect(moses.people.map((p) => p.href)).toEqual(
      expect.arrayContaining(["/person/exodus/moses", "/person/leviticus/moses", "/person/deuteronomy/moses"]),
    );
  });

  it("matches a name prefix and a later word of a name", () => {
    expect(keywordSearch("raha").people.some((p) => p.href === "/person/joshua/rahab")).toBe(true);
    expect(keywordSearch("peter").people.some((p) => p.name === "Simon Peter")).toBe(true);
  });

  it("only returns people whose profile page exists, and never the narrator", () => {
    for (const q of ["mary", "moses", "jacob", "lord", "narrator", "aaron"]) {
      for (const p of keywordSearch(q).people) {
        const m = /^\/person\/([^/]+)\/(.+)$/.exec(p.href);
        expect(m, p.href).not.toBeNull();
        expect(built).toContain(m![1]);
        expect(personProfile(m![1]!, m![2]!)).toBeTruthy();
        expect(m![2]).not.toBe("narrator");
      }
    }
  });

  it("never returns people from books that are not open", () => {
    const closed = ["zephaniah", "haggai", "zechariah", "malachi", "romans"];
    for (const q of ["balaam", "deborah", "samuel", "saul", "david", "solomon"]) {
      for (const p of keywordSearch(q).people) {
        expect(closed.some((c) => p.href.startsWith("/person/" + c + "/"))).toBe(false);
      }
    }
  });
});

describe("jump search groups: Maps", () => {
  it("matches a key place and links to that book's map", () => {
    const r = keywordSearch("jericho");
    expect(r.maps.length).toBeGreaterThan(0);
    expect(r.maps.some((m) => m.href.startsWith("/maps?map=joshua%2F"))).toBe(true);
    for (const m of r.maps) expect(m.href).toMatch(/^\/maps\?map=/);
  });

  it("matches a map title", () => {
    const r = keywordSearch("table of nations");
    expect(r.maps.some((m) => m.title === "The Table of Nations" && m.href === "/maps?map=genesis%2Ftable-of-nations")).toBe(true);
  });

  it('"map" and "maps" return the Maps group: one map link for each of the 66 live books', () => {
    for (const q of ["map", "maps", "Map", "Maps", "bible maps"]) {
      const r = keywordSearch(q);
      expect(r.maps.length, q).toBe(built.length);
      expect(r.maps.length, q).toBe(66);
      for (const m of r.maps) expect(m.href).toMatch(/^\/maps$/);
      expect(new Set(r.maps.map((m) => m.book)).size).toBe(r.maps.length);
      // Romans was not open before the 66-book release; it is live now, so it gets its own map row.
      expect(r.maps.some((m) => m.book === "Romans")).toBe(true);
    }
  });

  it("shows at most one map row per book", () => {
    for (const q of ["bethlehem", "sinai", "jerusalem", "jordan"]) {
      const booksSeen = keywordSearch(q).maps.map((m) => m.book);
      expect(new Set(booksSeen).size).toBe(booksSeen.length);
    }
  });
});

describe("jump search groups: Curated passages", () => {
  it("finds well-known passages by name and opens the exact chapter and verse", () => {
    expect(keywordSearch("shema").passages[0]).toMatchObject({ id: "shema", href: "/book/deuteronomy/6#v4" });
    expect(keywordSearch("prodigal son").passages[0]).toMatchObject({ id: "prodigal-son", href: "/book/luke/15#v11" });
    expect(keywordSearch("ten commandments").passages.some((p) => p.href === "/book/exodus/20#v1")).toBe(true);
    const beat = keywordSearch("beatitudes").passages.map((p) => p.href);
    expect(beat).toEqual(expect.arrayContaining(["/book/luke/6#v20", "/book/matthew/5#v1"]));
    expect(keywordSearch("resurrection").passages.some((p) => p.href === "/book/john/20#v1")).toBe(true);
    expect(keywordSearch("good shepherd").passages.some((p) => p.href === "/book/john/10#v11")).toBe(true);
    expect(keywordSearch("creation").passages.some((p) => p.href === "/book/genesis/1#v1")).toBe(true);
  });

  it("every curated passage points at a real BSB verse, and scene links match real scenes", () => {
    const lines = fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8").split(/\r?\n/);
    const refs = new Set(lines.map((l) => l.split("\t")[0]!.trim()));
    const bySlug = new Map(books.map((b) => [b.slug, b]));
    expect(CURATED_PASSAGES.length).toBeGreaterThanOrEqual(40);
    const ids = new Set<string>();
    for (const c of CURATED_PASSAGES) {
      expect(ids.has(c.id), "duplicate id " + c.id).toBe(false);
      ids.add(c.id);
      const book = bySlug.get(c.book);
      expect(book, c.id + " book " + c.book).toBeTruthy();
      expect(c.chapter).toBeLessThanOrEqual(book!.chapterVerses.length);
      expect(c.verse).toBeLessThanOrEqual(book!.chapterVerses[c.chapter - 1]!);
      expect(refs.has(book!.canonicalName + " " + c.chapter + ":" + c.verse), c.id).toBe(true);
    }
  });
});

describe("jump search: existing behavior kept", () => {
  it("keeps reference jumps, book-name jumps, and painted scenes before verses", () => {
    const ref = parseJump("Jn 3:16", books);
    expect(ref.kind).toBe("reference");
    if (ref.kind === "reference") expect(ref.target.href).toBe("/book/john/3#v16");
    expect(parseJump("Ruth", books).kind).toBe("book");
    const shepherd = keywordSearch("shepherd");
    expect(shepherd.scenes.some((sc) => sc.title === "The Good Shepherd")).toBe(true);
    expect(shepherd.verses.length).toBeGreaterThan(0);
  });

  it("returns empty groups for short or empty queries", () => {
    for (const q of ["", "a", "  "]) {
      const r = keywordSearch(q);
      expect(r.people).toEqual([]);
      expect(r.maps).toEqual([]);
      expect(r.passages).toEqual([]);
    }
  });

  it("the sheet renders the new groups and supports arrow-key movement", () => {
    const src = fs.readFileSync(path.join(root, "src/components/VerseJump.tsx"), "utf8");
    for (const label of ["People", "Maps", "Curated passages"]) expect(src).toContain('aria-label="' + label + '"');
    expect(src).toContain("ArrowDown");
  });
});

describe("jump search: curated passage references are never cut off", () => {
  it("beatitudes returns the full Luke 6:20-26 reference", () => {
    const r = keywordSearch("beatitudes");
    expect(r.passages.map((p) => p.reference)).toContain("Luke 6:20-26");
  });

  it("the reference under a curated passage can never be clipped with an ellipsis", () => {
    const css = fs.readFileSync(path.join(root, "src/app/verse-jump.css"), "utf8");
    const rule = /\.verse-jump-passages [^{]*\.verse-jump-hit-sub[^{]*\{([^}]*)\}/.exec(css);
    expect(rule, "passage reference rule").not.toBeNull();
    expect(rule![1]).toMatch(/white-space:\s*nowrap/);
    expect(rule![1]).toMatch(/overflow:\s*visible/);
    expect(rule![1]).not.toMatch(/text-overflow:\s*ellipsis/);
    const src = fs.readFileSync(path.join(root, "src/components/VerseJump.tsx"), "utf8");
    expect(src).toContain('data-testid="verse-jump-passages"');
    expect(src).toMatch(/\{c\.reference\}/);
  });
});
