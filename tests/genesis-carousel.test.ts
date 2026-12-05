import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { genesisCarouselSlides, initialCarouselIndex } from "@/lib/genesisCarousel";
import { V1_SCENE_IDS } from "@/lib/v1Scope";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Genesis carousel", () => {
  it("lists every in-scope scene (Genesis 1–50) and starts on the last scene or Day One", () => {
    const slides = genesisCarouselSlides();
    expect(slides).toHaveLength(V1_SCENE_IDS.length);
    expect(slides.map((s) => s.id)).toEqual([...V1_SCENE_IDS]);
    expect(slides[0].id).toBe("creation-light");
    expect(slides[0].href).toBe("/scene/creation-light");
    expect(initialCarouselIndex(null, slides)).toBe(0);
    expect(initialCarouselIndex("the-fall", slides)).toBe(slides.findIndex((s) => s.id === "the-fall"));
    expect(initialCarouselIndex("abram-called", slides)).toBe(slides.findIndex((s) => s.id === "abram-called"));
    expect(initialCarouselIndex("joseph-to-egypt", slides)).toBe(V1_SCENE_IDS.indexOf("joseph-to-egypt"));
  });

  it("is wired on home and the Genesis hub, with accessible controls and no wrap", () => {
    const component = src("src/components/GenesisCarousel.tsx");
    const home = src("src/app/page.tsx") + src("src/components/HomeStoryFocus.tsx");
    const hub = src("src/app/book/[slug]/page.tsx");
    const css = src("src/app/globals.css");
    expect(home).toContain("<GenesisCarousel");
    expect(hub).toContain("<GenesisCarousel");
    expect(hub).toMatch(/book\.slug === "genesis" \? \(\s*<GenesisCarousel \/>/);
    expect(component).toContain('aria-roledescription="carousel"');
    expect(component).toContain('aria-live="polite"');
    expect(component).toContain('aria-label="Previous"');
    expect(component).toContain('aria-label="Next"');
    expect(component).toContain("ArrowLeft");
    expect(component).toContain("ArrowRight");
    expect(component).toContain("disabled={atStart}");
    expect(component).toContain("disabled={atEnd}");
    expect(component).toContain("readLastScene");
    expect(css).toMatch(/\.genesis-carousel-btn \{[\s\S]*?min-width: 44px/);
    expect(css).toMatch(/\.genesis-carousel-btn \{[\s\S]*?min-height: 44px/);
    expect(css).toContain("prefers-reduced-motion");
  });

  it("does not resync last-scene after Next (arrow regression)", () => {
    const component = src("src/components/GenesisCarousel.tsx");
    const slides = genesisCarouselSlides();
    expect(slides).toHaveLength(V1_SCENE_IDS.length);
    expect(slides[8].id).toBe("adam-to-noah");
    expect(initialCarouselIndex("adam-to-noah", slides)).toBe(8);
    expect(initialCarouselIndex("table-of-nations", slides)).toBe(V1_SCENE_IDS.indexOf("table-of-nations"));
    expect(initialCarouselIndex("esaus-line", slides)).toBe(V1_SCENE_IDS.indexOf("esaus-line"));
    expect(initialCarouselIndex("meant-for-good", slides)).toBe(V1_SCENE_IDS.length - 1);
    // A fresh slides array every render used to retrigger the last-scene effect
    // and pin the carousel on pba.lastScene.v1, so Next/Previous appeared to do nothing.
    expect(component).toContain("useMemo");
    expect(component).toMatch(/slides \?\? genesisCarouselSlides\(\)/);
    expect(component).not.toMatch(/}, \[items\]\);/);
  });
});
