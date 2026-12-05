import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getRawBookIndex } from "@/lib/books";
import { getScene, maps } from "@/lib/content";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

/**
 * Built Genesis scenes that may omit a context mapId, for example if a
 * dedicated visual (such as the Genesis 10 NationsMap) were to replace it.
 * Today every built scene, including table-of-nations, still has a mapId,
 * so this list stays empty.
 */
const SCENES_WITHOUT_CONTEXT_MAP = new Set<string>([]);

describe("built Genesis scenes have a context map", () => {
  it("gives every built Genesis scene a mapId unless it is deliberately excepted", () => {
    const raw = getRawBookIndex("genesis");
    expect(raw).toBeTruthy();
    const built = raw!.scenes.filter((entry) => entry.status === "built");
    expect(built.length).toBeGreaterThan(0);

    for (const entry of built) {
      if (SCENES_WITHOUT_CONTEXT_MAP.has(entry.id)) continue;
      const scene = getScene(entry.id);
      expect(scene, entry.id).toBeDefined();
      expect(scene!.mapId, entry.id).toBeTruthy();
      expect(maps[scene!.mapId!], `${entry.id} map ${scene!.mapId}`).toBeDefined();
    }
  });

  it("gives Garden of Eden and Flood scenes the primeval Eden and Ararat map", () => {
    for (const id of ["garden-of-eden", "the-flood", "creation-light", "rainbow-covenant"]) {
      expect(getScene(id)?.mapId, id).toBe("primeval-near-east");
    }
    const map = maps["primeval-near-east"];
    expect(map?.title).toMatch(/Eden and the Mountains of Ararat/);
    expect(map?.context).toMatch(/exact sites are unknown/i);
    expect(map?.places.map((place) => place.name).join(" ")).toMatch(/Eden/);
    expect(map?.places.map((place) => place.name).join(" ")).toMatch(/Ararat/);
    expect(map?.places.every((place) => /traditional|uncertain/i.test(place.name) || /traditional|uncertain/i.test(place.note ?? ""))).toBe(true);
  });

  it("wires Abram's call to the Ancient Near East map and keeps its Haran-to-Shechem route", () => {
    const scene = getScene("abram-called");
    expect(scene?.mapId).toBe("ancient-near-east");
    expect(scene?.mapRoute).toBe("haran-to-shechem");
    const entry = getRawBookIndex("genesis")!.scenes.find((s) => s.id === "abram-called");
    expect(entry?.mapId).toBe("ancient-near-east");
    expect(entry?.mapRouteId).toBe("haran-to-shechem");
  });

  it("renders MapPanel and the journey RouteMapCard as separate cards", () => {
    const page = read("src/app/scene/[id]/page.tsx");
    const player = read("src/components/ScenePlayer.tsx");
    expect(page).toContain("<MapPanel");
    expect(page).toContain("table-of-nations");
    expect(page).toMatch(/route=\{scene!\.mapRoute \? routes\[scene!\.mapRoute\]/);
    expect(page).not.toMatch(/RouteMapCard/);
    expect(player).toContain("<RouteMapCard");
  });
});
