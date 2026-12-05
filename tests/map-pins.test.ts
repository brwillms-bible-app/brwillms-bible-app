import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "..");
const css = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
const canvas = readFileSync(path.join(root, "src/components/MapCanvas.tsx"), "utf8");

describe("map pin hit targets", () => {
  it("gives every pin a 44px hit area while the visible dot stays 16px", () => {
    expect(css).toMatch(/\.map-pin\s*\{[^}]*width:\s*44px/);
    expect(css).toMatch(/\.map-pin\s*\{[^}]*height:\s*44px/);
    expect(css).toMatch(/\.map-pin::after\s*\{[^}]*width:\s*16px/);
    expect(css).toMatch(/\.map-pin::after\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.map-place-pill \.map-label[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.map-place-pill, \.map-region\s*\{[^}]*min-width:\s*44px/);
  });

  it("keeps existing map behavior hooks and raises the active pin above labels", () => {
    expect(canvas).toMatch(/cooperativeGestures:\s*true/);
    expect(canvas).toMatch(/NavigationControl/);
    expect(canvas).toMatch(/fitBounds/);
    expect(canvas).toMatch(/map-label/);
    expect(canvas).toMatch(/pointerdown/);
    expect(canvas).toMatch(/mouseenter/);
    expect(canvas).toMatch(/map-place-pill/);
    expect(canvas).toContain("mergeRegionsIntoPlaces");
  });
});

describe("map attribution and camera padding", () => {
  it("uses a compact attribution control in the bottom-right and keeps it in the tree", () => {
    expect(canvas).toMatch(/attributionControl:\s*false/);
    expect(canvas).toMatch(/AttributionControl\(\{\s*compact:\s*true\s*\}\)/);
    expect(canvas).toMatch(/"bottom-right"/);
    expect(canvas).toMatch(/maplibregl-compact/);
    expect(css).toMatch(/maplibregl-ctrl-attrib/);
  });

  it("pads fitBounds so pins stay out of the attribution corner", () => {
    expect(canvas).toMatch(/MAP_CAMERA_PADDING/);
    expect(canvas).toMatch(/bottom:\s*80/);
    expect(canvas).toMatch(/right:\s*80/);
    expect(canvas).toMatch(/fitBounds/);
  });
});

describe("map popup stacking and region labels", () => {
  it("keeps place popups above pins, labels, and attribution", () => {
    expect(css).toMatch(/\.map-popup-layer \.maplibregl-popup\s*\{[^}]*z-index:\s*30/);
    expect(css).toMatch(/\.map-canvas \.maplibregl-popup\s*\{[^}]*z-index:\s*30/);
    expect(canvas).toMatch(/MAP_POPUP_Z_INDEX = 30/);
    expect(canvas).toMatch(/MAP_PIN_Z_MAX = 8/);
    expect(canvas).toMatch(/Math\.min\(pinZ \+ 1, MAP_PIN_Z_MAX\)/);
  });

  it("clips markers to the map frame and hosts popups in an unclipped sibling layer", () => {
    expect(css).toMatch(/\.map-canvas\s*\{[^}]*overflow:\s*hidden/);
    expect(css).not.toMatch(/\.map-canvas(?:\.maplibregl-map)?\s*\{[^}]*overflow:\s*visible/);
    expect(css).toMatch(/\.map-popup-layer\s*\{[^}]*overflow:\s*visible/);
    expect(canvas).toContain('className="map-frame"');
    expect(canvas).toContain('className="map-popup-layer"');
    expect(canvas).toContain('className = "map-marker"');
    expect(canvas).toMatch(/Marker\(\{ element: pin/);
    expect(canvas).toMatch(/Marker\(\{ element: label/);
    expect(canvas).toContain('pill.className = "map-place-pill"');
    expect(canvas).toContain("popupHost.appendChild(node)");
    const markerRule = css.match(/\.map-marker\s*\{([^}]*)\}/);
    expect(markerRule).toBeTruthy();
    expect(markerRule![1]).not.toMatch(/\b(?:position|transform)\s*:/);
    expect(css).toMatch(/\.map-pin\s*\{[^}]*position:\s*relative/);
  });

  it("reserves space in pin popups so the close control does not cover the title", () => {
    expect(css).toMatch(/\.maplibregl-popup-content[^{]*\{[^}]*padding-right:\s*36px/);
  });

  it("renders the Hill Country of Canaan as a 44px keyboard-accessible region control", () => {
    expect(css).toMatch(/\.map-place-pill, \.map-region\s*\{[^}]*min-width:\s*44px/);
    expect(css).toMatch(/\.map-place-pill, \.map-region\s*\{[^}]*min-height:\s*44px/);
    expect(canvas).toContain('className = "map-place-pill"');
    expect(canvas).toContain("mergeRegionsIntoPlaces");
    expect(canvas).toContain('el.type = "button"');
    expect(canvas).toContain("onOpenRegion");
    expect(canvas).toContain("Open the close-up map");
  });
});
