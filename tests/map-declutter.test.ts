import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PIN_HIT_RADIUS, PIN_MIN_DISTANCE, placeCenteredBoxes, placeLabels, shortMapLabel, shortRegionLabel, spreadPins, spreadPinsFully } from "@/lib/mapDeclutter";

const src = (p: string) => readFileSync(p, "utf8");

describe("map declutter", () => {
  it("leaves well-separated pins alone", () => {
    expect(spreadPins([{ x: 0, y: 0 }, { x: 100, y: 0 }])).toEqual([[0, 0], [0, 0]]);
  });

  it("spreads stacked pins so every pair is at least the minimum distance apart", () => {
    const pts = [{ x: 50, y: 50 }, { x: 52, y: 51 }, { x: 50, y: 50 }];
    const off = spreadPins(pts);
    const final = pts.map((p, i) => ({ x: p.x + off[i][0], y: p.y + off[i][1] }));
    for (let i = 0; i < final.length; i++)
      for (let j = i + 1; j < final.length; j++)
        expect(Math.hypot(final[i].x - final[j].x, final[i].y - final[j].y)).toBeGreaterThanOrEqual(PIN_MIN_DISTANCE - 2);
  });

  it("keeps spreading until neighbors of a spread cluster are clear too", () => {
    const pts = [{ x: 50, y: 50 }, { x: 51, y: 50 }, { x: 50, y: 51 }, { x: 70, y: 50 }, { x: 50, y: 72 }];
    const off = spreadPinsFully(pts);
    const final = pts.map((p, i) => ({ x: p.x + off[i][0], y: p.y + off[i][1] }));
    for (let i = 0; i < final.length; i++)
      for (let j = i + 1; j < final.length; j++)
        expect(Math.hypot(final[i].x - final[j].x, final[i].y - final[j].y)).toBeGreaterThanOrEqual(PIN_MIN_DISTANCE - 2);
  });

  it("converges on dense random clusters", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let trial = 0; trial < 50; trial++) {
      const pts = Array.from({ length: 4 + (trial % 8) }, () => ({ x: 100 + rand() * 40, y: 100 + rand() * 40 }));
      const off = spreadPinsFully(pts);
      const final = pts.map((p, i) => ({ x: p.x + off[i][0], y: p.y + off[i][1] }));
      let min = Infinity;
      for (let i = 0; i < final.length; i++)
        for (let j = i + 1; j < final.length; j++) min = Math.min(min, Math.hypot(final[i].x - final[j].x, final[i].y - final[j].y));
      expect(min).toBeGreaterThanOrEqual(PIN_MIN_DISTANCE - 2);
    }
  });

  it("keeps labels inside the map frame and hides one with nowhere to go", () => {
    const out = placeLabels([{ x: 10, y: 100 }], [{ width: 80, height: 18 }], undefined, { width: 300, height: 200 });
    expect(out[0]).not.toBeNull();
    const [dx] = out[0]!;
    expect(10 + dx - 40).toBeGreaterThanOrEqual(2);
    const none = placeLabels([{ x: 5, y: 5 }], [{ width: 400, height: 18 }], undefined, { width: 100, height: 100 });
    expect(none[0]).toBeNull();
  });

  it("moves a label that would cover a neighbor's label", () => {
    const pins = [{ x: 100, y: 100 }, { x: 130, y: 100 }];
    const boxes = [{ width: 60, height: 18 }, { width: 60, height: 18 }];
    const [a, b] = placeLabels(pins, boxes);
    expect(a).toEqual([0, 10]);
    expect(b).not.toEqual([0, 10]);
  });

  it("close-up maps fit tightly; region overviews keep their framing", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain("MAP_TIGHT_PADDING");
    expect(canvas).toContain("MAP_TIGHT_MAX_ZOOM");
    expect(canvas).toContain("spreadPinsFully");
    expect(src("src/components/book/GlanceOverlay.tsx")).toContain('fit="tight"');
    expect(src("src/components/book/JourneyOverviewMap.tsx")).toContain('fit={showingCloseUp ? "tight" : "default"}');
  });
});

describe("short on-map labels", () => {
  it("drops site-type parentheses and keeps the everyday name", () => {
    expect(shortMapLabel("Ai (traditional site)")).toBe("Ai");
    expect(shortMapLabel("Sodom (approximate site)")).toBe("Sodom");
    expect(shortMapLabel("On (Heliopolis, traditional site)")).toBe("On");
    expect(shortMapLabel("Beer-lahai-roi (approximate site)")).toBe("Beer-lahai-roi");
    expect(shortMapLabel("Mizpah (Gilead)")).toBe("Mizpah (Gilead)");
    expect(shortMapLabel("Peniel / Jabbok")).toBe("Peniel / Jabbok");
  });

  it("shortens a long slash name and a country pin that duplicates a region chip", () => {
    expect(shortMapLabel("Bethlehem / Ephrath")).toBe("Bethlehem");
    expect(shortMapLabel("Salem / Moriah (traditional site)")).toBe("Salem / Moriah");
    expect(shortMapLabel("Hebron / Mamre")).toBe("Hebron / Mamre");
    expect(shortMapLabel("Egypt (Memphis)")).toBe("Memphis");
    expect(shortMapLabel("Canaan (Bethel, Hebron, Beersheba)")).toBe("Bethel, Hebron, Beersheba");
  });

  it("shortens the Hill Country region chip but leaves Egypt as Egypt", () => {
    expect(shortRegionLabel("Hill Country of Canaan")).toBe("Hill Country");
    expect(shortRegionLabel("Egypt")).toBe("Egypt");
  });
});

