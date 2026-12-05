import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => readFileSync(path.join(root, rel), "utf8");

describe("home palette reset", () => {
  it("resets data-palette to clay when a page SetPalette unmounts", () => {
    const src = read("src/components/SetPalette.tsx");
    expect(src).toMatch(/return \(\) => \{\s*applyPalette\(DEFAULT_PALETTE\);\s*\};/);
  });

  it("sets Clay on Home and the book palette on chapter readers", () => {
    expect(read("src/app/page.tsx")).toContain("<SetPalette palette={DEFAULT_PALETTE} />");
    expect(read("src/app/book/[slug]/[chapter]/page.tsx")).toContain(
      "<SetPalette palette={paletteForBookSlug(book.slug)} />",
    );
    expect(read("src/app/read/[slug]/[chapter]/page.tsx")).toContain(
      "<SetPalette palette={paletteForBookSlug(book.slug)} />",
    );
  });

  it("retints hardcoded home dashboard stats under the Night Sky palette", () => {
    const css = read("src/app/globals.css");
    expect(css).toContain('html[data-palette="night"] .dash-stat-value { color: #e0b080; }');
    expect(css).toContain(
      'html[data-palette="night"] .dash-stat:nth-child(2) .dash-stat-value { color: #9dc0be; }',
    );
    expect(css).toContain(
      'html[data-palette="night"] .dash-stat:nth-child(3) .dash-stat-value { color: #c9a24a; }',
    );
  });
});
