import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("audit finding 15: timeline link context and expand indicator", () => {
  const view = () => src("src/components/timeline/BibleTimelineView.tsx");

  it("puts a short descriptive label before each related link and uses the standard names", () => {
    const page = view();
    expect(page).toContain("See this Timeline in My Album:");
    expect(page).toMatch(/data-testid="timeline-album-link"[^>]*>\s*My Album\s*<\/Link>/);
    expect(page).toContain("Track your reading:");
    expect(page).toMatch(/data-testid="timeline-progress-link"[^>]*>\s*Progress\s*<\/Link>/);
    expect(page).not.toContain("Also in My Album");
    expect(page).not.toContain("Your reading across the Bible");
    // Destinations unchanged.
    expect(page).toContain('href="/collection?tab=explore&view=timeline"');
    expect(page).toContain('href="/progress"');
  });

  it("shows a plus that becomes a minus when an era book row is open, with aria-expanded", () => {
    const page = view();
    expect(page).toContain('aria-expanded={isHere ? "true" : "false"}');
    expect(page).toContain('bible-era-book-expand-closed">+</span>');
    expect(page).toContain('bible-era-book-expand-open">−</span>');
    expect(page).toContain("<TimelineExpandState />");
    const sync = src("src/components/timeline/TimelineExpandState.tsx");
    expect(sync).toContain('"toggle"');
    expect(sync).toContain('setAttribute("aria-expanded"');
  });

  it("styles the related links as 44px tap targets and swaps plus for minus when open", () => {
    const css = src("src/app/timeline-finding15.css");
    expect(css).toMatch(/\.timeline-related-link \.hub-link[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.bible-era-book-expand-open\s*\{\s*display:\s*none/);
    expect(css).toContain(".bible-era-book[open] .bible-era-book-expand-open { display: inline; }");
    expect(css).toContain(".bible-era-book[open] .bible-era-book-expand { transform: none; }");
  });
});