describe("label and chip collision layout", () => {
  it("moves a label off an obstacle such as a region chip", () => {
    const pins = [{ x: 100, y: 100 }];
    const boxes = [{ width: 60, height: 18 }];
    const defaultOffset = placeLabels(pins, boxes);
    expect(defaultOffset[0]).toEqual([0, 10]);
    const blocked = placeLabels(pins, boxes, undefined, undefined, [{ left: 70, top: 108, right: 130, bottom: 130 }]);
    expect(blocked[0]).not.toEqual([0, 10]);
    expect(blocked[0]).not.toBeNull();
  });

  it("nudges a centered region chip off a pin and keeps it visible", () => {
    const offsets = placeCenteredBoxes(
      [{ x: 80, y: 80 }],
      [{ width: 90, height: 28 }],
      [{ left: 70, top: 70, right: 90, bottom: 90 }],
      { width: 300, height: 200 },
    );
    expect(offsets[0]).not.toEqual([0, 0]);
    const [dx, dy] = offsets[0];
    expect(80 + dx - 45).toBeGreaterThanOrEqual(2);
    expect(80 + dx + 45).toBeLessThanOrEqual(298);
  });

  it("keeps a region chip outside the 44px pin tap target, as on the Ancient Near East map", () => {
    expect(PIN_HIT_RADIUS).toBe(22);
    // Canaan pin with the Hill Country chip sitting just below-right, like the live overview at ~390px.
    const pin = { x: 160, y: 170 };
    const pinHit = {
      left: pin.x - PIN_HIT_RADIUS,
      top: pin.y - PIN_HIT_RADIUS,
      right: pin.x + PIN_HIT_RADIUS,
      bottom: pin.y + PIN_HIT_RADIUS,
    };
    const center = { x: 186, y: 209 };
    const box = { width: 88, height: 44 };
    const [dx, dy] = placeCenteredBoxes([center], [box], [pinHit], { width: 350, height: 280 })[0];
    const chip = {
      left: center.x + dx - box.width / 2,
      top: center.y + dy - box.height / 2,
      right: center.x + dx + box.width / 2,
      bottom: center.y + dy + box.height / 2,
    };
    const overlaps = chip.left < pinHit.right + 4 && pinHit.left < chip.right + 4 && chip.top < pinHit.bottom + 4 && pinHit.top < chip.bottom + 4;
    expect(overlaps).toBe(false);
    expect(dx !== 0 || dy !== 0).toBe(true);
  });

  it("places every short Canaan close-up label in a phone-sized frame", () => {
    const names = [
      "Dothan",
      "Mizpah (Gilead)",
      "Shechem",
      "Peniel / Jabbok",
      "Bethel",
      "Ai",
      "Salem / Moriah",
      "Bethlehem",
      "Adullam",
      "Hebron / Mamre",
      "Dead Sea",
      "Gerar",
      "Beersheba",
      "Sodom",
      "Zoar",
      "Beer-lahai-roi",
    ].map(shortMapLabel);
    // Approximate 12px nowrap widths; slightly generous so the test tracks layout, not font metrics.
    const widthOf = (n: string) => Math.max(36, Math.round(n.length * 7.2 + 12));
    // Rough phone close-up layout (north at the top) inside a 308x280 canvas.
    const pins = [
      { x: 150, y: 28 },
      { x: 230, y: 40 },
      { x: 150, y: 70 },
      { x: 220, y: 80 },
      { x: 145, y: 110 },
      { x: 175, y: 112 },
      { x: 148, y: 140 },
      { x: 150, y: 158 },
      { x: 130, y: 175 },
      { x: 145, y: 190 },
      { x: 200, y: 200 },
      { x: 90, y: 230 },
      { x: 130, y: 240 },
      { x: 185, y: 230 },
      { x: 200, y: 245 },
      { x: 100, y: 255 },
    ];
    const boxes = names.map((n) => ({ width: widthOf(n), height: 18 }));
    const out = placeLabels(pins, boxes, undefined, { width: 308, height: 280 });
    expect(out.every((offset) => offset !== null)).toBe(true);
  });
});

describe("map canvas wiring", () => {
  it("uses short labels, thins basemap names, and declutters region chips", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain("shortMapLabel");
    expect(canvas).toContain("shortRegionLabel");
    expect(canvas).toContain("placeCenteredBoxes");
    expect(canvas).toContain("PIN_HIT_RADIUS");
    expect(canvas).toContain("MAP_REGION_PADDING");
    expect(canvas).toContain("MAP_ROUTE_PADDING");
    expect(canvas).toContain("regionPaddingForSize");
    expect(canvas).toContain("thinBasemapLabels");
    expect(canvas).not.toMatch(/if \(!tight && !hasRegions\) return/);
    expect(canvas).toContain("always-on pin labels");
    expect(canvas).toContain("controlObstacles");
    expect(canvas).toContain("CLOSEUP_BASEMAP_LABEL");
    expect(canvas).toContain("label_country_3");
    expect(src("src/app/globals.css")).toMatch(/\.map-label[^}]*white-space:\s*nowrap/);
  });
});
