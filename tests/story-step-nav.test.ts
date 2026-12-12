import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("shared previous / next / back navigation", () => {
  it("puts Previous and Next on one row and the Back link below, via one component", () => {
    const nav = src("src/components/StoryStepNav.tsx");
    const scene = src("src/components/book/ScenePinNav.tsx");
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    const css = src("src/app/globals.css");
    expect(scene).toContain("StoryStepNav");
    expect(chapter).toContain("StoryStepNav");
    expect(chapter).toContain("<BackButton href={back.href} label={back.label} />");
    expect(nav).toContain("story-step-row");
    expect(nav).toContain("story-step-prev");
    expect(nav).toContain("story-step-next");
    expect(nav).not.toContain("finishedLabel");
    expect(nav).not.toContain("ChapterNavNote");
    expect(nav).toContain("story-step-back");
    expect(nav).toContain("is-single");
    expect(nav).not.toContain("is-empty");
    expect(nav.indexOf("story-step-row")).toBeLessThan(nav.indexOf("story-step-back"));
    expect(css).toMatch(/\.story-step-row \{[\s\S]*?grid-template-columns:\s*1fr 1fr/);
    expect(css).toMatch(/\.story-step-btn \{[\s\S]*?min-height:\s*44px/);
    expect(css).toMatch(/\.story-step-back \{[\s\S]*?min-height:\s*44px/);
    expect(src("src/app/friday-fixes.css")).toMatch(/\.story-step-row\.is-single/);
    expect(css).toMatch(/\.story-step-back \{[\s\S]*?font-size:\s*0\.88rem/);
  });

  it("keeps prev and next pills the same height and parks both arrows in the same centered top row", () => {
    const nav = src("src/components/StoryStepNav.tsx");
    const css = src("src/app/globals.css");
    const fixes = src("src/app/friday-fixes.css");
    expect(nav).toContain("story-step-arrow");
    expect(nav).toContain("story-step-label");
    expect(nav).toMatch(/story-step-prev[\s\S]*?story-step-arrow[\s\S]*?story-step-label/);
    expect(nav).toMatch(/story-step-next[\s\S]*?story-step-arrow[\s\S]*?story-step-label/);
    expect(css).toMatch(/\.story-step-row \{[\s\S]*?align-items:\s*stretch/);
    expect(css).toMatch(/\.story-step-btn \{[\s\S]*?grid-template-rows:\s*auto auto 1fr/);
    expect(css).toMatch(/\.story-step-btn \{[\s\S]*?min-height:\s*44px/);
    expect(css).toMatch(/\.story-step-btn \{[\s\S]*?height:\s*100%/);
    expect(css).toMatch(/\.story-step-arrow \{[\s\S]*?grid-row:\s*1/);
    expect(css).toMatch(/\.story-step-label \{[\s\S]*?grid-row:\s*3/);
    expect(css).not.toMatch(/\.story-step-label \{[\s\S]*?text-overflow:\s*ellipsis/);
    expect(css).toMatch(/\.story-step-forward \{[\s\S]*?align-items:\s*stretch/);
    expect(css).toMatch(/\.story-step-forward \{[\s\S]*?justify-content:\s*stretch/);
    expect(css).toMatch(/\.story-step-forward \.story-step-btn \{[^}]*height:\s*100%/);
    expect(fixes).toMatch(/\.story-step-row \{[^}]*align-items:\s*stretch/);
    expect(fixes).toMatch(/\.story-step-forward \{[^}]*align-items:\s*stretch[^}]*justify-content:\s*stretch/);
    expect(fixes).not.toContain(".story-step-forward { justify-content: flex-end; }");
  });

  it("adds a Previous/Next eyebrow under the arrow and uses it in the accessible name", () => {
    const nav = src("src/components/StoryStepNav.tsx");
    const css = src("src/app/globals.css");
    expect(nav).toContain("story-step-eyebrow");
    expect(nav).toMatch(/story-step-arrow[\s\S]*?story-step-eyebrow[\s\S]*?story-step-label/);
    expect(nav).toContain("Previous");
    expect(nav).toContain("Next");
    expect(nav).toContain("aria-label={`Previous, ${prev.label}`}");
    expect(nav).toContain("aria-label={`Next, ${next.label}`}");
    expect(nav).toMatch(/story-step-arrow" aria-hidden="true"/);
    expect(css).toMatch(/\.story-step-eyebrow \{[\s\S]*?grid-row:\s*2/);
    expect(css).toMatch(/\.story-step-eyebrow \{[\s\S]*?text-transform:\s*uppercase/);
    expect(css).toMatch(/\.story-step-eyebrow \{[\s\S]*?letter-spacing:\s*0\.08em/);
    expect(css).toMatch(/\.story-step-eyebrow \{[\s\S]*?color:\s*var\(--muted/);
    expect(css).toMatch(/\.story-step-btn \{[\s\S]*?grid-template-rows:\s*auto auto 1fr/);
    expect(css).toMatch(/\.story-step-btn \{[\s\S]*?min-height:\s*44px/);
    expect(css).not.toMatch(/\.story-step-label \{[\s\S]*?text-overflow:\s*ellipsis/);
  });
});
