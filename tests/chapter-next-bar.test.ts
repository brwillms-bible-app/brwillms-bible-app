import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("chapter reader bottom bar", () => {
  it("sends the Genesis 1 next button to the Genesis 2 chapter reader", () => {
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    expect(chapter).toContain("const prev = n > 1 ? n - 1 : undefined");
    expect(chapter).toContain("const next = n < book.lastChapter ? n + 1 : undefined");
    expect(chapter).toContain("href: `${hub}/${next}`");
    expect(chapter).toContain("label: `${book.name} ${next}`");
    expect(chapter).toContain('const hub = `/book/${book.slug}`');
  });

  it("centers a lone prev or next button instead of leaving an empty column", () => {
    const nav = src("src/components/StoryStepNav.tsx");
    const css = src("src/app/friday-fixes.css");
    expect(nav).toContain('story-step-row${prev && next ? "" : " is-single"}');
    expect(css).toMatch(/\.story-step-row\.is-single \{[\s\S]*?grid-template-columns:\s*1fr/);
    expect(css).toMatch(
      /\.story-step-row\.is-single \.story-step-forward,\s*\n\.story-step-row\.is-single \.story-step-prev \{[\s\S]*?width:\s*100%/,
    );
    expect(css).not.toMatch(/\.story-step-row\.is-single \.story-step-forward \{[\s\S]*?justify-self:\s*end/);
    expect(css).not.toContain("width: min(100%, 20rem)");
  });

  it("says Finished Book n only after the last verse or audio ends, otherwise Next chapter", () => {
    const note = src("src/components/ChapterNavNote.tsx");
    const nav = src("src/components/StoryStepNav.tsx");
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    const read = src("src/app/read/[slug]/[chapter]/page.tsx");
    expect(nav).toContain("<ChapterNavNote finishedLabel={finishedLabel} />");
    expect(chapter).toContain("finishedChapterLabel(book.name, n)");
    expect(read).toContain("finishedChapterLabel");
    expect(note).toContain('NEXT_CHAPTER_NOTE = "Next chapter"');
    expect(note).toContain("PLAN_PASSAGE_ENDED_EVENT");
    expect(note).toContain("LAST_VERSE_SELECTOR");
    expect(note).toContain("scrollerAtEnd");
    expect(note).toContain("isNarrationPlaying");
    expect(note).toContain('data-testid="finished-chapter"');
    expect(note).toContain("finished ? finishedLabel : NEXT_CHAPTER_NOTE");
    expect(note).toContain('data-chapter-complete={finished ? "true" : "false"}');
  });

  it("pads the chapter page by the fixed bar height plus the safe-area inset", () => {
    const css = src("src/app/friday-fixes.css");
    expect(css).toMatch(
      /\.chapter-page \{ padding-bottom: calc\(150px \+ env\(safe-area-inset-bottom, 0px\)\); \}/,
    );
    expect(css).toMatch(/\.chapter-page \.story-step-nav \{[\s\S]*?position:\s*fixed/);
    expect(css).toMatch(
      /\.chapter-page \.story-step-nav \{[\s\S]*?padding:\s*8px 12px calc\(8px \+ env\(safe-area-inset-bottom, 0px\)\)/,
    );
  });
});
