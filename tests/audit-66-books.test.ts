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

describe("100% portrait coverage across all 66 books (Dec 21, 2026: 27 approved portraits wired)", () => {
  it("keeps PENDING_PORTRAIT_ALLOWLIST empty and leaves no named cast member without a portrait", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const root = process.cwd();
    const gate = fs.readFileSync(path.join(root, "scripts/book-completeness.mjs"), "utf8");
    expect(gate).toMatch(/const PENDING_PORTRAIT_ALLOWLIST = new Set\(\[\s*\]\);/);

    const newlyWired: Array<[string, string, string]> = [
      ["genesis", "manasseh", "char-manasseh-genesis"],
      ["genesis", "ephraim", "char-ephraim"],
      ["joshua", "the-commander-of-the-lords-army", "char-the-commander-of-the-lords-army"],
      ["judges", "eglon", "char-eglon"],
      ["judges", "manoah-and-his-wife", "char-manoah-and-his-wife"],
      ["judges", "the-angel-of-the-lord", "char-the-angel-of-the-lord"],
      ["1-samuel", "elkanah", "char-elkanah"],
      ["1-samuel", "jesse", "char-jesse"],
      ["1-samuel", "ahimelech", "char-ahimelech"],
      ["1-samuel", "nabal", "char-nabal"],
      ["2-samuel", "rechab", "char-rechab"],
      ["2-samuel", "baanah", "char-baanah"],
      ["2-samuel", "jonadab", "char-jonadab"],
      ["1-kings", "abiathar", "char-abiathar"],
      ["2-kings", "ahaziah_israel", "char-ahaziah_israel"],
      ["2-kings", "jehoram_israel", "char-jehoram_israel"],
      ["2-kings", "hazael", "char-hazael"],
      ["2-kings", "jehoash_israel", "char-jehoash_israel"],
      ["2-kings", "amaziah", "char-amaziah"],
      ["2-kings", "jotham", "char-jotham-2-kings"],
      ["2-kings", "hoshea", "char-hoshea"],
      ["2-kings", "jehoiachin", "char-jehoiachin"],
      ["2-chronicles", "shemaiah", "char-shemaiah"],
      ["2-chronicles", "azariah-priest", "char-azariah-priest"],
      ["2-chronicles", "hilkiah", "char-hilkiah"],
      ["2-chronicles", "shaphan", "char-shaphan"],
      ["john", "philip", "char-philip"],
    ];
    expect(newlyWired).toHaveLength(27);
    for (const [slug, id, cardId] of newlyWired) {
      const row = personRowsForBook(slug).find((r) => r.person.id === id);
      expect(row, `${slug}/${id} listed in People`).toBeTruthy();
      expect(row?.card?.id, `${slug}/${id} card`).toBe(cardId);
      const src = row?.portrait?.src;
      expect(src, `${slug}/${id} portrait`).toBeTruthy();
      const full = path.join(root, "public", src!);
      expect(fs.existsSync(full), full).toBe(true);
      expect(fs.existsSync(full.replace(/\.webp$/, "-phone.webp")), `${full} phone`).toBe(true);
    }

    // Every non-minor, non-Narrator cast member in every book resolves to a real portrait (no monogram fallbacks).
    const missing: string[] = [];
    for (const b of BOOKS) {
      const slug = normSlug(b.name);
      for (const row of personRowsForBook(slug)) {
        if (!row.portrait?.src) missing.push(`${slug}/${row.person.id}`);
      }
    }
    expect(missing).toEqual([]);

    // Existing card IDs are preserved: King Manasseh (2 Chronicles) and Jotham son of Gideon (Judges) keep theirs.
    const { getCollectionCard } = await import("@/lib/cards");
    expect(getCollectionCard("char-manasseh")?.bookId).toBe("2-chronicles");
    expect(getCollectionCard("char-jotham")?.bookId).toBe("judges");

    // Narrator rule: never in any People list.
    for (const b of BOOKS) {
      expect(personRowsForBook(normSlug(b.name)).some((r) => r.person.id === "narrator")).toBe(false);
    }
  });
});
