import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("one primary Next", () => {
  const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
  const read = src("src/app/read/[slug]/[chapter]/page.tsx");
  const sceneNav = src("src/components/book/ScenePinNav.tsx");
  const books = src("src/lib/books.ts");
  const css = src("src/app/globals.css");
  const player = src("src/components/ScenePlayer.tsx");
  const chapterAudio = src("src/components/ChapterNarration.tsx");
  const planEnd = src("src/components/plans/PlanReadingEnd.tsx");

  it("keeps scene Next on scenes and chapter Next on chapter pages, with no global mode flag", () => {
    // Default (no explicit href) is still the plain /scene/<id> link; only rail mode passes an href override.
    expect(sceneNav).toContain('href: next.href ?? `/scene/${next.id}`');
    expect(chapter).toContain("href: `${hub}/${next}`");
    expect(chapter).toContain("n < book.lastChapter ? n + 1 : undefined");
    expect(read).toContain("href: `/read/${book.slug}/${next}`");
    expect(read).toContain("n < book.lastChapter ? n + 1 : undefined");
    const mode = [chapter, read, sceneNav, src("src/components/StoryStepNav.tsx")].join("\n");
    expect(mode).not.toMatch(/localStorage|sessionStorage|modeFlag|navMode|chapterMode/);
  });

  it("on a plan day hides the competing Next but leaves Back and Prev", () => {
    expect(planEnd).toContain("keepReadingLabel");
    expect(css).toContain(".scene-page:has([data-testid=\"plan-reading-end\"]) .story-step-next");
    expect(css).toContain(".chapter-page:has([data-testid=\"plan-reading-end\"]) .story-step-next");
    expect(css).toContain(".read-page:has([data-testid=\"plan-reading-end\"]) .story-step-next");
    expect(css).not.toMatch(
      /\[data-testid="chapter-nav"\],\s*\n\.read-page:has\(\[data-testid="plan-reading-end"\]\) \[data-testid="plain-chapter-nav"\] \{\s*display:\s*none/,
    );
  });

  it("drops Next at the end of a book and leaves Back to the book", () => {
    expect(chapter).toContain("n < book.lastChapter ? n + 1 : undefined");
    expect(chapter).toContain("<BackButton href={back.href} label={back.label} />");
    expect(books).toContain("const next = built.find((s) => s.order > current.order)");
  });

  it("does not auto-advance when narration ends", () => {
    const ended = (text: string) => {
      const i = text.indexOf("onEnded");
      return i >= 0 ? text.slice(i, i + 500) : text;
    };
    for (const chunk of [ended(player), ended(chapterAudio), src("src/components/plans/PlanReadingEnd.tsx")]) {
      expect(chunk).not.toMatch(/router\.(push|replace)|location\.(href|assign|replace)|window\.location/);
    }
  });
});
