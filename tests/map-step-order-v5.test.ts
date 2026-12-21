import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { edgeColumnLabels, MIN_COLUMN_GAP, visualStepOrder } from "../src/components/MapCanvas";

const canvas = readFileSync("src/components/MapCanvas.tsx", "utf8");
const css = readFileSync("src/app/globals.css", "utf8");

describe("Maps standard v5: left-then-right visual stepping order", () => {
  it("steps down the left column top-to-bottom, then down the right column top-to-bottom", () => {
    const pills = [
      { name: "R2", x: 270, y: 120 },
      { name: "L3", x: 30, y: 200 },
      { name: "R1", x: 265, y: 80 },
      { name: "L1", x: 35, y: 20 },
      { name: "L2", x: 28, y: 110 },
      { name: "R3", x: 272, y: 240 },
    ];
    expect(visualStepOrder(pills, 308)).toEqual(["L1", "L2", "L3", "R1", "R2", "R3"]);
  });

  it("uses the same left-half / right-half rule on wide maps, breaking y ties by x", () => {
    const pills = [
      { name: "right-low", x: 700, y: 200 },
      { name: "left-b", x: 300, y: 90 },
      { name: "right-high", x: 500, y: 40 },
      { name: "left-a", x: 120, y: 90 },
      { name: "center-right", x: 441, y: 150 },
    ];
    expect(visualStepOrder(pills, 882)).toEqual(["left-a", "left-b", "right-high", "center-right", "right-low"]);
  });

  it("starts 1 / N at the top-left stop on load and on filter chip changes, and follows the visual order", () => {
    expect(canvas).toContain("visualStepOrder(pillSpots");
    expect(canvas).toContain("const navPlaces = layerPlaces ? orderedNames.filter((n) => layerPlaces.includes(n)) : orderedNames;");
    expect(canvas).toContain("choosePlaceRef.current(pool[0] ?? null);");
    expect(canvas).toContain("index: selectedName ? navPlaces.indexOf(selectedName) : -1");
    expect(canvas).not.toContain("const signature = (signaturePlaces ?? []).find");
  });
});

describe("Maps standard v5: pill breathing room", () => {
  it("spreads edge-column pills evenly with at least the minimum gap", () => {
    const n = 16;
    const pins = Array.from({ length: n }, (_, i) => ({ x: 80 + (i % 5) * 30, y: 200 + (i % 3) * 8 }));
    const boxes = pins.map(() => ({ width: 60, height: 20 }));
    const frame = { width: 308, height: 336 };
    const out = edgeColumnLabels(pins, boxes, frame, []);
    expect(out).not.toBeNull();
    const sides: { top: number; h: number }[][] = [[], []];
    out!.forEach((o, i) => {
      if (!o) return;
      const cx = pins[i].x + o[0];
      sides[cx < frame.width / 2 ? 0 : 1].push({ top: pins[i].y + o[1], h: boxes[i].height });
    });
    expect(sides[0].length).toBe(8);
    expect(sides[1].length).toBe(8);
    for (const side of sides) {
      side.sort((a, b) => a.top - b.top);
      const gaps = side.slice(1).map((p, k) => p.top - (side[k].top + side[k].h));
      for (const g of gaps) expect(g).toBeGreaterThanOrEqual(MIN_COLUMN_GAP - 1);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1.5);
    }
  });

  it("gives the phone map a little more height so columns can breathe", () => {
    expect(css).toContain(".album-map-popup .map-frame { height: 336px !important; }");
  });
});

describe("Maps standard v5: gold active leader line and link arrow", () => {
  it("marks the selected place's leader line gold and draws it above the others", () => {
    expect(canvas).toContain('entry.core.classList.toggle("is-selected-leader", isSel)');
    expect(canvas).toContain("if (isSel) leaderSvg.append(entry.halo, entry.core);");
    expect(css).toMatch(/\.map-leader-core\.is-selected-leader[^{]*\{[^}]*stroke: #d4a017; stroke-width: 3;/);
  });

  it("keeps the trailing arrow with the last word of the scene link", () => {
    expect(canvas).toContain('className="map-place-detail-link-tail"');
    expect(canvas).toContain('{"\\u00A0\\u2192"}');
    expect(css).toContain(".map-place-detail .map-spotlight-link .map-place-detail-link-tail { white-space: nowrap; }");
  });
});
