import { describe, expect, it } from "vitest";
import { scenesForPlaceName } from "@/lib/placeScenes";
import { whereTarget } from "@/lib/glanceTargets";

describe("Luke Bethlehem pin", () => {
  it("links to the Luke nativity scene, not a Genesis scene", () => {
    expect(scenesForPlaceName("Bethlehem", "luke").map((s) => s.id)).toEqual(["luke-nativity"]);
  });
  it("the Luke glance place resolves to the same scene", () => {
    const target = whereTarget("luke", "Bethlehem");
    expect(target.scenes.map((s) => s.id)).toEqual(["luke-nativity"]);
  });
});
