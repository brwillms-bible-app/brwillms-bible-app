import { describe, expect, it } from "vitest";
import { BOOKS } from "@/lib/bible/books";
import { bookSlug } from "@/lib/readingPlans/catalog";
import { chapterHasBuiltScene } from "@/lib/plainReading";
import { chapterStudyScenes } from "@/lib/inlineSceneHeadings";
import { personRowsForBook } from "@/lib/personProfile";

function normSlug(name: string): string {
  const s = bookSlug(name);
  return s === "psalm" ? "psalms" : s;
}

describe("66-book art, chapter-range, and portrait audit regressions", () => {
  it("never flags any chapter covered by a built scene as missing scenes across all 1,189 chapters", () => {
    const falseComing: string[] = [];
    for (const b of BOOKS) {
      const slug = normSlug(b.name);
      for (let ch = 1; ch <= b.chapterVerses.length; ch++) {
        const scenes = chapterStudyScenes(slug, ch, b.chapterVerses[ch - 1]);
        if (scenes.length > 0 && !chapterHasBuiltScene(slug, ch)) {
          falseComing.push(`${slug} ${ch}`);
        }
      }
    }
    expect(falseComing).toEqual([]);
  });

  it("covers all 27 chapters of Leviticus and all 22 chapters of Revelation with built scenes", () => {
    for (let ch = 1; ch <= 27; ch++) {
      expect(chapterHasBuiltScene("leviticus", ch), `leviticus ${ch}`).toBe(true);
      expect(chapterStudyScenes("leviticus", ch).length, `leviticus ${ch}`).toBeGreaterThan(0);
    }
    for (let ch = 1; ch <= 22; ch++) {
      expect(chapterHasBuiltScene("revelation", ch), `revelation ${ch}`).toBe(true);
      expect(chapterStudyScenes("revelation", ch).length, `revelation ${ch}`).toBeGreaterThan(0);
    }
  });

  it("resolves portraits for all 20 cross-book reused cast entries and excludes minor unnamed/group roles", () => {
    const reused: Array<[string, string]> = [
      ["genesis", "enoch"],
      ["1-kings", "shimei"],
      ["1-kings", "benaiah"],
      ["2-kings", "jehoshaphat"],
      ["2-kings", "jezebel"],
      ["2-kings", "jeroboam_ii"],
      ["2-kings", "azariah"],
      ["2-kings", "ahaz"],
      ["2-kings", "manasseh"],
      ["2-kings", "zedekiah"],
      ["2-chronicles", "jeroboam"],
      ["2-chronicles", "ahab"],
      ["2-chronicles", "athaliah"],
      ["2-chronicles", "sennacherib"],
      ["2-chronicles", "jeremiah"],
      ["2-chronicles", "zedekiah"],
      ["2-chronicles", "nebuchadnezzar"],
      ["john", "judas"],
      ["john", "caiaphas"],
      ["john", "joseph_of_arimathea"],
    ];
    for (const [slug, id] of reused) {
      const row = personRowsForBook(slug).find((r) => r.person.id === id);
      expect(row?.portrait?.src, `${slug}/${id}`).toBeTruthy();
    }

    // Unnamed/group minor roles are excluded from People grids
    expect(personRowsForBook("ruth").some((r) => ["servant", "kinsman", "elders"].includes(r.person.id))).toBe(false);
    expect(personRowsForBook("joshua").some((r) => r.person.id === "the-two-spies")).toBe(false);
    expect(personRowsForBook("1-kings").some((r) => r.person.id === "two-mothers")).toBe(false);
  });
});
