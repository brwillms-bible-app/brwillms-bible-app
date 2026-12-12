import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  LIGHT_ONLY_CAST_IDS,
  chapterReaderDashData,
  dashSceneForVerse,
} from "@/lib/chapterReaderDash";

const root = path.resolve(__dirname, "..");
const css = fs.readFileSync(path.join(root, "src/app/friday-fixes.css"), "utf8");
const dashCss = css.slice(css.indexOf("Tall / rotated monitors"));
const component = fs.readFileSync(path.join(root, "src/components/ChapterReaderDash.tsx"), "utf8");

describe("tall-viewport reader dashboard data", () => {
  it("gathers Genesis 1 scenes, the LORD as light, and a compact map", () => {
    const data = chapterReaderDashData("genesis", 1);
    expect(data).toBeTruthy();
    expect(data!.scenes.map((s) => s.id)).toContain("creation-light");
    expect(data!.scenes[0].image).toMatch(/\/art\//);
    const lord = data!.people.find((p) => p.id === "the_lord");
    expect(lord).toBeTruthy();
    expect(lord!.asLight).toBe(true);
    expect(lord!.portrait).toBeUndefined();
    expect(data!.map?.places.length).toBeGreaterThan(0);
    expect(data!.map!.places.length).toBeLessThanOrEqual(3);
    expect(data!.lastChapter).toBe(50);
  });

  it("gathers John 3 scenes, people, and at most three map labels", () => {
    const data = chapterReaderDashData("john", 3);
    expect(data).toBeTruthy();
    expect(data!.scenes.map((s) => s.id)).toEqual(expect.arrayContaining(["nicodemus-at-night", "he-must-increase"]));
    expect(data!.people.map((p) => p.id).sort()).toEqual(["jesus", "john_baptist", "nicodemus"].sort());
    expect(data!.people.every((p) => !p.asLight)).toBe(true);
    expect(data!.map?.places.length).toBeLessThanOrEqual(3);
  });

  it("picks the scene that covers a verse", () => {
    const data = chapterReaderDashData("genesis", 1)!;
    expect(dashSceneForVerse(data.scenes, 3)?.id).toBe("creation-light");
    expect(dashSceneForVerse(data.scenes, 28)?.id).toBe("creation-people");
    expect(dashSceneForVerse(data.scenes, 0)?.id).toBe(data.scenes[0].id);
  });
});

describe("tall-viewport CSS is scoped so phones and landscape desktops do not change", () => {
  it("centers the fixed reader only inside the portrait query", () => {
    expect(dashCss).toContain("@media (min-width: 861px) and (max-aspect-ratio: 3/4)");
    expect(dashCss).toContain("margin-inline: auto");
    expect(dashCss).toContain("minmax(20rem, 44rem)");
  });

  it("hides the dashboard by default (phones and landscape)", () => {
    const beforeQuery = dashCss.slice(0, dashCss.indexOf("@media (min-width: 861px) and (max-aspect-ratio: 3/4)"));
    expect(beforeQuery).toMatch(/\.reader-dash,\s*\n\.reader-dash-toggle \{\s*\n\s*display: none;/);
  });

  it("does not change the phone or landscape-desktop media queries", () => {
    expect(dashCss).not.toContain("@media (max-width: 860px)");
    expect(dashCss).not.toContain("@media (min-width: 1280px) and (min-aspect-ratio");
    expect(dashCss).not.toContain("@media (max-height: 559px)");
  });

  it("keeps the play bar in the reading column and never paints over scene art", () => {
    expect(dashCss).not.toContain(".reader-bar {");
    expect(dashCss).toContain(".reader-dash-art img");
    expect(dashCss).toContain("object-fit: cover");
    expect(component).not.toContain("position: absolute");
  });

  it("shows the LORD as light, never as a portrait, and can hide the panels", () => {
    expect(LIGHT_ONLY_CAST_IDS.has("the_lord")).toBe(true);
    expect(component).toContain("reader-dash-light");
    expect(component).toContain("Voice, light, and presence");
    expect(component).toContain("Hide side panels");
    expect(component).not.toMatch(/char-the_lord/);
  });
});

describe("rotated-monitor hub and album grids stay compact and readable", () => {
  it("overrides the landscape 8- and 10-column Overview grids only in the portrait query", () => {
    const start = css.indexOf("Rotated monitors: keep Overview and album tiles readable");
    expect(start).toBeGreaterThan(-1);
    const compactCss = css.slice(start, start + 800);
    expect(compactCss).toContain("@media (min-width: 861px) and (max-aspect-ratio: 3/4)");
    expect(compactCss).toContain(".hub-grid { grid-template-columns: repeat(3, 1fr); }");
    expect(compactCss).toContain(".hub-grid.is-compact { grid-template-columns: repeat(4, 1fr); }");
    expect(compactCss).toContain("minmax(180px, 1fr)");
    // Landscape widescreen rules in globals.css must stay in place for 1440×900.
    const globals = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(globals).toContain(".hub-grid.is-compact { grid-template-columns: repeat(8, 1fr); }");
    expect(globals).toContain(".hub-grid.is-compact { grid-template-columns: repeat(10, 1fr); }");
  });

  it("keeps dashboard maps a fixed, modest height, tall enough that a pin's card is not cut off", () => {
    expect(dashCss).toContain("height: 20rem;");
    expect(dashCss).toContain("max-height: none;");
    // A card taller than the frame scrolls inside it instead of being clipped.
    expect(dashCss).toContain(".reader-dash-map .maplibregl-popup-content");
    expect(dashCss).toContain("max-height: 18rem;");
  });

  it("links John chapter scenes to map pins by place key (Temple courts in John 7)", () => {
    const data = chapterReaderDashData("john", 7)!;
    const temple = data.map!.places.find((p) => p.name === "Temple courts");
    expect(temple).toBeTruthy();
    expect(temple!.scenes.length).toBeGreaterThan(0);
  });

  it("links the Kidron Valley and Praetorium pins to their John 18 and 19 scenes", () => {
    const j18 = chapterReaderDashData("john", 18)!;
    const kidron = j18.map!.places.find((p) => p.name === "Kidron Valley");
    if (kidron) expect(kidron.scenes.map((s) => s.id)).toContain("the-arrest-in-the-garden");
    const j19 = chapterReaderDashData("john", 19)!;
    const praetorium = j19.map!.places.find((p) => p.name.startsWith("Praetorium"));
    if (praetorium) expect(praetorium.scenes.length).toBeGreaterThan(0);
    expect(Boolean(kidron) || Boolean(praetorium)).toBe(true);
  });
});
