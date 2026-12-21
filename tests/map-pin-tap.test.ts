import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { mapClickIsTap, startMapTapGesture, trackMapTapGesture } from "@/lib/mapPinTap";

const src = (p: string) => fs.readFileSync(path.resolve(__dirname, "..", p), "utf8");

describe("map pin tap detection", () => {
  it("accepts a trusted tap that does not move", () => {
    const g = startMapTapGesture(100, 200, 0, 500);
    trackMapTapGesture(g, 102, 203);
    expect(mapClickIsTap({ isTrusted: true, detail: 1, gesture: g, scrollX: 0, scrollY: 500 })).toBe(true);
  });

  it("rejects a click dispatched by code", () => {
    expect(mapClickIsTap({ isTrusted: false, detail: 0, gesture: null, scrollX: 0, scrollY: 0 })).toBe(false);
  });

  it("still lets the app open a pin on purpose (Book at a Glance focus)", () => {
    expect(mapClickIsTap({ isTrusted: false, detail: 0, gesture: null, scrollX: 0, scrollY: 0, allowProgrammatic: true })).toBe(true);
  });

  it("accepts keyboard activation (Enter or Space)", () => {
    expect(mapClickIsTap({ isTrusted: true, detail: 0, gesture: null, scrollX: 0, scrollY: 0 })).toBe(true);
  });

  it("rejects a swipe that starts on a pin or pill", () => {
    const g = startMapTapGesture(100, 400, 0, 500);
    trackMapTapGesture(g, 101, 340);
    expect(mapClickIsTap({ isTrusted: true, detail: 1, gesture: g, scrollX: 0, scrollY: 560 })).toBe(false);
  });

  it("rejects a click when the page scrolled between press and release", () => {
    const g = startMapTapGesture(100, 400, 0, 500);
    expect(mapClickIsTap({ isTrusted: true, detail: 1, gesture: g, scrollX: 0, scrollY: 540 })).toBe(false);
  });

  it("rejects a gesture the browser cancelled, such as a scroll taking over", () => {
    const g = startMapTapGesture(100, 400, 0, 500);
    g.moved = true;
    expect(mapClickIsTap({ isTrusted: true, detail: 1, gesture: g, scrollX: 0, scrollY: 500 })).toBe(false);
  });
});

describe("map pin info stays closed until tapped", () => {
  const canvas = src("src/components/MapCanvas.tsx");
  it("never opens a popup while placing pins", () => {
    // Popups are only attached to markers; nothing adds one on load except the explicit openPlace focus.
    expect(canvas).toContain("if (popup) marker.setPopup(popup)");
    expect(canvas).not.toMatch(/setPopup\(popup\)[\s\S]{0,80}togglePopup/);
  });
  it("opens a pin on load only when openPlace names it", () => {
    expect(canvas).toContain("if (openPlace && !openedMarker && p.name === openPlace)");
  });
  it("ignores pin and pill clicks that are not real taps", () => {
    expect(canvas).toContain("watchTap(el)");
    expect(canvas).toContain("watchTap(pill)");
    expect(canvas).toContain("if (!clickIsTap(pill, event)) return;");
    expect(canvas).toContain("if (clickIsTap(el, event)) return;");
  });
  it("opens the pill's card directly instead of forwarding a synthetic click to the pin", () => {
    expect(canvas).not.toContain("el.click();\n          });");
    // Map standard (Dec 20, 2026): a pill tap selects the place and shows its details below the map.
    expect(canvas).toContain("choosePlaceRef.current(p.name);");
  });
  it("closes every other pin's card when one opens", () => {
    expect(canvas).toMatch(/if \(!selected\) \{\s*const other = item\.marker\.getPopup\(\);\s*if \(other\?\.isOpen\(\)\) other\.remove\(\);/);
  });
});

describe("Book at a Glance Where sheet opens with pin cards closed", () => {
  const overlay = src("src/components/book/GlanceOverlay.tsx");
  const canvas = src("src/components/MapCanvas.tsx");
  it("never asks MapCanvas to auto-open a pin card on entry", () => {
    expect(overlay).not.toMatch(/openPlace=/);
    expect(overlay).toContain("openPlaces={focusNames}");
  });
  it("still frames a single framing-only focus without opening its card", () => {
    expect(canvas).toContain("const singleFrameOnly = focusPoints.length === 1 && !openPlace;");
    expect(canvas).toContain("if (focusPoints.length !== 1 || singleFrameOnly) {");
    // Only openPlace may mark a pin to be opened on load.
    expect(canvas).toContain("if (openPlace && !openedMarker && p.name === openPlace)");
    expect(canvas).not.toMatch(/openPlaces[^\n]*openedMarker\s*=/);
  });
});
