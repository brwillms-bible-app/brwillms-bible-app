import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const CALLERS = [
  "src/components/book/JourneyOverviewMap.tsx",
  "src/components/MapPanel.tsx",
  "src/components/RouteMapCard.tsx",
  "src/components/scene/NationsMap.tsx",
  "src/components/book/GlanceOverlay.tsx",
] as const;

describe("map legends start collapsed", () => {
  it("uses an uncontrolled details element with no open attribute and no saved preference", () => {
    const legend = src("src/components/MapLegend.tsx");
    expect(legend).toContain("<details");
    expect(legend).toContain('data-testid="map-legend"');
    expect(legend).toContain('data-testid="map-legend-toggle"');
    expect(legend).toContain("aria-expanded={open}");
    expect(legend).toContain("useState(false)");
    // Never force the panel open, including after hydration.
    expect(legend).not.toMatch(/<details[^>]*\sopen[=\s>]/);
    expect(legend).not.toMatch(/\sopen=\{/);
    expect(legend).not.toContain("defaultOpen");
    expect(legend).not.toMatch(/localStorage|sessionStorage/);
  });

  it("keeps every map on the shared legend and does not pass an open override", () => {
    for (const rel of CALLERS) {
      const file = src(rel);
      expect(file, rel).toContain("<MapLegend");
      expect(file, rel).not.toContain("defaultOpen");
      expect(file, rel).not.toMatch(/<MapLegend[^>]*\sopen=/);
    }
  });

  it("does not leave a second always-open legend beside the shared control", () => {
    const dash = src("src/components/ChapterReaderDash.tsx");
    expect(dash).not.toContain("<MapLegend");
    expect(dash).not.toContain("hub-map-legend");
    expect(dash).not.toContain("map-legend");
  });
});
