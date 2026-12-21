/**
 * Leader lines from a moved name pill back to its pin dot (MapCanvas).
 * Geometry is pure; the wiring and CSS are checked against the source.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  CONNECTOR_MIN_GAP,
  PIN_DOT_RADIUS,
  labelConnector,
  nearestPointOnRect,
  pillGap,
} from "@/lib/mapLabelConnectors";

const ROOT = path.resolve(__dirname, "..");

describe("map label connector geometry", () => {
  it("draws a short line for a default pill below the pin, but none when the pill nearly touches the dot", () => {
    // Measured on rendered maps: default placements leave a gap of roughly 42-62px from the dot edge; this one is 48px.
    const pin = { x: 100, y: 100 };
    const pill = { left: 70, top: 156, right: 130, bottom: 182 }; // gap 56
    expect(pillGap(pin, pill)).toBeCloseTo(48, 5);
    // Default placements are still visually separated (the pill sits in a 44px tap box),
    // so they DO get a short line; only a pill that nearly touches the dot is skipped.
    expect(labelConnector(pin, pill)).not.toBeNull();
    const touching = { left: 70, top: 100 + PIN_DOT_RADIUS + 6, right: 130, bottom: 140 };
    expect(pillGap(pin, touching)).toBeLessThanOrEqual(CONNECTOR_MIN_GAP);
    expect(labelConnector(pin, touching)).toBeNull();
  });

  it("connects the Golgotha case: pin above, pill below-left", () => {
    const pin = { x: 46, y: 131 };
    const pill = { left: 13, top: 201.4, right: 79, bottom: 227 };
    const line = labelConnector(pin, pill)!;
    expect(line).not.toBeNull();
    expect(line.x1).toBeCloseTo(46, 1);
    expect(line.x2).toBeCloseTo(46, 1);
    // Starts just outside the dot, ends just above the pill's top edge.
    expect(line.y1).toBeCloseTo(141, 1);
    expect(line.y2).toBeCloseTo(200.4, 1);
  });

  it("ends on the nearest edge when the pill is to the side", () => {
    const pin = { x: 65, y: 238 };
    const pill = { left: 129, top: 228, right: 195, bottom: 254 };
    const line = labelConnector(pin, pill)!;
    expect(line.y1).toBeCloseTo(238, 1);
    expect(line.y2).toBeCloseTo(238, 1);
    expect(line.x1).toBeCloseTo(75, 1);
    expect(line.x2).toBeCloseTo(128, 1);
  });

  it("ends on the nearest corner for a diagonal offset and points straight at the pin", () => {
    const pin = { x: 0, y: 0 };
    const pill = { left: 40, top: 40, right: 90, bottom: 66 };
    const target = nearestPointOnRect(pin, pill);
    expect(target).toEqual({ x: 40, y: 40 });
    const line = labelConnector(pin, pill)!;
    // Collinear with the pin center and the corner.
    const cross = line.x1 * line.y2 - line.y1 * line.x2;
    expect(Math.abs(cross)).toBeLessThan(0.5);
    expect(Math.hypot(line.x1, line.y1)).toBeCloseTo(PIN_DOT_RADIUS + 2, 1);
  });

  it("returns null when the pin center is inside the pill or the rect is degenerate", () => {
    expect(labelConnector({ x: 50, y: 50 }, { left: 20, top: 20, right: 80, bottom: 80 })).toBeNull();
    expect(labelConnector({ x: 0, y: 0 }, { left: 10, top: 10, right: 10, bottom: 30 })).toBeNull();
    expect(labelConnector({ x: NaN, y: 0 }, { left: 10, top: 40, right: 30, bottom: 60 })).toBeNull();
  });

  it("moves with the pin and pill (same geometry after a pan offset)", () => {
    const a = labelConnector({ x: 46, y: 131 }, { left: 13, top: 201.4, right: 79, bottom: 227 })!;
    const b = labelConnector({ x: -34.1, y: 90.9 }, { left: -67.1, top: 161.3, right: -1.1, bottom: 186.9 })!;
    expect(b.x1 - a.x1).toBeCloseTo(-80.1, 1);
    expect(b.y1 - a.y1).toBeCloseTo(-40.1, 1);
    expect(b.x2 - a.x2).toBeCloseTo(-80.1, 1);
    expect(b.y2 - a.y2).toBeCloseTo(-40.1, 1);
  });
});

describe("map label connector wiring", () => {
  const canvas = readFileSync(path.join(ROOT, "src/components/MapCanvas.tsx"), "utf8");
  const css = readFileSync(path.join(ROOT, "src/app/globals.css"), "utf8");

  it("redraws leaders on every map render and after each declutter pass", () => {
    expect(canvas).toContain('m.on("render", updateLeaders)');
    expect(canvas).toMatch(/keepPopupInFrame\(node, open \?\? undefined\);\s*\}\s*updateLeaders\(\);/);
  });

  it("puts the overlay on the map root (the canvas container has no height) below pins and pills", () => {
    expect(canvas).toContain("mapRoot.insertBefore(leaderSvg, markerHost.nextSibling)");
    expect(css).toMatch(/\.map-leader-lines \{[^}]*pointer-events: none/);
  });

  it("removes a leader when its pill is hidden or gone", () => {
    expect(canvas).toContain('getComputedStyle(lab).visibility === "hidden"');
    expect(canvas).toContain("leaderLines.delete(lab)");
  });

  it("styles the leader for light and night themes with a halo", () => {
    expect(css).toMatch(/\.map-leader-halo \{[^}]*stroke: #fbf4e1/);
    expect(css).toMatch(/\.map-leader-core \{[^}]*stroke: #2f6f6a/);
    expect(css).toMatch(/html\[data-theme="night"\] \.map-leader-halo/);
    expect(css).toMatch(/html\[data-theme="night"\] \.map-leader-core/);
  });
});
