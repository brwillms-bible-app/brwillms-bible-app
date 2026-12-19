import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { artSrcSet } from "@/lib/artSrcSet";

const ROOT = path.resolve(__dirname, "..");
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");

describe("Performance fix #4: responsive phone-WebP srcSet and cache headers", () => {
  it("generates 640w phone-WebP and 1280w full-WebP srcSet for /art/*.webp images", () => {
    expect(artSrcSet("/art/cain-and-abel.webp")).toBe("/art/cain-and-abel-phone.webp 640w, /art/cain-and-abel.webp 1280w");
    expect(artSrcSet("/art/joshua/joshua-joshuas-farewell.webp")).toBe(
      "/art/joshua/joshua-joshuas-farewell-phone.webp 640w, /art/joshua/joshua-joshuas-farewell.webp 1280w",
    );
  });

  it("leaves SVGs, JPEGs, already-phone WebPs, and tiny avatar icons untouched", () => {
    expect(artSrcSet("/art/table-of-nations.svg")).toBeUndefined();
    expect(artSrcSet("/art/legacy.jpg")).toBeUndefined();
    expect(artSrcSet("/art/cain-and-abel-phone.webp")).toBeUndefined();
    expect(artSrcSet("/art/portraits/jesus-avatar.webp")).toBeUndefined();
    expect(artSrcSet("/art/portraits/the-lord-light.webp")).toBeUndefined();
    expect(artSrcSet(undefined)).toBeUndefined();
  });

  it("configures Cache-Control on /art and /audio while keeping /api/esv no-store", () => {
    const cfg = read("next.config.mjs");
    expect(cfg).toContain('source: "/art/:path*"');
    expect(cfg).toContain('source: "/audio/:path*"');
    expect(cfg).toContain("max-age=86400, stale-while-revalidate=604800");
    expect(cfg).toContain('source: "/api/esv/:path*"');
    expect(cfg).toContain("no-store, no-cache, must-revalidate, max-age=0");
  });

  it("does not preload full scene audio on page load", () => {
    expect(read("src/components/ScenePlayer.tsx")).not.toContain('preload="auto"');
  });
});

describe("Performance fix #3: client components do not statically import narration scripts or PD translations", () => {
  it("ChapterScripture uses divineSpeakers, not narrationScripts", () => {
    const s = read("src/components/ChapterScripture.tsx");
    expect(s).toContain("@/lib/scenes/divineSpeakers");
    expect(s).not.toContain("@/lib/scenes/narrationScripts");
  });

  it("ScripturePane fetches PD translations on demand via /api/passage, not static pdGenesis", () => {
    const s = read("src/components/scripture/ScripturePane.tsx");
    expect(s).toContain("@/lib/scripture/pdMeta");
    expect(s).not.toContain("@/lib/scripture/pdGenesis");
  });

  it("HomeVerseCard and FavoriteVerses use votdCore, not verseOfTheDay", () => {
    expect(read("src/components/HomeVerseCard.tsx")).not.toContain("@/lib/verseOfTheDay");
    expect(read("src/components/collection/FavoriteVerses.tsx")).not.toContain("@/lib/verseOfTheDay");
  });
});

describe("Performance fix #5 & #6: CLS reservations and static/ISR rendering", () => {
  it("reserves vertical space on /collection and Home VOTD", () => {
    expect(read("src/app/globals.css")).toContain(".collection-loading-shell");
    expect(read("src/app/home-continue.css")).toContain("min-height: 152px");
  });

  it("drops force-dynamic from root layout, collection, and ten-commandments; uses ISR on book & scene", () => {
    expect(read("src/app/layout.tsx")).not.toContain("force-dynamic");
    expect(read("src/app/collection/page.tsx")).not.toContain("force-dynamic");
    expect(read("src/app/ten-commandments/page.tsx")).not.toContain("force-dynamic");
    expect(read("src/app/book/[slug]/page.tsx")).toContain("export const revalidate = 3600");
    expect(read("src/app/scene/[id]/page.tsx")).toContain("export const revalidate = 3600");
  });
});
