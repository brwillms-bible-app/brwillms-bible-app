import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { bookNumberForSlug } from "@/lib/bookSections";
import { getBookIndex } from "@/lib/books";
import { OT_BOOKS } from "@/lib/otBooks";
import { OT_REGISTRY_ALL } from "@/lib/otRegistry";
import {
  SWITCHER_TESTAMENTS,
  bookSwitcherLabel,
  builtBookSlugs,
  groupsForTestament,
  recentSwitcherBooks,
  slugForBookName,
  switcherBookList,
  switcherGroups,
  switcherHref,
  testamentOfSlug,
} from "@/lib/bookSwitcher";
import { BookPicker, BookSwitcherTrigger } from "@/components/book/BookSwitcher";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const groups = switcherGroups();
const allBooks = groups.flatMap((g) => g.books);

function render(props: Partial<Parameters<typeof BookPicker>[0]> = {}): string {
  return renderToStaticMarkup(
    createElement(BookPicker, {
      groups,
      currentSlug: "joshua",
      currentName: "Joshua",
      recentIds: [],
      onClose: () => {},
      ...props,
    }),
  );
}
/** The Recent section inside one testament panel (empty string when that panel has none). */
function recentSection(html: string, key: "ot" | "nt"): string {
  const start = html.indexOf(`data-testid="book-picker-recent-${key}"`);
  if (start < 0) return "";
  const end = html.indexOf("</section>", start);
  return html.slice(start, end);
}
const anchors = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>/g)].map((m) => m[1]);

describe("book switcher: the list comes from the app's own registries", () => {
  it("has all 66 books in print order, 39 Old Testament then 27 New", () => {
    expect(allBooks).toHaveLength(66);
    expect(new Set(allBooks.map((b) => b.slug)).size).toBe(66);
    const names = allBooks.map((b) => b.name);
    expect(names.slice(0, 5)).toEqual(["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"]);
    expect(names[38]).toBe("Malachi");
    expect(names[39]).toBe("Matthew");
    expect(names[65]).toBe("Revelation");
    expect(groupsForTestament(groups, "Old Testament").flatMap((g) => g.books)).toHaveLength(39);
    expect(groupsForTestament(groups, "New Testament").flatMap((g) => g.books)).toHaveLength(27);
    expect(groups.map((g) => g.testament).join(",")).toMatch(/^(Old Testament,)+(New Testament,?)+$/);
  });

  it("uses the app's slugs and groups books with the existing groupForBookPicker", () => {
    const list = switcherBookList();
    list.forEach((b, i) => expect(bookNumberForSlug(b.slug)).toBe(i + 1));
    expect(OT_BOOKS.map((b) => b.slug)).toEqual(list.slice(0, 39).map((b) => b.slug));
    expect(groups[0]!.label).toBe("Old Testament · Law");
    expect(groups.find((g) => g.books.some((b) => b.slug === "john"))!.label).toBe("New Testament · Gospels");
    expect(src("src/lib/bookSwitcher.ts")).toContain("groupForBookPicker");
  });

  it("marks a book built exactly when the book registry can open it, and never hardcodes a second list", () => {
    for (const b of allBooks) expect(b.built).toBe(Boolean(getBookIndex(b.slug)));
    const built = allBooks.filter((b) => b.built).map((b) => b.slug);
    expect(built.sort()).toEqual(builtBookSlugs().sort());
    for (const slug of ["genesis", "exodus", "leviticus", "deuteronomy", "joshua", "ruth", "john", "luke"]) {
      expect(built).toContain(slug);
    }
    // Registry books whose `enabled` flag is off stay unbuilt (Numbers, Judges, 1-2 Samuel, 1 Kings today).
    for (const entry of OT_REGISTRY_ALL) {
      const enabled = (entry.index as { enabled?: boolean }).enabled === true;
      expect(allBooks.find((b) => b.slug === entry.slug)!.built).toBe(enabled);
    }
    expect(built).toContain("matthew");
    expect(built).toContain("romans");
    expect(built).toHaveLength(66);
    const source = src("src/lib/bookSwitcher.ts");
    expect(source).not.toMatch(/["']joshua["']|["']genesis["']|["']ruth["']/);
  });
});

