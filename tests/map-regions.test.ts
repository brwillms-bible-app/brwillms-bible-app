import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { maps } from "@/lib/content";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => readFileSync(path.join(root, rel), "utf8");

describe("tappable map regions", () => {
  it("defines a Canaan close-up region on the Ancient Near East overview", () => {
    const regions = maps["ancient-near-east"].regions ?? [];
    const canaan = regions.find((region) => region.id === "canaan");
    expect(canaan).toBeTruthy();
    expect(canaan?.name).toBe("Hill Country of Canaan");
    expect(canaan?.openMapId).toBe("canaan");
    expect(canaan?.note).toBe(
      "The hill country where Abram settled after the LORD promised the land to his offspring (Genesis 12:5-7)",
    );
    expect(canaan?.note).toMatch(/\(Genesis 12:5-7\)$/);
    expect(maps.canaan).toBeTruthy();
  });

  it("lets the hub and scene maps open that close-up and return to the wide map", () => {
    const hub = src("src/components/book/JourneyOverviewMap.tsx");
    const panel = src("src/components/MapPanel.tsx");
    expect(hub).toContain("onOpenRegion");
    expect(hub).toContain("Back to the full journey map");
    expect(hub).toContain("setCloseUpId");
    expect(panel).toContain("onOpenRegion");
    expect(panel).toContain("Back to the wide map");
  });
});
