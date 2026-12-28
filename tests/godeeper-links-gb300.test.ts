import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

describe("Go Deeper opens from its title on ultra-wide (Barry, Dec 18, 2026)", () => {
  const src = read("src/components/book/DiscussionPrompts.tsx");
  const css = read("src/app/link-affordance.css");

  it("makes the whole Go Deeper header row one toggle button that holds the title", () => {
    expect(src).toContain('className="discuss-head-toggle"');
    const start = src.indexOf('className="discuss-head-toggle"');
    const button = src.slice(start, src.indexOf("</button>", start));
    expect(button).toContain('<h2 id="hub-discuss-heading">Go Deeper</h2>');
    expect(button).toContain("aria-expanded={open}");
    expect(button).toContain('aria-controls="hub-discuss-body"');
    expect(button).toContain("onClick={toggleOpen}");
    expect(button).toContain('"Hide prompts" : "Show prompts"');
  });

  it("keeps the embedded (accordion) Go Deeper as a plain heading with no nested button", () => {
    expect(src).toMatch(/\) : \(\s*<h2 id="hub-discuss-heading">Go Deeper<\/h2>\s*\)\}/);
  });

  it("scrolls the opened prompts into view when they open below the fold", () => {
    expect(src).toContain("revealOnOpen.current = true");
    expect(src).toContain('document.getElementById("hub-discuss-body")');
    expect(src).toContain("scrollIntoView");
    expect(src).toContain("prefers-reduced-motion: reduce");
  });

  it("styles the header toggle as a full-width clickable row with a chevron, and loads that stylesheet last", () => {
    expect(css).toMatch(/\.discuss-head-toggle \{[^}]*width: 100%/);
    expect(css).toMatch(/\.discuss-head-toggle \{[^}]*cursor: pointer/);
    expect(read("src/components/book/DiscussionPrompts.tsx")).toContain("ExpandMark");
    const layout = read("src/app/layout.tsx");
    expect(layout.indexOf('import "./link-affordance.css"')).toBeGreaterThan(layout.indexOf('import "./bundle-qa-fixes.css"'));
  });
});

describe("List links look like links (Barry, Dec 18, 2026)", () => {
  const css = read("src/app/link-affordance.css");

  it("adds a chevron to chapter rows and scene rows on the book page", () => {
    expect(css).toMatch(/\.landing-chapter-row::after,\s*\.landing-scene-link::after \{/);
  });

  it("adds a chevron only to timeline list rows that are links, never to plain rows", () => {
    expect(css).toContain("a.btl-list-row::after");
    expect(css).not.toMatch(/(^|[^-\w.])\.btl-list-row::after/m);
    expect(css).toMatch(/a\.btl-list-row \{ grid-template-columns: 2\.4em minmax\(0, 1fr\) auto; \}/);
  });

  it("uses the palette accent for the chevrons so Night mode and palette tints apply", () => {
    const chevrons = css.match(/::after \{[^}]*\}/g) ?? [];
    expect(chevrons.length).toBeGreaterThanOrEqual(2);
    for (const rule of chevrons) expect(rule).toContain("var(--accent2)");
    expect(css).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});
