import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { mapPinHasPopupContent, mapPinPopupTexts, mapPopupDuplicatesPlaceName } from "@/lib/mapPinPopup";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => readFileSync(path.join(root, rel), "utf8");

function loadMapFiles(): { file: string; maps: Record<string, { title?: string; places?: { name: string; note?: string }[]; regions?: { name: string; note?: string }[] }>; routes: Record<string, { title?: string; stops?: { name: string; note?: string }[] }> }[] {
  const files = [
    "src/data/maps.json",
    ...readdirSync(path.join(root, "src/data/maps"))
      .filter((name) => name.endsWith(".json"))
      .map((name) => `src/data/maps/${name}`),
  ];
  return files.map((file) => {
    const data = JSON.parse(src(file)) as {
      maps?: Record<string, { title?: string; places?: { name: string; note?: string }[]; regions?: { name: string; note?: string }[] }>;
      routes?: Record<string, { title?: string; stops?: { name: string; note?: string }[] }>;
    };
    return { file, maps: data.maps ?? {}, routes: data.routes ?? {} };
  });
}

describe("map pin label standard", () => {
  it("hides pin labels by default and shows only the selected label", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    const css = src("src/app/friday-fixes.css");
    expect(css).toMatch(/\.map-label\s*\{[^}]*visibility:\s*hidden/);
    expect(css).toMatch(/\.map-label\.is-selected\s*\{[^}]*visibility:\s*visible/);
    expect(canvas).toContain('lab.style.visibility = "hidden"');
    expect(canvas).toContain('lab.className = "map-label"');
    expect(canvas).toContain('lab.setAttribute("aria-hidden", "true")');
    expect(canvas).toContain("setLabelSelected");
    expect(canvas).toMatch(/visibility = selected \? "visible" : "hidden"/);
  });

  it("never puts the place name in the popup, so tapping a pin cannot show the name twice", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).not.toMatch(/text\.textContent\s*=\s*title/);
    expect(canvas).toContain("mapPinHasPopupContent");
    expect(canvas).toMatch(/if \(!mapPinHasPopupContent/);
    expect(canvas).toContain("if (popup) marker.setPopup(popup)");

    expect(mapPinHasPopupContent({})).toBe(false);
    expect(mapPinHasPopupContent({ note: "Abraham built an altar here" })).toBe(true);
    expect(mapPinHasPopupContent({ scenes: [{ id: "abram-called", title: "Abram Is Called" }] })).toBe(true);
    expect(mapPinHasPopupContent({ action: { label: "Open the close-up map" } })).toBe(true);

    const texts = mapPinPopupTexts({
      note: "Abraham built an altar here",
      scenes: [{ id: "abram-called", title: "Abram Is Called" }],
      actionLabel: "Open the close-up map",
    });
    expect(texts).not.toContain("Bethel");
    expect(mapPopupDuplicatesPlaceName("Bethel", texts)).toBe(false);
    expect(mapPopupDuplicatesPlaceName("Bethel", ["Bethel"])).toBe(true);
    expect(mapPopupDuplicatesPlaceName("Bethel", ["Abraham built an altar at Bethel"])).toBe(false);
  });

  it("keeps each pin's name available to screen readers while the visible label is hidden", () => {
    const canvas = src("src/components/MapCanvas.tsx");
    expect(canvas).toContain('el.setAttribute("aria-label", p.note ? `${p.name}: ${p.note}` : p.name)');
    expect(canvas).toContain('el.setAttribute("aria-expanded", "false")');
    expect(canvas).toContain('lab.setAttribute("aria-hidden", "true")');
    expect(src("src/components/MapPanel.tsx")).toContain("aria-label={p.name}");
    expect(src("src/components/MapPanel.tsx")).toContain('data-testid="map-fallback"');
  });

  it("hides names on the SVG fallback until a pin is tapped", () => {
    const panel = src("src/components/MapPanel.tsx");
    expect(panel).toContain("function MapFallbackSvg");
    expect(panel).toContain("selected === p.name");
    expect(panel).toContain("map-fallback-label");
    // No always-visible place-name <text> outside the selected branch.
    expect(panel).not.toMatch(/visiblePlaces\.map\(\(p\) => \([\s\S]*<text[\s\S]*\{p\.name\}/);
  });

  it("has no per-map override that shows labels by default", () => {
    const files = loadMapFiles();
    for (const { file, maps } of files) {
      const raw = src(file);
      expect(raw).not.toMatch(/showLabels|show-labels|alwaysShowLabels|labelsVisible/);
      for (const map of Object.values(maps)) {
        expect(map).not.toHaveProperty("showLabels");
      }
    }
    expect(src("src/components/MapCanvas.tsx")).not.toMatch(/showLabels/);
  });

  it("would not duplicate a place name if every map and route used the shared popup helper", () => {
    const files = loadMapFiles();
    const failures: string[] = [];
    for (const { file, maps, routes } of files) {
      for (const [id, map] of Object.entries(maps)) {
        for (const place of map.places ?? []) {
          const texts = mapPinPopupTexts({ note: place.note });
          if (mapPopupDuplicatesPlaceName(place.name, texts)) {
            failures.push(`${file} ${id} pin ${place.name}`);
          }
        }
        for (const region of map.regions ?? []) {
          const texts = mapPinPopupTexts({ note: region.note, actionLabel: "Open the close-up map" });
          if (mapPopupDuplicatesPlaceName(region.name, texts)) {
            failures.push(`${file} ${id} region ${region.name}`);
          }
        }
      }
      for (const [id, route] of Object.entries(routes)) {
        for (const stop of route.stops ?? []) {
          const texts = mapPinPopupTexts({ note: stop.note });
          if (mapPopupDuplicatesPlaceName(stop.name, texts)) {
            failures.push(`${file} route ${id} stop ${stop.name}`);
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
