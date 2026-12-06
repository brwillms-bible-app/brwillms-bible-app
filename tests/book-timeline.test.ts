import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { bookHeading, bookTimeline, bookTimelineHref, bookTimelineWholeHref, bookMapHref, hasBookTimeline } from "@/lib/bookTimeline";
import { bibleTimeline } from "@/lib/bibleTimeline";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("book-scoped timeline data", () => {
  it("Deuteronomy: The Fortieth Year, exodus era, 36 scenes in story order, neighbors Numbers and Joshua", () => {
    const t = bookTimeline("deuteronomy")!;
    expect(t.heading).toBe("The Fortieth Year");
    expect(t.eras.map((e) => e.period.id)).toEqual(["exodus"]);
    expect(t.eras[0]!.period.label).toBe("Egypt and the Exodus");
    expect(t.sceneCount).toBe(36);
    expect(t.eras[0]!.scenes.map((s) => s.position)).toEqual(Array.from({ length: 36 }, (_, i) => i + 1));
    expect(t.eras[0]!.scenes[0]!.title).toBe("The Words Moses Spoke");
    expect(t.before).toMatchObject({ slug: "numbers", name: "Numbers", open: false });
    expect(t.after).toMatchObject({ slug: "joshua", name: "Joshua", open: true });
  });

  it("Ruth: Ruth's Time with Judges and 1 Samuel not open yet", () => {
    const t = bookTimeline("ruth")!;
    expect(t.heading).toBe("Ruth's Time");
    expect(t.before).toMatchObject({ slug: "judges", open: false });
    expect(t.after).toMatchObject({ slug: "1-samuel", open: false });
  });

  it("books without a timeline blurb use '{Book} in order' and still show the link (Joshua, John)", () => {
    expect(bookTimeline("joshua")!.heading).toBe("Joshua in order");
    expect(bookTimeline("john")!.heading).toBe("John in order");
    expect(bookTimeline("joshua")!.blurb.length).toBeGreaterThan(0);
    expect(bookHeading({ name: "Judges", media: [] }).heading).toBe("Judges in order");
  });

  it("Genesis spans its three eras in story order", () => {
    const t = bookTimeline("genesis")!;
    expect(t.eras.map((e) => e.period.id)).toEqual(["primeval", "patriarchs", "egypt-sojourn"]);
    const flat = t.eras.flatMap((e) => e.scenes.map((s) => s.position));
    expect(flat).toEqual([...flat].sort((a, b) => a - b));
    expect(t.before).toBeUndefined();
    expect(t.after).toMatchObject({ slug: "exodus", open: true });
  });

  it("agrees with the whole-Bible timeline: same scenes per book and era", () => {
    for (const slug of ["deuteronomy", "ruth", "genesis", "joshua"]) {
      const t = bookTimeline(slug)!;
      for (const era of t.eras) {
        const whole = bibleTimeline().find((e) => e.period.id === era.period.id)!.books.find((b) => b.slug === slug)!;
        expect(era.scenes.map((s) => s.id)).toEqual(whole.scenes.map((s) => s.id));
      }
    }
  });

  it("has no timeline (and no link) for a book with no scenes, or an unknown slug", () => {
    expect(bookTimeline("luke")).toBeNull();
    expect(bookTimeline("nope")).toBeNull();
    expect(bookTimeline(undefined)).toBeNull();
    expect(hasBookTimeline([])).toBe(false);
    expect(hasBookTimeline([{ status: "soon" } as never])).toBe(false);
    expect(hasBookTimeline([{ status: "built" } as never])).toBe(true);
  });

  it("only enabled neighbors are tappable and nothing invents dates", () => {
    const view = src("src/components/timeline/BookTimelineView.tsx");
    expect(view).toContain("Not open yet");
    expect(view).toContain("Open the book");
    expect(view).toContain("other.open ?");
    expect(view).not.toMatch(/\b(year|BC|AD)\b/);
  });

  it("wires the three screens: link, back to #hub-map, zoom-out and back to the book timeline", () => {
    expect(bookTimelineHref("deuteronomy")).toBe("/timeline?book=deuteronomy");
    expect(bookTimelineWholeHref("deuteronomy")).toBe("/timeline?book=deuteronomy&view=whole#you-are-here");
    expect(bookMapHref("ruth")).toBe("/book/ruth#hub-map");
    const view = src("src/components/timeline/BookTimelineView.tsx");
    expect(view).toContain("bookMapHref(slug)");
    expect(view).toContain("See the whole story");
    const whole = src("src/components/timeline/BibleTimelineView.tsx");
    expect(whole).toContain("bookTimelineHref(hereSlug)");
    expect(whole).toContain("You are here");
    expect(whole).toContain("const openProps = isHere ? { open: true } : {};");
    expect(whole).toContain('id={hereAnchor ? "you-are-here" : undefined}');
    const map = src("src/components/book/JourneyOverviewMap.tsx");
    expect(map.indexOf("book-timeline-link")).toBeGreaterThan(map.indexOf("{activeMap.context}"));
    expect(map.indexOf("book-timeline-link")).toBeLessThan(map.indexOf("<MapCanvas"));
    expect(map).toContain("See the timeline");
    const hub = src("src/components/book/BookHubClient.tsx");
    expect(hub).toContain("jumpToHubSection(id");
  });
});