describe("book switcher: the picker", () => {
  it("renders an accessible modal dialog with a heading, close button and testament tabs", () => {
    const html = render();
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="book-picker-title"');
    expect(html).toContain("Books");
    expect(html).toContain('aria-label="Close book list"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain(">Old Testament<");
    expect(html).toContain(">New Testament<");
    expect(html).toContain("now in Joshua");
  });

  it("starts on the testament of the current book, and the toggle switches panels", () => {
    const ot = render({ currentSlug: "joshua", currentName: "Joshua" });
    expect(ot).toContain('data-testament="Old Testament"');
    expect(ot).toMatch(/id="book-picker-tab-ot"[^>]*aria-selected="true"/);
    expect(ot).toMatch(/id="book-picker-tab-nt"[^>]*aria-selected="false"/);
    expect(ot).toMatch(/data-testid="book-picker-panel-ot"/);
    expect(ot).toMatch(/book-picker-panel is-active"[^>]*data-testid="book-picker-panel-ot"/);
    expect(ot).not.toMatch(/book-picker-panel is-active"[^>]*data-testid="book-picker-panel-nt"/);

    const nt = render({ currentSlug: "john", currentName: "John" });
    expect(nt).toContain('data-testament="New Testament"');
    expect(nt).toMatch(/id="book-picker-tab-nt"[^>]*aria-selected="true"/);
    expect(nt).toMatch(/book-picker-panel is-active"[^>]*data-testid="book-picker-panel-nt"/);

    // Tapping a tab sets the testament; Left/Right/Home/End move between the two tabs.
    const source = src("src/components/book/BookSwitcher.tsx");
    expect(source).toContain("onClick={() => setTestament(t)}");
    expect(source).toContain("ArrowLeft");
    expect(source).toContain("ArrowRight");
    expect(SWITCHER_TESTAMENTS).toEqual(["Old Testament", "New Testament"]);
    expect(testamentOfSlug(groups, "joshua")).toBe("Old Testament");
    expect(testamentOfSlug(groups, "luke")).toBe("New Testament");
    expect(render({ currentSlug: null, currentName: null })).toContain('data-testament="Old Testament"');
  });

  it("lists every book; only built books are links, the rest are muted, labeled Coming, and not tappable", () => {
    const html = render();
    const hrefs = anchors(html);
    const built = allBooks.filter((b) => b.built);
    expect(hrefs.sort()).toEqual(built.map((b) => `/book/${b.slug}`).sort());
    for (const b of allBooks) {
      expect(html).toContain(`data-testid="book-pick-${b.slug}"`);
      expect(html).toContain(`>${b.name}<`);
    }
    for (const b of allBooks.filter((x) => !x.built)) {
      const m = html.match(new RegExp(`<span[^>]*data-testid="book-pick-${b.slug}"[^>]*>`));
      expect(m, b.slug).toBeTruthy();
      expect(m![0]).toContain("is-soon");
      expect(m![0]).toContain('data-built="false"');
    }
    expect(html).not.toContain("Coming");
    expect(html).not.toContain("coming soon, not available yet");
    expect(html).not.toContain("<button type=\"button\" disabled");
    // Unbuilt rows are plain text: no href, no handler, no button.
    expect(html).toMatch(/<a [^>]*href="\/book\/(zephaniah|haggai|romans|revelation)"/);
  });

  it("navigates: a built book opens /book/<slug> (the landing or hub), and Joshua to Genesis is two taps", () => {
    expect(switcherHref({ slug: "genesis", built: true })).toBe("/book/genesis");
    expect(switcherHref({ slug: "ruth", built: true })).toBe("/book/ruth");
    expect(switcherHref({ slug: "numbers", built: false })).toBeNull();
    const trigger = renderToStaticMarkup(createElement(BookSwitcherTrigger, { bookName: "Joshua", children: "Walking through the book of Joshua" }));
    expect(trigger).toContain('aria-label="Books, currently Joshua"'); // tap 1
    expect(trigger).toContain('aria-haspopup="dialog"');
    expect(trigger).toContain('aria-expanded="false"');
    expect(anchors(render())).toContain("/book/genesis"); // tap 2
    // Choosing a book records it as recent, and the sheet closes when the route changes.
    const source = src("src/components/book/BookSwitcher.tsx");
    expect(source).toContain("recordRecentBook(slug)");
    expect(source).toContain("recordRecentBook(currentSlug)");
    expect(source).toContain("[pathname]");
    expect(bookSwitcherLabel(null)).toBe("Books");
    expect(slugForBookName(groups, "Joshua")).toBe("joshua");
    expect(slugForBookName(groups, "Psalms")).toBe("psalms");
    expect(slugForBookName(groups, "Nothing")).toBeNull();
  });

  it("highlights the current book and shows a Recent row of up to three other built books", () => {
    const html = render({ recentIds: ["genesis", "joshua", "john", "numbers", "ruth", "luke"] });
    expect(html).toMatch(/aria-current="page"[^>]*data-testid="book-pick-joshua"/);
    expect(html).toContain('data-testid="book-pick-here"');
    expect(html).toContain("currently reading this book");
    expect(html).not.toMatch(/>Here</);
    // Recent now lives inside each testament's panel, filtered to that testament.
    const otRecent = recentSection(html, "ot");
    const ntRecent = recentSection(html, "nt");
    expect(anchors(otRecent)).toContain("/book/genesis");
    expect(anchors(otRecent)).toContain("/book/ruth");
    expect(anchors(ntRecent)).toEqual(["/book/john", "/book/luke"]);
    expect(otRecent + ntRecent).not.toContain("joshua");
    expect(html.indexOf('data-testid="book-picker-panel-ot"')).toBeLessThan(html.indexOf('data-testid="book-picker-recent-ot"'));
    expect(render({ recentIds: [] })).not.toContain("book-picker-recent");
    const ids = recentSwitcherBooks(groups, ["romans", "joshua", "luke"], "joshua").map((b) => b.slug);
    expect(ids).toEqual(["romans", "luke"]);
    // The live sheet reads the existing recent-books key.
    expect(src("src/components/book/BookSwitcher.tsx")).toContain("readRecentBooks()");
    expect(src("src/lib/recentBooks.ts")).toContain('"pba.recentBooks.v1"');
  });
});

describe("book switcher: Recent is filtered by testament", () => {
  it("keeps John out of the Old Testament Recent and shows it under New Testament Recent", () => {
    const html = render({ recentIds: ["john", "genesis"], currentSlug: "ruth", currentName: "Ruth" });
    expect(recentSection(html, "ot")).not.toContain("john");
    expect(anchors(recentSection(html, "nt"))).toEqual(["/book/john"]);
    const otPanel = html.slice(html.indexOf('data-testid="book-picker-panel-ot"'), html.indexOf('data-testid="book-picker-panel-nt"'));
    expect(otPanel).not.toContain("book-recent-john");
  });

  it("shows Genesis and Ruth under Old Testament Recent and not under New Testament Recent", () => {
    for (const slug of ["genesis", "ruth"]) {
      const html = render({ recentIds: [slug, "john"], currentSlug: "joshua", currentName: "Joshua" });
      expect(anchors(recentSection(html, "ot"))).toEqual(["/book/" + slug]);
      expect(recentSection(html, "nt")).not.toContain(slug);
      expect(anchors(recentSection(html, "nt"))).toEqual(["/book/john"]);
    }
  });

  it("hides a testament's Recent when none of its books are recent, and gives each its own heading id", () => {
    const onlyNt = render({ recentIds: ["john", "luke"], currentSlug: "ruth", currentName: "Ruth" });
    expect(onlyNt).not.toContain('data-testid="book-picker-recent-ot"');
    expect(onlyNt).toContain('aria-labelledby="book-picker-recent-h-nt"');
    const onlyOt = render({ recentIds: ["genesis", "ruth"], currentSlug: "joshua", currentName: "Joshua" });
    expect(onlyOt).not.toContain('data-testid="book-picker-recent-nt"');
    expect(onlyOt).toContain('aria-labelledby="book-picker-recent-h-ot"');
    expect(onlyOt).not.toContain('id="book-picker-recent-h"');
  });

  it("keeps up to three recent books per testament even when the other testament has newer ones", () => {
    const html = render({ recentIds: ["john", "luke", "genesis", "ruth"], currentSlug: "exodus", currentName: "Exodus" });
    expect(anchors(recentSection(html, "ot"))).toEqual(["/book/genesis", "/book/ruth"]);
    expect(anchors(recentSection(html, "nt"))).toEqual(["/book/john", "/book/luke"]);
  });
});

describe("book switcher: where it appears and how it behaves", () => {
  it("makes the header book line the trigger, with a Books button on Home", () => {
    const wt = src("src/components/book/WalkingThrough.tsx");
    expect(wt).toContain("walkingThroughTitle(bookName)");
    expect(wt).toContain("<BookSwitcherTrigger");
    expect(wt).toContain('data-testid="walking-through-books"');
    expect(wt).toContain("Books");
    const layout = src("src/app/layout.tsx");
    expect(layout).toContain("<BookSwitcherHost");
    expect(layout).toContain("switcherGroups()");
  });

  it("is on book hubs, the Ruth landing, chapter pages, reader pages and scene pages", () => {
    expect(src("src/components/SectionHeader.tsx")).toContain("BookSwitcherTrigger");
    expect(src("src/app/book/[slug]/page.tsx")).toContain("bookSwitcher={book.name}");
    expect(src("src/components/book/landing/BookLanding.tsx")).toContain("bookSwitcher={book.name}");
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).toContain("bookSwitcher={index.name}");
    expect(src("src/app/read/[slug]/[chapter]/page.tsx")).toContain("<SetWalkingThrough");
    expect(src("src/app/scene/[id]/page.tsx")).toContain("<SetWalkingThrough");
  });

  it("leaves the back arrow alone", () => {
    const back = src("src/components/BackButton.tsx");
    // Label now built by backButtonText(): "Back to <label>" (visible text and aria-label).
    expect(back).toContain("`Back to ${label.trim()}`");
    expect(back).toContain("aria-label={text}");
    expect(back).not.toContain("BookSwitcher");
  });

  it("traps focus, closes on Escape and swipe-down, and returns focus to the trigger", () => {
    const source = src("src/components/book/BookSwitcher.tsx");
    expect(source).toContain('e.key === "Escape"');
    expect(source).toContain('e.key !== "Tab"');
    expect(source).toContain("onTouchMove");
    expect(source).toContain("SWIPE_CLOSE_PX");
    expect(source).toContain("trigger.focus()");
    expect(source).toContain('aria-modal="true"');
    expect(source).toContain("aria-expanded");
  });

  it("keeps every target 44px, works in Night, and switches layout by screen width", () => {
    const css = src("src/app/book-switcher.css");
    for (const sel of [".book-switch-trigger", ".book-picker-close", ".book-picker-tab", ".book-pick-item"]) {
      const block = css.slice(css.indexOf(`${sel} {`));
      expect(block.slice(0, block.indexOf("}")), sel).toMatch(/(min-height|height):\s*44px/);
    }
    expect(css).toContain("@media (min-width: 820px)");
    expect(css).toMatch(/grid-template-columns:\s*1fr 1fr/);
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b(?![^{]*\{)/);
    // Colors are theme tokens (no hardcoded greys), so light and Night both work.
    for (const token of ["var(--card)", "var(--card-border)", "var(--accent2)", "var(--accent)", "var(--text-reading"]) {
      expect(css).toContain(token);
    }
  });
});
