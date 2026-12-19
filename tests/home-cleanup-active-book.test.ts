import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { bookSlugFromHref, readActiveBook, resolveActiveBook } from "@/lib/activeBook";
import { homeBookLinkHref } from "@/lib/homeBookLink";
import { OT_BOOKS } from "@/lib/otBooks";
import { NT_BOOKS } from "@/lib/ntBooks";
import { parseLastScene } from "@/lib/continueProgress";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("active book follows a saved chapter link (Genesis fallback bug, Dec 19 2026)", () => {
  it("resolves a saved John chapter link with an empty sceneId to John, not Genesis", () => {
    const saved = parseLastScene({ sceneId: "", at: 1, href: "/book/john/3" });
    expect(saved?.sceneId).toBe("");
    expect(saved?.href).toBe("/book/john/3");
    const book = resolveActiveBook({ lastSceneId: saved?.sceneId, lastHref: saved?.href });
    expect(book.slug).toBe("john");
    expect(book.name).toBe("John");
    expect(book.hubHref).toBe("/book/john");
  });

  it.each([
    ["/book/ruth/1", "ruth"],
    ["/book/luke/5#v3", "luke"],
    ["/read/ruth/2", "ruth"],
    ["/read/psalm/23", "psalms"],
    ["/book/john", "john"],
  ])("reads the book from %s", (href, slug) => {
    expect(bookSlugFromHref(href)).toBe(slug);
    expect(resolveActiveBook({ lastSceneId: "", lastHref: href }).slug).toBe(slug);
  });

  it("prefers the scene's book when the scene id resolves, and ignores links to unknown books", () => {
    expect(resolveActiveBook({ lastSceneId: "jacob-wrestles", lastHref: "/book/john/3" }).slug).toBe("genesis");
    expect(bookSlugFromHref("/book/not-a-book/1")).toBeUndefined();
    expect(bookSlugFromHref("https://example.com/book/john/3")).toBeUndefined();
    expect(resolveActiveBook({ lastSceneId: "", lastHref: "/book/not-a-book/1" }).slug).toBe("genesis");
  });

  it("uses the most recent book before falling back to Genesis, and still defaults to Genesis", () => {
    expect(resolveActiveBook({ recentBookIds: ["ruth", "john"] }).slug).toBe("ruth");
    expect(resolveActiveBook({ lastHref: "/book/john/3", recentBookIds: ["ruth"] }).slug).toBe("john");
    expect(resolveActiveBook({}).slug).toBe("genesis");
  });

  it("readActiveBook passes the saved href and recent books through", () => {
    const store = new Map<string, string>([
      ["pba.lastScene.v1", JSON.stringify({ sceneId: "", at: Date.now(), href: "/book/john/3" })],
    ]);
    const localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    const g = globalThis as unknown as { window?: unknown };
    g.window = { localStorage };
    try {
      expect(readActiveBook().slug).toBe("john");
    } finally {
      delete g.window;
    }
    const lib = src("src/lib/activeBook.ts");
    expect(lib).toContain("lastHref: last?.href");
    expect(lib).toContain("readRecentBooks()");
  });
});

describe("clean Home bottom (trio recommendation, Dec 19 2026)", () => {
  const home = src("src/app/page.tsx");
  const focus = src("src/components/HomeStoryFocus.tsx");

  it("keeps the hero, painted scenes, continue cards, quick links, verse card and progress", () => {
    for (const kept of [
      "<HomeFirstVisitHero",
      "<HomePaintingStrip",
      "<ContinueListeningBar",
      "<HomeContinueCard",
      "<TodayReadingCard",
      "<HomeQuickLinks",
      "<HomeVerseCard",
      "<HomeDashboard",
    ]) {
      expect(focus, kept).toContain(kept);
    }
  });

  it("removes Browse all scenes, Now reading, the duplicate Recent row and the all-scenes wall", () => {
    const all = home + focus;
    for (const gone of [
      "BrowseAllScenes",
      "Browse all scenes",
      "Now reading",
      "carousel-book-label",
      'data-testid="recent-books"',
      'id="home-scenes"',
      "home-catalog",
      "SceneStatusCard",
      "BookIntroCard",
    ]) {
      expect(all, gone).not.toContain(gone);
    }
    expect(fs.existsSync(path.join(root, "src/components/BrowseAllScenes.tsx"))).toBe(false);
  });

  it("ends with the Old and New Testament at-a-glance lists, then the BSB note", () => {
    const anchor = home.indexOf('id="books-at-a-glance"');
    const ot = home.indexOf("<OtBookSynopses");
    const nt = home.indexOf("<NtBookSynopses");
    const note = home.indexOf("Berean Standard Bible");
    expect(anchor).toBeGreaterThan(-1);
    expect(anchor).toBeLessThan(ot);
    expect(ot).toBeLessThan(nt);
    expect(nt).toBeLessThan(note);
    expect(src("src/components/OtBookSynopses.tsx")).toContain("ot-book-listen-");
    expect(src("src/components/OtBookSynopses.tsx")).toContain('testId="ot-listen-all"');
  });

  it("points Browse books and the 404 Books button at the at-a-glance lists", () => {
    expect(src("src/components/HomeQuickLinks.tsx")).toContain('href="#books-at-a-glance"');
    expect(src("src/app/not-found.tsx")).toContain('href="/#books-at-a-glance"');
  });

  it("links every at-a-glance book name to a real page: the hub, or the plain reader when there is no hub", async () => {
    const { OtBookSynopses } = await import("@/components/OtBookSynopses");
    const { NtBookSynopses } = await import("@/components/NtBookSynopses");
    for (const book of [...OT_BOOKS, ...NT_BOOKS]) {
      const href = homeBookLinkHref(book.slug);
      expect(href, book.slug).toBeTruthy();
      expect(href, book.slug).toMatch(/^\/(book|read)\/[a-z0-9-]+(\/1)?$/);
    }
    expect(homeBookLinkHref("john")).toBe("/book/john");
    expect(homeBookLinkHref("ruth")).toBe("/book/ruth");
    expect(homeBookLinkHref("psalms")).toBe("/read/psalm/1");
    expect(homeBookLinkHref("job")).toBe("/read/job/1");
    for (const slug of ["john", "luke"]) expect(NT_BOOKS.some((b) => b.slug === slug)).toBe(true);
    const ot = src("src/components/OtBookSynopses.tsx");
    const nt = src("src/components/NtBookSynopses.tsx");
    for (const ui of [ot, nt]) {
      expect(ui).toContain("HomeBookNameLink");
      expect(ui).not.toContain("home-active-book-heading");
      expect(ui).not.toContain("focusBook");
    }
    // Both lists are collapsed by default, so render the (server) link component directly.
    const { HomeBookNameLink } = await import("@/components/HomeBookNameLink");
    const john = renderToStaticMarkup(createElement(HomeBookNameLink, { slug: "john", name: "John", testId: "nt-book-focus-john" }));
    expect(john).toMatch(/<a[^>]*href="\/book\/john"[^>]*>John<\/a>/);
    const psalms = renderToStaticMarkup(createElement(HomeBookNameLink, { slug: "psalms", name: "Psalms", testId: "ot-book-focus-psalms" }));
    expect(psalms).toMatch(/<a[^>]*href="\/read\/psalm\/1"[^>]*>Psalms<\/a>/);
    expect(OtBookSynopses).toBeTypeOf("function");
    expect(NtBookSynopses).toBeTypeOf("function");
  });
});
