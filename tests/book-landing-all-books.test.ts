import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  LANDING_BOOK_SLUGS,
  landingOrientation,
  landingSections,
  lookDetailText,
  lookTargetGroup,
} from "@/lib/bookLanding";
import { getBookIndex, getRawBookIndex } from "@/lib/books";
import { LandingChecklist } from "@/components/book/landing/LandingChecklist";
import { personRowsForBook } from "@/lib/personProfile";
import { LandingDoors } from "@/components/book/landing/LandingDoors";
import { bundledBookBySlug } from "@/lib/scripture/bsbGenesis";

describe("one dashboard for every live book", () => {
  it("every live book has orientation rows (author and setting) in its own words", () => {
    for (const slug of LANDING_BOOK_SLUGS) {
      const o = landingOrientation(slug);
      expect(o, slug).toBeDefined();
      expect(o!.author.length, slug).toBeGreaterThan(2);
      expect(o!.setIn.length, slug).toBeGreaterThan(2);
    }
    expect(landingOrientation("ruth")).toEqual({ author: "Unknown", setIn: "The days of the judges" });
    expect(landingOrientation("genesis")?.author).toBe("Traditionally Moses");
  });

  it("every live book has a key verse, chapters, and a story timeline source", () => {
    for (const slug of LANDING_BOOK_SLUGS) {
      const book = getBookIndex(slug)!;
      expect(book, slug).toBeDefined();
      expect(book.glance?.keyVerse.ref, slug).toBeTruthy();
      expect(bundledBookBySlug(slug)?.lastChapter, slug).toBeGreaterThan(0);
      expect(getRawBookIndex(slug)!.periods.length, slug).toBeGreaterThan(0);
    }
  });

  it("a section appears only when the book has data for it", () => {
    expect(landingSections({ scenes: 8, people: 11, maps: 3, timeline: true, quiz: true })).toEqual({
      scenes: true, people: true, maps: true, timeline: true, quiz: true,
    });
    const luke = landingSections({ scenes: 0, people: 12, maps: 0, timeline: true, quiz: false });
    expect(luke).toEqual({ scenes: false, people: true, maps: false, timeline: true, quiz: false });
    expect(lookTargetGroup(luke)).toBe("people");
    expect(lookTargetGroup(landingSections({ scenes: 4, people: 0, maps: 0, timeline: false, quiz: false }))).toBe("scenes");
    expect(lookTargetGroup(landingSections({ scenes: 0, people: 0, maps: 0, timeline: false, quiz: false }))).toBeUndefined();
  });

  it("the Look door lists only what exists", () => {
    expect(lookDetailText({ scenes: 8, people: 11, maps: 3, timeline: true })).toBe("8 scenes · portraits · 3 maps · timeline");
    expect(lookDetailText({ scenes: 1, people: 2, maps: 1, timeline: true })).toBe("1 scene · portraits · 1 map · timeline");
    expect(lookDetailText({ scenes: 0, people: 12, maps: 0, timeline: true })).toBe("12 people · timeline");
    expect(lookDetailText({ scenes: 0, people: 0, maps: 0, timeline: false })).toBe("");
  });

  it("the doors hide Look when there is nothing to look at, and keep an honest Learn door with no quiz", () => {
    const none = renderToStaticMarkup(createElement(LandingDoors, { slug: "x", bookName: "X", quiz: null, lookDetail: "" }));
    expect(none).not.toContain('data-testid="landing-door-look"');
    expect(none).toContain("X quiz coming");
  });

  it("the checklist leaves out groups with no data (Luke-shaped book: no scenes, no maps, no quiz)", () => {
    const html = renderToStaticMarkup(
      createElement(LandingChecklist, {
        slug: "luke",
        bookName: "Luke",
        chapters: [{ n: 1, verses: 80 }, { n: 2, verses: 52 }],
        narratedChapters: [1],
        sections: { scenes: false, people: true, maps: false, timeline: true, quiz: false },
        scenes: [],
        people: [],
        personRows: personRowsForBook("luke", []),
        mapIds: [],
        mapsMeta: "",
        mapsContent: null,
        timelineMeta: "Life of Jesus",
        timelineContent: null,
        quiz: null,
      }),
    );
    expect(html).toContain('data-testid="landing-group-chapters"');
    expect(html).toContain('data-testid="landing-group-people"');
    expect(html).toContain('data-testid="landing-group-timeline"');
    for (const id of ["scenes", "maps", "quiz"]) expect(html).not.toContain(`data-testid="landing-group-${id}"`);
    expect(html).toContain("You can open every chapter.");
    expect(html).not.toContain("My Album");
  });
});
