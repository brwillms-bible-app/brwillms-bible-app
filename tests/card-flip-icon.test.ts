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
    expect(css).toMatch(/\.trade-card-flip-badge-front,\s*\.trade-card-flip-badge-back\s*\{[^}]*bottom:/);
    expect(css).toMatch(/html\[data-theme="night"\] \.trade-card-flip-badge\s*\{/);
  });
});

describe("flip icon keeps the same corner on the front and the back (Barry, Dec 19, 2026)", () => {
  const css = fs.readFileSync(path.resolve(__dirname, "../src/app/friday-fixes.css"), "utf8");
  const globals = fs.readFileSync(path.resolve(__dirname, "../src/app/globals.css"), "utf8");
  const rule = (source: string, selector: RegExp) => {
    const m = source.match(new RegExp(selector.source + "\\s*\\{([^}]*)\\}"));
    return m ? m[1] : "";
  };

  it("renders both badges with the shared corner classes on every unlocked card type", () => {
    for (const type of ["character", "moment", "promise", "place", "journey"] as const) {
      for (const size of ["small", "full"] as const) {
        const html = render(pick(type), "unlocked", size);
        expect(html).toContain('class="trade-card-flip-badge trade-card-flip-badge-front"');
        expect(html).toContain('class="trade-card-flip-badge trade-card-flip-badge-back"');
      }
    }
  });

  it("anchors the front and back badges to the same bottom-right corner with the same inset", () => {
    const shared = rule(css, /\.trade-card-flip-badge-front,\s*\.trade-card-flip-badge-back/);
    expect(shared).toMatch(/right:\s*9px/);
    expect(shared).toMatch(/bottom:\s*9px/);
    // Neither face pins the badge to the top any more.
    expect(css).not.toMatch(/\.trade-card-flip-badge-back\s*\{[^}]*top:\s*\d/);
    // Phone-sized small cards use the same bottom inset on both faces.
    const phone = css.slice(css.indexOf("@media (max-width: 420px)", css.indexOf(".trade-card-flip-badge {")));
    expect(phone).toMatch(/\.trade-card-small \.trade-card-flip-badge-front,\s*\.trade-card-small \.trade-card-flip-badge-back\s*\{[^}]*bottom:\s*8px/);
  });

  it("keeps the back face overlaid on the front so cards do not stretch and the flip stays crisp", () => {
    expect(rule(globals, /\.trade-card-face/)).toMatch(/position:\s*absolute/);
    expect(rule(globals, /\.trade-card-face/)).toMatch(/backface-visibility:\s*hidden/);
    // No later rule may turn the back face into position: relative (it would stack below the front).
    const overrides = css.match(/(^|\})\s*[^{}]*\.trade-card-back[^{}]*\{[^}]*position:\s*relative[^}]*\}/g) ?? [];
    expect(overrides).toEqual([]);
  });

  it("reserves room on the back so the scene link and details stay clear of the badge", () => {
    expect(css).toMatch(/\.trade-card-back:has\(\.trade-card-flip-badge\)\s*\{[^}]*padding-bottom:/);
  });

  it("still omits both badges on locked and coming-soon silhouettes", () => {
    for (const state of ["locked", "coming-soon"] as const) {
      const html = render(pick("moment"), state);
      expect(html).not.toContain("trade-card-flip-badge");
    }
  });
});
