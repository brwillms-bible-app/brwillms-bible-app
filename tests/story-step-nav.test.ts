import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("shared previous / next / back navigation", () => {
  it("puts Previous and Next on one row and the Back link below, via one component", () => {
    const nav = src("src/components/StoryStepNav.tsx");
    const note = src("src/components/ChapterNavNote.tsx");
    const scene = src("src/components/book/ScenePinNav.tsx");
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    const css = src("src/app/globals.css");
    expect(scene).toContain("StoryStepNav");
    expect(chapter).toContain("StoryStepNav");
    expect(chapter).toContain("<BackButton href={hub} label={book.name} />");
    expect(nav).toContain("story-step-row");
    expect(nav).toContain("story-step-prev");
    expect(nav).toContain("story-step-next");
    expect(nav).toContain("finishedLabel");
    expect(nav).toContain("ChapterNavNote");
    expect(note).toContain("story-step-finished");
    expect(nav).toContain("story-step-back");
    expect(nav).toContain("is-single");
    expect(nav).not.toContain("is-empty");
    expect(nav.indexOf("ChapterNavNote")).toBeLessThan(nav.indexOf("story-step-row"));
    expect(nav.indexOf("story-step-row")).toBeLessThan(nav.indexOf("story-step-back"));
    expect(css).toMatch(/\.story-step-row \{[\s\S]*?grid-template-columns:\s*1fr 1fr/);
    expect(css).toMatch(/\.story-step-btn \{[\s\S]*?min-height:\s*44px/);
    expect(css).toMatch(/\.story-step-back \{[\s\S]*?min-height:\s*44px/);
    expect(src("src/app/friday-fixes.css")).toMatch(/\.story-step-row\.is-single/);
    expect(css).toMatch(/\.story-step-back \{[\s\S]*?font-size:\s*0\.88rem/);
  });
});
