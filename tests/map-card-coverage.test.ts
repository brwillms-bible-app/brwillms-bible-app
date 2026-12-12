import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { cardCoverage, cardNeedsBetterSide } from "@/lib/mapCardCoverage";

const rect = (left: number, top: number, w: number, h: number) => ({ left, top, right: left + w, bottom: top + h });

describe("map card coverage", () => {
  it("counts a card sitting on the open place's own name pill (the Bethlehem bug at 1280 and 3440)", () => {
    // Values measured on /scene/shepherds-angels at 1280: card 54,394 200x173; Bethlehem pill 113,428 82x44; pin above it.
    const card = rect(54, 394, 200, 173);
    const own = [
      { rect: rect(113, 428, 82, 44), own: true },
      { rect: rect(132, 345, 44, 44), own: true },
    ];
    const c = cardCoverage(card, own);
    expect(c.others).toBe(0);
    expect(c.own).toBeGreaterThan(0);
    expect(cardNeedsBetterSide(c)).toBe(true);
  });
  it("is satisfied when the card is clear of the pin, its own pill and the neighbors", () => {
    const card = rect(54, 120, 200, 173);
    const c = cardCoverage(card, [
      { rect: rect(113, 428, 82, 44), own: true },
      { rect: rect(132, 345, 44, 44), own: true },
      { rect: rect(100, 20, 90, 30), own: false },
    ]);
    expect(c).toEqual({ others: 0, own: 0, score: 0 });
    expect(cardNeedsBetterSide(c)).toBe(false);
  });
  it("still counts neighboring name pills, and weights own coverage more", () => {
    const card = rect(0, 0, 100, 100);
    const c = cardCoverage(card, [
      { rect: rect(10, 10, 20, 20), own: false },
      { rect: rect(50, 50, 20, 20), own: true },
    ]);
    expect(c.others).toBe(400);
    expect(c.own).toBe(400);
    expect(c.score).toBe(400 + 400 * 4);
  });
  it("MapCanvas moves the card whenever its own pin or name is hidden, not only a neighbor's", () => {
    const src = readFileSync("src/components/MapCanvas.tsx", "utf8");
    expect(src).toContain("cardCoverage");
    expect(src).toContain("cardNeedsBetterSide(coverage(node))");
    expect(src).not.toContain("coverage(node).others === 0");
  });
});
