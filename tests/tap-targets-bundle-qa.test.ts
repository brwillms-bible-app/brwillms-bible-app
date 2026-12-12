import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");

describe("bundle QA tap targets", () => {
  it("View My Album in the scene collection note is a 44px tap target", () => {
    expect(read("src/components/collection/SceneCompletion.tsx")).toMatch(/className="scene-complete-album"[^>]*>View My Album/);
    const css = read("src/app/bundle-qa-fixes.css");
    const rule = css.match(/\.scene-complete \.scene-complete-album \{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toMatch(/min-height:\s*44px/);
    expect(rule).toMatch(/display:\s*inline-flex/);
  });
  it("the key verse link on a book page is at least 24px tall", () => {
    const css = read("src/app/bundle-qa-fixes.css");
    const rule = css.match(/\.landing-verse-link \{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toMatch(/min-height:\s*24px/);
  });
  it("discussion prompt scene links (Ruth scene chips) are at least 24px tall", () => {
    const css = read("src/app/bundle-qa-fixes.css");
    const rule = css.match(/\.discuss-prompt footer a \{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toMatch(/min-height:\s*24px/);
  });
  it("the stylesheet is loaded after the other app styles", () => {
    expect(read("src/app/layout.tsx")).toContain('import "./bundle-qa-fixes.css";');
  });
});
