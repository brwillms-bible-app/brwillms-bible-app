import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

/** Performance fix #2 (perf review 2026-12-12): every map host mounts MapCanvas lazily. */
const ROOT = path.resolve(__dirname, "..");
const src = (p: string) => readFileSync(path.join(ROOT, p), "utf8");

describe("maps mount lazily", () => {
  const hosts = [
    "src/components/MapPanel.tsx",
    "src/components/RouteMapCard.tsx",
    "src/components/ChapterReaderDash.tsx",
    "src/components/scene/NationsMap.tsx",
  ];
  for (const h of hosts) {
    it(`${h} uses LazyMapCanvas, not MapCanvas directly`, () => {
      expect(src(h)).toContain("LazyMapCanvas as MapCanvas");
      expect(src(h)).not.toMatch(/from "(\.\/|@\/components\/)MapCanvas"/);
    });
  }
  for (const h of ["src/components/book/GlanceOverlay.tsx", "src/components/book/JourneyOverviewMap.tsx"]) {
    it(`${h} dynamically loads LazyMapCanvas`, () => {
      expect(src(h)).toContain('import("@/components/LazyMapCanvas")');
    });
  }
  it("LazyMapCanvas loads MapCanvas only through a dynamic import, when near the viewport", () => {
    const lazy = src("src/components/LazyMapCanvas.tsx");
    expect(lazy).toContain('dynamic(() => import("./MapCanvas")');
    expect(lazy).not.toMatch(/^import \{[^}]*\} from "\.\/MapCanvas"/m);
    expect(lazy).toContain("IntersectionObserver");
  });
});
