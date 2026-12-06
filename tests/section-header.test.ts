import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("shared SectionHeader", () => {
  it("defines one heading component with eyebrow, display-serif title, and optional subtitle", () => {
    const component = src("src/components/SectionHeader.tsx");
    expect(component).toContain("export function SectionHeader");
    expect(component).toContain("eyebrow");
    expect(component).toContain("subtitle");
    expect(component).toContain('variant === "brand"');
    expect(component).toContain("section-header-title");
  });

  it("uses the shared header on the main navigation sections and other top-level pages", () => {
    const files = [
      "src/app/book/[slug]/page.tsx",
      "src/components/collection/CollectionHero.tsx",
      "src/components/timeline/BibleTimelineView.tsx",
      "src/components/plans/PlanList.tsx",
      "src/app/quizzes/page.tsx",
      "src/app/book/[slug]/[chapter]/page.tsx",
      "src/app/scene/[id]/page.tsx",
    ];
    for (const file of files) {
      expect(src(file), file).toContain("SectionHeader");
    }
  });

  it("styles page titles with the display serif and a consistent teal eyebrow", () => {
    const css = src("src/app/globals.css");
    expect(css).toMatch(
      /\.section-header-title \{[\s\S]*?font-family: var\(--font-emmaus-display\)/,
    );
    expect(css).toMatch(/\.section-header-title \{[\s\S]*?font-size: clamp\(2rem/);
    expect(css).toMatch(/\.section-header-eyebrow \{[\s\S]*?color: var\(--accent2\)/);
    expect(css).toMatch(/\.section-header-eyebrow \{[\s\S]*?text-transform: uppercase/);
    expect(css).toMatch(/\.section-header-subtitle \{[\s\S]*?font-style: italic/);
  });

  it("keeps the brand variant in the component, but Home no longer repeats the wordmark in a hero", () => {
    const home = src("src/app/page.tsx");
    const css = src("src/app/globals.css");
    expect(home).not.toContain("SectionHeader");
    expect(home).not.toContain('variant="brand"');
    expect(src("src/components/SectionHeader.tsx")).toContain('variant === "brand"');
    expect(css).toMatch(
      /\.section-header\.is-brand \.hero-brand \{[\s\S]*?font-size: clamp\(52px, 14vw, 96px\)/,
    );
  });

  it("promotes the book name to the h1 and keeps only the testament pill as the eyebrow", () => {
    const page = src("src/app/book/[slug]/page.tsx");
    expect(page).toContain("title={book.name}");
    expect(page).toContain("subtitle={book.subtitle}");
    expect(page).toContain('<span className="pill">{intro.testament}</span>');
    expect(page).not.toMatch(/eyebrow=\{\([\s\S]*?<span>\{book\.name\}<\/span>/);
    expect(page).not.toContain("title={book.subtitle ?? book.name}");
    const css = src("src/app/globals.css");
    expect(css).toMatch(/\.section-header-title \{[\s\S]*?color: var\(--text-reading/);
    expect(css).toMatch(/\.section-header-title \{[\s\S]*?font-size: clamp\(2rem/);
    expect(css).toMatch(/\.hub-section h2 \{[\s\S]*?font-size: clamp\(1\.45rem/);
  });
});
