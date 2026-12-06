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

  it("keeps Home dashboard stats on the page tokens: Night Sky no longer retints the page", () => {
    const css = read("src/app/globals.css");
    // Night Sky is chrome only now, so Home needs no palette-specific page retint. Night mode still does.
    expect(css).not.toMatch(/html\[data-palette="night"\] \.dash-/);
    expect(css).toContain('html[data-theme="night"] .dash-stat-value { color: #e0b080; }');
  });
});
