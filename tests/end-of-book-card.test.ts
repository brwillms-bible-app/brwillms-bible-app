import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { builtBookSlugs, switcherBookList } from "@/lib/bookSwitcher";
import { builtScenesInStoryOrder, getBookIndex, sceneNavigation, scenesInStoryOrder } from "@/lib/books";
import { bundledBookBySlug } from "@/lib/scripture/bsbGenesis";
import { hasTrivia } from "@/lib/trivia";
import { EndOfBookCard } from "@/components/EndOfBookCard";
import {
  endOfBookCardData,
  endOfBookForChapter,
  endOfBookForScene,
  endOfBookOrder,
  nextOpenBook,
} from "@/lib/endOfBook";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const openInSwitcherOrder = switcherBookList()
  .filter((b) => builtBookSlugs().includes(b.slug))
  .map((b) => b.slug);

describe("end-of-book card data", () => {
  it("uses the Home / book switcher order and only books open in the app", () => {
    expect(endOfBookOrder().map((b) => b.slug)).toEqual(openInSwitcherOrder);
    expect(openInSwitcherOrder.length).toBeGreaterThan(1);
  });

  it("gives every open book the right next book, and none after the last", () => {
    openInSwitcherOrder.forEach((slug, i) => {
      const data = endOfBookCardData(slug);
      const next = openInSwitcherOrder[i + 1];
      if (next) {
        expect(data.nextBook?.href).toBe(`/book/${next}`);
        expect(data.nextBook?.label).toMatch(/^Next book: /);
      } else {
        expect(data.nextBook).toBeUndefined();
      }
    });
  });

  it("links the book's own quiz only when one exists, otherwise the Quizzes hub", () => {
    for (const slug of openInSwitcherOrder) {
      const { quiz } = endOfBookCardData(slug);
      if (hasTrivia(slug)) {
        expect(quiz.href).toBe(`/trivia/${slug}`);
        expect(quiz.ownQuiz).toBe(true);
      } else {
        expect(quiz.href).toBe("/quizzes");
        expect(quiz.label).toBe("Quizzes");
      }
    }
    expect(endOfBookCardData("genesis").quiz.href).toBe("/trivia/genesis");
    expect(endOfBookCardData("luke").quiz.href).toBe("/trivia/luke");
  });

  it("always offers My Album and Home, and titles the card with the book name", () => {
    for (const slug of openInSwitcherOrder) {
      const data = endOfBookCardData(slug);
      expect(data.album).toEqual({ href: "/collection", label: "My Album" });
      expect(data.home).toEqual({ href: "/", label: "Home" });
      expect(data.title).toBe(`You finished ${getBookIndex(slug)!.name}`);
    }
  });

  it("finds the next open book for /read books that are not open in the app", () => {
    expect(nextOpenBook("numbers")?.href).toBe("/book/deuteronomy");
    expect(nextOpenBook("judges")?.href).toBe("/book/ruth");
    expect(nextOpenBook("psalm")?.href).toBe("/book/proverbs");
    expect(nextOpenBook("revelation")).toBeUndefined();
    expect(endOfBookCardData("psalm", "Psalms").title).toBe("You finished Psalms");
  });
});

describe("every book's last scene and last chapter get the card", () => {
  for (const slug of builtBookSlugs()) {
    it(`${slug}`, () => {
      const book = getBookIndex(slug)!;
      const built = builtScenesInStoryOrder(book);
      const last = built[built.length - 1]!;
      const card = endOfBookForScene(last.id);
      expect(card?.slug).toBe(slug);
      expect(sceneNavigation(last.id).next).toBeUndefined();
      for (const scene of scenesInStoryOrder(book)) {
        if (scene.order < last.order) expect(endOfBookForScene(scene.id), scene.id).toBeUndefined();
      }

      const bundled = bundledBookBySlug(slug)!;
      expect(endOfBookForChapter(slug, bundled.lastChapter, bundled.lastChapter)?.slug).toBe(slug);
      expect(endOfBookForChapter(slug, bundled.lastChapter - 1, bundled.lastChapter)).toBeUndefined();
    });
  }

  it("does not put the card on the hidden scenes outside any book", () => {
    expect(endOfBookForScene("shepherds-angels")).toBeUndefined();
    expect(endOfBookForScene("word-was-god")).toBeUndefined();
  });
});

describe("end-of-book card markup and wiring", () => {
  it("renders the title and actions, including Next book, and leaves out Next book on Revelation", () => {
    const luke = renderToStaticMarkup(createElement(EndOfBookCard, { data: endOfBookCardData("luke") }));
    expect(luke).toContain("You finished Luke");
    expect(luke).toContain('href="/book/john"');
    expect(luke).toContain('href="/trivia/luke"');
    expect(luke).toContain('href="/collection"');
    expect(luke).toContain('href="/"');

    // Acts used to be the last open book; since the 66-book release its Next book is Romans.
    const acts = renderToStaticMarkup(createElement(EndOfBookCard, { data: endOfBookCardData("acts") }));
    expect(acts).toContain("You finished Acts");
    expect(acts).toContain('data-testid="end-of-book-next"');
    expect(acts).toContain('href="/book/romans"');
    expect(acts).toContain("Next book: Romans");
    expect(acts).toContain('href="/trivia/acts"');

    // Revelation is the last book of the Bible, so it has no Next book.
    const revelation = renderToStaticMarkup(createElement(EndOfBookCard, { data: endOfBookCardData("revelation") }));
    expect(revelation).toContain("You finished Revelation");
    expect(revelation).not.toContain("end-of-book-next");
    expect(revelation).toContain('href="/trivia/revelation"');
  });

  it("is placed on scene pages and both chapter readers", () => {
    expect(src("src/app/scene/[id]/page.tsx")).toContain("endOfBookForScene(id)");
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).toContain("<EndOfBookCard");
    expect(src("src/app/read/[slug]/[chapter]/page.tsx")).toContain("<EndOfBookCard");
  });

  it("uses the display font, 44px+ tap targets and clears the phone bottom bar", () => {
    const css = src("src/app/end-of-book.css");
    expect(css).toContain("var(--font-emmaus-display)");
    expect(css).toMatch(/\.end-of-book-actions \.hub-btn \{[\s\S]*?min-height:\s*48px/);
    expect(src("src/app/friday-fixes.css")).toMatch(/\.scene-page \{ padding-bottom: calc\(132px/);
    expect(src("src/app/friday-fixes.css")).toMatch(/\.chapter-page \{ padding-bottom: calc\(150px/);
  });
});
