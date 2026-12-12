import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { sceneCountLabel } from "@/lib/bookLanding";

const built = (slug: string) =>
  (JSON.parse(readFileSync("src/data/books/" + slug + ".json", "utf8")).scenes as { status: string; thumbnail?: string }[]).filter(
    (s) => s.status === "built",
  );

describe("book landing scene count copy comes from the data", () => {
  it("counts only painted scenes as illustrated", () => {
    expect(sceneCountLabel([{ thumbnail: "/a.jpg" }, { thumbnail: "/b.jpg" }])).toBe("2 illustrated scenes");
    expect(sceneCountLabel([{ thumbnail: "" }, { thumbnail: "" }])).toBe("2 scenes");
    expect(sceneCountLabel([{ thumbnail: "/a.jpg" }, { thumbnail: "" }, {}])).toBe("3 scenes (1 illustrated)");
  });
  it("Luke counts a scene as illustrated only when it has a painting; Ruth keeps its illustrated count", () => {
    const luke = built("luke");
    const painted = luke.filter((s) => !!s.thumbnail).length;
    if (painted === luke.length) {
      // Every Luke scene is painted now.
      expect(sceneCountLabel(luke)).toBe(luke.length + " illustrated scenes");
    } else {
      expect(sceneCountLabel(luke)).not.toContain(" illustrated scenes");
      expect(sceneCountLabel(luke)).toMatch(new RegExp("^" + luke.length + " scenes"));
    }
    expect(painted).toBe(83);
    expect(sceneCountLabel(built("ruth"))).toBe("8 illustrated scenes");
  });
});
