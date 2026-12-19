import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
// next/font/google only works inside the Next compiler; stub it for the unit test.
vi.mock("next/font/google", () => ({
  Cormorant_Garamond: () => ({ variable: "--font-emmaus-display", className: "font-display" }),
}));

import NotFound from "@/app/not-found";
import ErrorPage from "@/app/error";
import GlobalError from "@/app/global-error";
import { backToBookHref, bookSlugForErrorPath } from "@/lib/errorRecovery";
import { bookSlugForSceneId } from "@/lib/sceneBookLookup";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx?|jsx?|css|json|md)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("Page not found (navigation audit finding 4)", () => {
  const html = renderToStaticMarkup(createElement(NotFound));

  it("says Page not found, with no sheep and no scene wording", () => {
    expect(html).toContain("<h1>Page not found</h1>");
    expect(html).not.toContain("🐑");
    expect(html).not.toMatch(/Scene not found/i);
    expect(html).not.toContain("Back to all scenes");
  });

  it("offers Home and Books links", () => {
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>Home<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/#books-at-a-glance"[^>]*>Books<\/a>/);
    expect(html).toContain("hub-btn");
  });

  it("Books points at the Home Old and New Testament book lists", () => {
    expect(src("src/app/page.tsx")).toContain('id="books-at-a-glance"');
    expect(src("src/app/not-found.tsx")).not.toContain("browse-scenes");
  });

  it("no source file still says Scene not found or shows the sheep", () => {
    const offenders = walk(path.join(root, "src")).filter((f) => {
      const text = fs.readFileSync(f, "utf8");
      return /Scene not found|Back to all scenes/.test(text) || (f.endsWith("not-found.tsx") && text.includes("🐑"));
    });
    expect(offenders).toEqual([]);
  });

  it("is the single not-found page, so missing books, people, plans, quizzes and scenes all use it", () => {
    const pages = walk(path.join(root, "src/app")).filter((f) => path.basename(f).startsWith("not-found."));
    expect(pages.map((f) => path.relative(root, f))).toEqual(["src/app/not-found.tsx"]);
    for (const route of [
      "src/app/book/[slug]/page.tsx",
      "src/app/person/[slug]/[id]/page.tsx",
      "src/app/plans/[id]/page.tsx",
      "src/app/trivia/[slug]/page.tsx",
      "src/app/scene/[id]/page.tsx",
    ]) {
      expect(src(route), route).toContain("notFound()");
    }
  });
});

describe("Server-error page (navigation audit finding 1)", () => {
  const noop = () => {};
  const routeHtml = renderToStaticMarkup(
    createElement(ErrorPage, { error: Object.assign(new Error("boom"), { digest: "d1" }), reset: noop }),
  );
  const globalHtml = renderToStaticMarkup(
    createElement(GlobalError, { error: Object.assign(new Error("boom"), { digest: "d2" }), reset: noop }),
  );

  it.each([
    ["error.tsx", () => routeHtml],
    ["global-error.tsx", () => globalHtml],
  ])("%s shows a calm title and the Try again and Home actions", (_name, get) => {
    const html = get();
    expect(html).toContain("Something went wrong");
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Try again<\/button>/);
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>Home<\/a>/);
    expect(html).toMatch(/<a[^>]*data-testid="error-back-to-book"[^>]*>Back to book<\/a>/);
    expect(html).not.toContain("boom");
  });

  it("both error files are client components and render the shared recovery card with Back to book", () => {
    for (const f of ["src/app/error.tsx", "src/app/global-error.tsx"]) {
      expect(src(f).trimStart().startsWith('"use client"'), f).toBe(true);
      expect(src(f), f).toContain("ErrorRecovery");
    }
    const shared = src("src/components/ErrorRecovery.tsx");
    expect(shared).toContain("Back to book");
    expect(shared).toContain("reset()");
    expect(shared).toContain("window.location.pathname");
  });

  it("global-error renders its own html and body, with globals.css and the display font", () => {
    expect(globalHtml).toMatch(/^<html[^>]*lang="en"/);
    expect(globalHtml).toContain("<body>");
    expect(globalHtml).toContain("--font-emmaus-display");
    const g = src("src/app/global-error.tsx");
    expect(g).toContain('import "./globals.css"');
    expect(g).toContain("Cormorant_Garamond");
  });

  it("works out the book from /book, /read, /trivia and /person paths", () => {
    expect(backToBookHref("/book/luke")).toBe("/book/luke");
    expect(backToBookHref("/book/genesis/3")).toBe("/book/genesis");
    expect(backToBookHref("/read/ruth/2")).toBe("/book/ruth");
    expect(backToBookHref("/trivia/john")).toBe("/book/john");
    expect(backToBookHref("/person/exodus/moses")).toBe("/book/exodus");
    expect(backToBookHref("/book/luke/")).toBe("/book/luke");
    expect(backToBookHref("/book/luke?x=1#y")).toBe("/book/luke");
  });

  it("looks up the scene's book for /scene/<id>, including the two hidden Gospel scenes", () => {
    expect(backToBookHref("/scene/creation-light")).toBe("/book/genesis");
    expect(backToBookHref("/scene/shepherds-angels")).toBe("/book/luke");
    expect(backToBookHref("/scene/word-was-god")).toBe("/book/john");
    expect(backToBookHref("/scene/to-moab")).toBe("/book/ruth");
  });

  it("hides Back to book when no book can be told from the path", () => {
    for (const p of ["/", "/plans/nope", "/collection", "/scene/nope", "/book/nope", "/person/nope/x", "/trivia", "", null]) {
      expect(bookSlugForErrorPath(p), String(p)).toBeUndefined();
      expect(backToBookHref(p), String(p)).toBeUndefined();
    }
  });

  it("the compact scene lookup matches the book data", () => {
    const expected = new Map<string, string>();
    for (const f of fs.readdirSync(path.join(root, "src/data/books"))) {
      const book = JSON.parse(src(path.join("src/data/books", f))) as { scenes?: { id: string }[] };
      for (const s of book.scenes ?? []) expected.set(s.id, f.replace(/\.json$/, ""));
    }
    const scenes = (JSON.parse(src("src/data/scenes.json")) as { scenes: { id: string; book: string }[] }).scenes;
    for (const s of scenes) if (!expected.has(s.id)) expected.set(s.id, s.book.toLowerCase().replace(/\s+/g, "-"));
    expect(expected.size).toBeGreaterThan(400);
    const wrong = [...expected].filter(([id, slug]) => bookSlugForSceneId(id) !== slug);
    expect(wrong).toEqual([]);
    expect(bookSlugForSceneId("not-a-scene")).toBeUndefined();
  });
});
