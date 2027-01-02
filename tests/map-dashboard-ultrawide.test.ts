import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/map-dashboard.css", "utf8");
const layout = readFileSync("src/app/layout.tsx", "utf8");
const hub = readFileSync("src/components/book/JourneyOverviewMap.tsx", "utf8");
const panel = readFileSync("src/components/MapPanel.tsx", "utf8");

describe("Widescreen + ultra-wide Maps: side-anchored layout and Map Dashboard (Barry, Dec 21, 2026)", () => {
  it("loads the new stylesheet after the tablet layout so wide-screen rules win", () => {
    expect(layout).toContain('import "./map-dashboard.css";');
    expect(layout.indexOf("map-dashboard.css")).toBeGreaterThan(layout.indexOf("tablet-layout.css"));
  });

  it("keeps phones and tablets untouched: rails are display:contents and every layout rule is min-width 1200px", () => {
    expect(css).toMatch(/^\.map-rail \{ display: contents; \}/m);
    expect(css).toMatch(/^\.map-dashboard-bar \{ display: none; \}/m);
    const media = [...css.matchAll(/@media \(min-width: (\d+)px\)/g)].map((m) => Number(m[1]));
    expect(media.length).toBeGreaterThan(0);
    for (const w of media) expect(w).toBeGreaterThanOrEqual(1200);
    expect(css).not.toMatch(/@media \(max-width: (3|4|5|6|7)\d\dpx\)/);
  });

  it("uses a 2-column side-anchored layout on widescreen and 3 columns on ultra-wide", () => {
    expect(css).toMatch(/\.hub-map:not\(\.is-map-dashboard\) \{[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\(320px, 380px\)/);
    expect(css).toMatch(/@media \(min-width: 1680px\) \{[\s\S]*grid-template-columns: minmax\(250px, 310px\) minmax\(0, 1fr\) minmax\(340px, 420px\)/);
  });

  it("gives the inline book-hub map a normal aspect ratio instead of a skinny ribbon", () => {
    expect(css).toMatch(/\.hub-map:not\(\.is-map-dashboard\) \.map-frame \{[^}]*aspect-ratio: 16 \/ 10/);
    expect(css).toMatch(/aspect-ratio: 4 \/ 3/);
  });

  it("adds an Open Map Dashboard button, Escape / backdrop close, and Left/Right arrow stepping", () => {
    expect(hub).toContain('data-testid="map-dashboard-open"');
    expect(hub).toContain('data-testid="map-dashboard-close"');
    expect(hub).toContain('e.key === "Escape"');
    expect(hub).toContain('e.key !== "ArrowLeft" && e.key !== "ArrowRight"');
    expect(hub).toContain("map-dashboard-backdrop");
    expect(hub).toContain("window.scrollTo(0, y)");
    // Clicking the preview opens the dashboard, but never when a pill, pin, or control was tapped.
    expect(hub).toContain(".map-place-pill, .map-pin, .maplibregl-ctrl, button, a");
    expect(hub).toContain('window.matchMedia("(min-width: 1200px)")');
  });

  it("wraps the side rails in both the book hub and the /maps panel", () => {
    for (const src of [hub, panel]) {
      expect(src).toContain('className="map-rail map-rail-left"');
      expect(src).toContain('className="map-rail map-rail-legend"');
      expect(src).toContain('className="map-rail map-rail-right"');
    }
  });

  it("makes the /maps popup a tall side-anchored dashboard on wide screens", () => {
    expect(css).toMatch(/\.album-map-popup-panel \{[^}]*height: calc\(100dvh - 28px\)/);
    expect(css).toMatch(/\.album-map-popup \.map-frame \{[^}]*height: 100% !important/);
  });

  it("enlarges button text in the Maps views to 16px or more on wide screens", () => {
    expect(css).toMatch(/\.hub-map \.chip,[\s\S]{0,80}font-size: 16px/);
    expect(css).toMatch(/\.hub-map \.map-layer-chip,[\s\S]{0,80}font-size: 16px/);
    expect(css).toMatch(/\.hub-map \.map-place-detail-step,[\s\S]{0,80}font-size: 16\.5px/);
    expect(css).toMatch(/\.map-dashboard-launch,[\s\S]{0,400}font-size: 16px/);
  });
});

describe("Wide-screen map framing (Barry, Dec 21, 2026: 'Should it be that zoomed out as a default?')", () => {
  const canvas = readFileSync("src/components/MapCanvas.tsx", "utf8");
  it("lets region overviews fit their places on viewports >= 1200px only", () => {
    expect(canvas).toContain("export const WIDE_OVERVIEW_MAX_ZOOM = 8;");
    expect(canvas).toContain("window.innerWidth >= 1200");
    expect(canvas).toContain(": zoom ?? 7.5");
  });
  it("re-fits after the frame resizes (dashboard open/close) unless the reader moved the camera", () => {
    expect(canvas).toContain("wideRefitRef.current?.();");
    expect(canvas).toContain("if (!wideFraming() || readerMovedCamera");
  });
});

describe("High-contrast Back buttons (Barry, Dec 21, 2026; unified Jan 2, 2027)", () => {
  it("gives the floating Back button (via button-colors.css) and Close map dashboard a deep teal fill with light text", () => {
    const btnCss = readFileSync("src/app/button-colors.css", "utf8");
    expect(btnCss).toMatch(/\.back-btn,\s*\.reader-bar-back,\s*\.floating-back,\s*\.story-step-phone-back \{[^}]*background: var\(--btn-teal\)[^}]*color: #ffffff/);
    expect(css).toMatch(/\.hub-map\.is-map-dashboard \.map-dashboard-close \{[^}]*background: #274f4c;/);
  });
});
