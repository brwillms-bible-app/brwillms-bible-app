import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const canvas = readFileSync("src/components/MapCanvas.tsx", "utf8");
const css = readFileSync("src/app/globals.css", "utf8");

describe("Maps standard v6: Prev / Next bar at the top of the detail card", () => {
  it("renders the nav bar before the place title and details", () => {
    const detail = canvas.slice(canvas.indexOf("function MapPlaceDetail("));
    const selected = detail.slice(detail.indexOf('className="map-place-detail map-spotlight-strip"'));
    const nav = selected.indexOf("{navRow}");
    const body = selected.indexOf('className="map-place-detail-body"');
    const title = selected.indexOf('className="map-spotlight-name"');
    expect(nav).toBeGreaterThan(-1);
    expect(nav).toBeLessThan(body);
    expect(body).toBeLessThan(title);
    expect(selected.match(/\{navRow\}/g)?.length).toBe(1);
  });

  it("renders the nav bar before the prompt when no place is selected", () => {
    const detail = canvas.slice(canvas.indexOf("function MapPlaceDetail("));
    const empty = detail.slice(detail.indexOf("map-place-detail is-empty"), detail.indexOf("const history"));
    expect(empty.indexOf("{navRow}")).toBeLessThan(empty.indexOf("map-place-detail-prompt"));
  });

  it("stacks the card vertically and separates the bar with a bottom divider", () => {
    expect(css).toMatch(/\.map-place-detail\.map-spotlight-strip \{[^}]*flex-direction: column/);
    expect(css).toMatch(/\.map-place-detail \.map-place-detail-nav \{[^}]*border-bottom: 1px solid/);
    expect(css).toContain(".map-place-detail-body { position: relative;");
  });
});
