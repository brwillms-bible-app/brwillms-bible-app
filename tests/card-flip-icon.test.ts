import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TradingCard } from "@/components/collection/TradingCard";
import { allCollectionCards, type CardState, type CollectionCard } from "@/lib/cards";

const cards = allCollectionCards();
const pick = (type: CollectionCard["type"]) => {
  const c = cards.find((x) => x.type === type);
  if (!c) throw new Error(`no ${type} card`);
  return c;
};
const render = (card: CollectionCard, state: CardState, size: "small" | "full" = "small") =>
  renderToStaticMarkup(createElement(TradingCard, { card, state, size }));
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("flip icon on flippable cards", () => {
  for (const type of ["character", "moment", "promise", "place", "journey"] as const) {
    it(`shows a front flip icon and a back flip-back icon on an unlocked ${type} card`, () => {
      const html = render(pick(type), "unlocked");
      expect(count(html, 'data-testid="trade-card-flip-icon-front"')).toBe(1);
      expect(count(html, 'data-testid="trade-card-flip-icon-back"')).toBe(1);
      // Inline SVG, never an emoji, and decorative for screen readers (the button says "Press to flip").
      expect(html).toMatch(/trade-card-flip-badge[^>]*aria-hidden="true"[^>]*>\s*<svg/);
      expect(html).toContain("Press to flip.");
    });
  }

  it("shows the icon on full-size cards (album detail, unlock reveal)", () => {
    const html = render(pick("character"), "unlocked", "full");
    expect(count(html, 'data-testid="trade-card-flip-icon-front"')).toBe(1);
  });

  it("never shows the icon on locked or coming-soon silhouette cards", () => {
    for (const state of ["locked", "coming-soon"] as const) {
      const html = render(pick("character"), state);
      expect(html).not.toContain("trade-card-flip-icon");
    }
  });

  it("styles the badge for light and night themes without covering the portrait", () => {
    const css = fs.readFileSync(path.resolve(__dirname, "../src/app/friday-fixes.css"), "utf8");
    expect(css).toMatch(/\.trade-card-flip-badge\s*\{[^}]*position:\s*absolute/);
    expect(css).toMatch(/\.trade-card-flip-badge\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.trade-card-flip-badge-front\s*\{[^}]*bottom:/);
    expect(css).toMatch(/html\[data-theme="night"\] \.trade-card-flip-badge\s*\{/);
  });
});
