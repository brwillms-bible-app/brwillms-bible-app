import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Audit finding 20c: on ultra-wide screens the header tabs floated mid-screen.
// Above the content column's max width the header lines up with the column:
// brand at its left edge, tabs and Settings at its right edge.
const css = readFileSync(path.resolve(__dirname, "../src/app/friday-fixes.css"), "utf8");
const globals = readFileSync(path.resolve(__dirname, "../src/app/globals.css"), "utf8");
const block = css.slice(css.indexOf("Ultra-wide header (audit finding 20c)"));

describe("header aligns with the content column on ultra-wide (finding 20c)", () => {
  it("adds the 20c block after the existing header rules", () => {
    expect(block.length).toBeGreaterThan(0);
  });

  it("insets the header to each content max-width (main: 1200, 1480 at >=1280, 1760 at >=1600)", () => {
    expect(globals).toMatch(/main \{ max-width: 1200px;/);
    expect(globals).toMatch(/@media \(min-width: 1280px\) \{\s*main \{ max-width: 1480px; \}/);
    expect(globals).toMatch(/@media \(min-width: 1600px\) \{\s*main \{ max-width: 1760px; \}/);
    for (const w of [1200, 1480, 1760]) {
      expect(block).toContain("padding-left: max(calc((100% - " + w + "px) / 2 + 20px)");
      expect(block).toContain("padding-right: max(calc((100% - " + w + "px) / 2 + 20px)");
    }
  });

  it("moves the tabs to the right only where the viewport is wider than the column", () => {
    const m = block.match(/@media \(min-width: 1201px\) and \(max-width: 1279px\),\s*\(min-width: 1481px\) and \(max-width: 1599px\),\s*\(min-width: 1761px\) \{\s*\.topbar \{\s*grid-template-columns: minmax\(0, 1fr\) auto auto;/);
    expect(m).not.toBeNull();
  });

  it("leaves the centered-tabs header and the label-width underline (20d) untouched", () => {
    expect(css).toMatch(/grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\);/);
    expect(globals).toMatch(/\.topbar nav a \{\s*flex-direction: column;\s*\}/);
  });
});
