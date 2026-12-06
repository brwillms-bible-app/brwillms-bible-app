import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getRawBookIndex, scenesInStoryOrder } from "@/lib/books";
import { routes, scenes, bookIntros, getScene } from "@/lib/content";
import {
  DEFAULT_PALETTE,
  paletteForBookName,
  paletteForBookSlug,
  paletteForScene,
} from "@/lib/palette";

const root = path.resolve(__dirname, "..");

describe("era palettes", () => {
  it("uses Clay as the home key and assigns Genesis scenes from data fields", () => {
    expect(DEFAULT_PALETTE).toBe("clay");
    expect(paletteForBookSlug("genesis")).toBe("clay");
    expect(paletteForBookName("Genesis")).toBe("clay");
    const book = getRawBookIndex("genesis");
    expect(book?.defaultPalette).toBe("clay");
    if (!book) throw new Error("missing genesis");
    const byId = Object.fromEntries(scenesInStoryOrder(book).map((s) => [s.id, s.palette]));
    expect(byId["creation-light"]).toBe("night");
    expect(byId["creation-sky-sea-land"]).toBe("eden");
    expect(byId["creation-sun-stars-animals"]).toBe("eden");
    expect(byId["creation-people"]).toBe("eden");
    expect(byId["garden-of-eden"]).toBe("eden");
    expect(byId["the-fall"]).toBe("eden");
    expect(byId["east-of-eden"]).toBe("eden");
    expect(byId["the-flood"]).toBe("eden");
    expect(byId["tower-of-babel"]).toBe("eden");
    expect(byId["abram-called"]).toBe("clay");
    expect(byId["covenant-promise"]).toBe("clay");
    expect(byId["binding-of-isaac"]).toBe("clay");
    expect(byId["jacob-wrestles"]).toBe("clay");
    expect(byId["joseph-to-egypt"]).toBe("clay");
  });

  it("uses Morning Light for Gospel books and scenes from data, not a hardcoded id list", () => {
    expect(bookIntros.Luke.palette).toBe("gospels");
    expect(bookIntros.John.palette).toBe("gospels");
    expect(paletteForBookName("Luke")).toBe("gospels");
    expect(paletteForBookName("John")).toBe("gospels");
    expect(paletteForBookName("Matthew")).toBe("gospels");
    expect(paletteForBookName("Mark")).toBe("gospels");
    const shepherds = getScene("shepherds-angels");
    const word = getScene("word-was-god");
    expect(shepherds?.palette).toBe("gospels");
    expect(word?.palette).toBe("gospels");
    expect(paletteForScene(shepherds!)).toBe("gospels");
    expect(paletteForScene(word!)).toBe("gospels");
    expect(paletteForScene(getScene("abram-called")!)).toBe("clay");
    expect(paletteForScene(getScene("creation-light")!)).toBe("night");
    expect(paletteForScene(getScene("creation-people")!)).toBe("eden");
    expect(scenes.every((s) => typeof s.palette === "string")).toBe(true);
  });

  it("keeps the Abram path wording without 'for kids'", () => {
    const ctx = routes["haran-to-shechem"].context;
    expect(ctx).toContain("This line shows an approximate route, not an exact historical path.");
    expect(ctx).not.toMatch(/for kids/i);
  });

  it("cross-fades chrome in half a second and respects reduced motion", () => {
    const css = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(css).toMatch(/transition:\s*background-color 0\.5s ease/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/--lord:\s*#9db8ff/);
    expect(css).toMatch(/--accent-fg:\s*#3b2f25/);
    expect(css).toMatch(/--pin:\s*#a5502e/);
    expect(css).toMatch(/--pin-start:\s*#2f6f6a/);
  });
});
