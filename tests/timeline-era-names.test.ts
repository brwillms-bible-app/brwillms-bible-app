import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bibleTimeline } from "@/lib/bibleTimeline";
import { getRawBookIndex, timelinePeriods, type BookIndex } from "@/lib/books";
import numbersIndex from "@/data/books/numbers.json";

const root = path.resolve(__dirname, "..");

/** UX audit finding 13: era 3 is "Joseph in Egypt" and era 4 is "Exodus and wilderness". Ids stay the same. */
describe("timeline era names (finding 13)", () => {
  it("names era 3 and era 4 clearly, keeping their ids and order", () => {
    const byOrder = [...timelinePeriods].sort((a, b) => a.order - b.order);
    expect(byOrder).toHaveLength(11);
    expect(byOrder[2]).toMatchObject({ id: "egypt-sojourn", order: 3, label: "Joseph in Egypt" });
    expect(byOrder[3]).toMatchObject({ id: "exodus", order: 4, label: "Exodus and wilderness" });
    const labels = timelinePeriods.map((p) => p.label);
    expect(labels).not.toContain("Egypt");
    expect(labels).not.toContain("Egypt and the Exodus");
  });

  it("puts the Joseph story (Genesis 37-50) in 'Joseph in Egypt'", () => {
    const era = bibleTimeline().find((e) => e.period.id === "egypt-sojourn");
    expect(era?.period.label).toBe("Joseph in Egypt");
    expect(era?.books.map((b) => b.slug)).toEqual(["genesis"]);
    const refs = era!.books[0].scenes.map((s) => s.reference);
    expect(refs).toHaveLength(16);
    for (const ref of refs) {
      const chapter = Number(/Genesis (\d+)/.exec(ref)?.[1]);
      expect(chapter, ref).toBeGreaterThanOrEqual(37);
      expect(chapter, ref).toBeLessThanOrEqual(50);
    }
    expect(refs[0]).toMatch(/^Genesis 37:/);
    expect(refs[refs.length - 1]).toMatch(/^Genesis 50:/);
  });

  it("puts Exodus, Leviticus, Numbers and Deuteronomy under 'Exodus and wilderness'", () => {
    const era = bibleTimeline().find((e) => e.period.id === "exodus");
    expect(era?.period.label).toBe("Exodus and wilderness");
    // Numbers is disabled ("enabled": false), so the scoped timeline leaves it out for now.
    expect(era?.books.map((b) => b.slug)).toEqual(["exodus", "leviticus", "numbers", "deuteronomy"]);
    const counts = Object.fromEntries(era!.books.map((b) => [b.slug, b.scenes.length]));
    expect(counts).toMatchObject({ exodus: 63, leviticus: 16, deuteronomy: 36 });
    expect(counts.numbers).toBeGreaterThan(0);
    // In the data, all four books (Numbers included) and every one of their scenes sit in era "exodus".
    for (const slug of ["exodus", "leviticus", "numbers", "deuteronomy"]) {
      // Numbers is not registered in books.ts while disabled, so read its index file directly.
      const book: Pick<BookIndex, "timelineIds" | "scenes"> | undefined =
        slug === "numbers" ? (numbersIndex as unknown as BookIndex) : getRawBookIndex(slug);
      expect(book, slug).toBeDefined();
      expect(book!.timelineIds, slug).toEqual(["exodus"]);
      const scenes = book!.scenes.filter((s) => s.status === "built");
      expect(scenes.length, slug).toBeGreaterThan(0);
      for (const s of scenes) expect(s.timelineId, slug + " " + s.id).toBe("exodus");
    }
    expect((numbersIndex as unknown as BookIndex).scenes.filter((s) => s.status === "built")).toHaveLength(60);
  });

  it("uses the new era 4 name in the Exodus timeline blurb", () => {
    const exodus = JSON.parse(fs.readFileSync(path.join(root, "src/data/books/exodus.json"), "utf8"));
    const blurb = exodus.media.find((m: { kind: string }) => m.kind === "timeline").blurb as string;
    expect(blurb).toContain("Exodus and wilderness");
    expect(blurb).not.toContain("Egypt and the Exodus");
  });
});
