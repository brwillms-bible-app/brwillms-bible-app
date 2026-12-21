import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex, walkingThroughTitle, type BookIndex } from "@/lib/books";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function bookDataFiles(): { slug: string; name: string }[] {
  const dir = path.join(root, "src/data/books");
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((file) => {
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as {
        slug: string;
        name: string;
      };
      return { slug: data.slug, name: data.name };
    });
}

describe("Walking through [Book] heading", () => {
  it("builds the heading from each book's display name in book data", () => {
    const books = bookDataFiles();
    expect(books.map((b) => b.slug).sort()).toEqual(["1-chronicles","1-corinthians","1-john","1-kings","1-peter","1-samuel","1-thessalonians","1-timothy","2-chronicles","2-corinthians","2-john","2-kings","2-peter","2-samuel","2-thessalonians","2-timothy","3-john","acts","amos","colossians","daniel","deuteronomy","ecclesiastes","ephesians","esther","exodus","ezekiel","ezra","galatians","genesis","habakkuk","haggai","hebrews","hosea","isaiah","james","jeremiah","job","joel","john","jonah","joshua","jude","judges","lamentations","leviticus","luke","malachi","mark","matthew","micah","nahum","nehemiah","numbers","obadiah","philemon","philippians","proverbs","psalms","revelation","romans","ruth","song-of-solomon","titus","zechariah","zephaniah"]);
    for (const book of books) {
      const expected =
        book.name === "Psalms"
          ? "Walking through Psalms"
          : book.name === "Song of Solomon"
            ? "Walking through the Song of Solomon"
            : `Walking through the book of ${book.name}`;
      expect(walkingThroughTitle(book.name)).toBe(expected);
    }
    expect(walkingThroughTitle("Genesis")).toBe("Walking through the book of Genesis");
    expect(walkingThroughTitle("John")).toBe("Walking through the book of John");
    expect(walkingThroughTitle("Exodus")).toBe("Walking through the book of Exodus");
    expect(walkingThroughTitle("Luke")).toBe("Walking through the book of Luke");
    expect(walkingThroughTitle("1 Kings")).toBe("Walking through the book of 1 Kings");
  });

  it("uses only the book name, with no chapter number", () => {
    expect(walkingThroughTitle("Genesis")).not.toMatch(/Chapter/);
    const helper = src("src/lib/walkingThrough.ts");
    expect(helper).toContain("Walking through the book of ${name}");
    expect(helper).not.toMatch(/chapter/i);
    const component = src("src/components/book/WalkingThrough.tsx");
    expect(component).toContain("walkingThroughTitle(bookName)");
    expect(component).not.toMatch(/Chapter \${/);
    expect(component).not.toMatch(/Chapter \{/);
  });

  it("uses live book names on indexed hubs so new books pick the heading up automatically", () => {
    const indexed = ["genesis", "exodus", "leviticus", "ruth", "john", "luke"]
      .map((slug) => getRawBookIndex(slug))
      .filter((b): b is BookIndex => Boolean(b));
    expect(indexed).toHaveLength(6);
    for (const book of indexed) {
      expect(walkingThroughTitle(book.name)).toBe(`Walking through the book of ${book.name}`);
    }
  });

  it("places the line under the Emmaus tagline in the site header, not in the at-a-glance box", () => {
    const layout = src("src/app/layout.tsx");
    const header = layout.slice(layout.indexOf("<header"), layout.indexOf("</header>"));
    expect(header).toContain('className="logo-name">Emmaus<');
    expect(header).toContain('className="logo-tagline">Your Journey with God<');
    expect(header).toContain("<HeaderWalkingThrough");
    expect(header.indexOf('className="logo-tagline">Your Journey with God<')).toBeLessThan(
      header.indexOf("<HeaderWalkingThrough"),
    );
    expect(header).toContain('className="brand"');
    expect(header.indexOf('className="brand"')).toBeLessThan(header.indexOf('className="logo"'));

    const hub = src("src/app/book/[slug]/page.tsx");
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    expect(hub).toContain("<SetWalkingThrough bookName={book.name} />");
    expect(chapter).toContain("<SetWalkingThrough bookName={index.name} />");
    expect(hub).not.toContain("WalkingThroughHeading");
    expect(chapter).not.toContain("WalkingThroughHeading");
    expect(hub.slice(hub.indexOf("hub-hero-band"), hub.indexOf("BookGlance"))).not.toContain(
      "WalkingThrough",
    );
    expect(hub.slice(hub.indexOf("BookGlance"))).not.toContain("WalkingThroughHeading");
    expect(chapter).not.toMatch(/WalkingThroughHeading|logo-walking/);
  });

  it("does not show the line on non-book pages", () => {
    expect(src("src/app/page.tsx")).not.toContain("SetWalkingThrough");
    expect(src("src/app/collection/page.tsx")).not.toContain("SetWalkingThrough");
    expect(src("src/app/quizzes/page.tsx")).not.toContain("SetWalkingThrough");
    // Scene pages are book pages: they show the line so the book switcher is one tap away (book switcher, Dec 6).
    expect(src("src/app/scene/[id]/page.tsx")).toContain("SetWalkingThrough");
  });

  it("styles the header line large enough to read, including night mode", () => {
    const css = src("src/app/globals.css");
    expect(css).toMatch(/\.topbar \.logo-walking \{[\s\S]*?font-family: var\(--font-emmaus-display\)/);
    expect(css).toMatch(/\.topbar \.logo-walking \{[\s\S]*?font-size: clamp\(0\.98rem, 0\.27vw \+ 0\.93rem, 1\.15rem\)/);
    expect(css).toMatch(/\.topbar \.logo-walking \{[\s\S]*?font-style: italic/);
    expect(css).toMatch(/\.topbar \.logo-walking \{[\s\S]*?opacity: 0\.92/);
    expect(css).toMatch(/\.topbar \.logo-walking \{[\s\S]*?text-transform: none/);
    expect(css).toMatch(
      /html\[data-palette="night"\] \.topbar \.logo-walking,\s*html\[data-theme="night"\] \.topbar \.logo-walking \{[\s\S]*?color: #ecd9a6/,
    );
  });
});

describe("Journey tagline leftovers", () => {
  it("leaves scripture and reflection 'walk with God' wording unchanged", () => {
    const genesis = src("src/data/books/genesis.json");
    const reflections = src("src/data/reflections/genesis.json");
    const leviticus = src("src/data/books/leviticus.json");
    expect(genesis).toContain(
      "Enoch walked with God. What do you think it looks like to walk with God every day?",
    );
    expect(reflections).toContain("Abraham’s long walk with God");
    expect(leviticus).toContain("who makes a way for us to walk with God.");
    expect(leviticus).toContain("Where do you most want to walk with God?");
  });

  it("does not keep the old tagline in UI, metadata, or the readme", () => {
    const files = ["src/app/layout.tsx", "src/app/page.tsx", "README.md"];
    for (const rel of files) {
      expect(src(rel)).not.toContain("A Walk with God");
      expect(src(rel)).not.toMatch(/a walk with God/i);
    }
  });
});
