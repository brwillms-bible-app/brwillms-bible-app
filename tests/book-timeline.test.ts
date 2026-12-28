import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  TIMELINE_BOOKS,
  TIMELINE_DOT_LIMIT,
  bookHeading,
  bookMapHref,
  bookTimeline,
  bookTimelineHref,
  bookTimelineWholeHref,
  buildBookTimeline,
  hasBookTimeline,
  parseReference,
  referenceRange,
  timelineHeading,
} from "@/lib/bookTimeline";
import { bibleTimeline } from "@/lib/bibleTimeline";
import { switcherBookList } from "@/lib/bookSwitcher";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("book timeline heading rule", () => {
  it("is \"The Book of [Name] timeline\" for every book, using the repo's names", () => {
    expect(TIMELINE_BOOKS).toHaveLength(66);
    const canon = switcherBookList();
    expect(TIMELINE_BOOKS.map((b) => b.slug)).toEqual(canon.map((b) => b.slug));
    expect(TIMELINE_BOOKS.map((b) => b.name)).toEqual(canon.map((b) => b.name));

    expect(timelineHeading("Ruth")).toBe("The Book of Ruth timeline");
    expect(timelineHeading("ruth")).toBe("The Book of Ruth timeline");
    expect(timelineHeading("1 Samuel")).toBe("The Book of 1 Samuel timeline");
    expect(timelineHeading("1-samuel")).toBe("The Book of 1 Samuel timeline");
    expect(timelineHeading("Titus")).toBe("The Book of Titus timeline");
    expect(timelineHeading("John")).toBe("The Book of John timeline");
    expect(timelineHeading("Genesis")).toBe("The Book of Genesis timeline");
    expect(timelineHeading("genesis")).toBe("The Book of Genesis timeline");
    expect(timelineHeading("Judges")).toBe("The Book of Judges timeline");
    expect(timelineHeading("1 Kings")).toBe("The Book of 1 Kings timeline");
    expect(timelineHeading("Psalms")).toBe("The Book of Psalms timeline");
    expect(timelineHeading("Song of Songs")).toBe("The Book of Song of Solomon timeline");
    expect(timelineHeading("song-of-solomon")).toBe("The Book of Song of Solomon timeline");
    expect(timelineHeading("2 Thessalonians")).toBe("The Book of 2 Thessalonians timeline");
    expect(timelineHeading("Romans")).toBe("The Book of Romans timeline");
    expect(bookHeading({ name: "Psalms", media: [{ id: "x", kind: "timeline", title: "Anything hand-written", blurb: "b" }] }).heading).toBe("The Book of Psalms timeline");

    for (const book of TIMELINE_BOOKS) {
      const expected = `The Book of ${book.name} timeline`;
      expect(timelineHeading(book.slug), book.slug).toBe(expected);
      expect(timelineHeading(book.name), book.name).toBe(expected);
    }
    for (const slug of ["ruth", "genesis", "deuteronomy", "joshua", "john", "exodus", "leviticus"]) {
      const t = bookTimeline(slug)!;
      expect(t.heading).toBe(timelineHeading(slug));
    }
  });

  it("does not put a summary line on the card; the heading lives on the page", () => {
    const card = src("src/components/timeline/BookTimelineCard.tsx");
    expect(card).not.toMatch(/'s story/);
    expect(card).not.toContain("btl-title");
    expect(card).not.toContain("book-timeline-card-title");
    expect(card).toContain("book-timeline-card-sub");
    expect(card).toContain("book-timeline-list-toggle");
  });
});

describe("book timeline card data", () => {
  it("Ruth: nine hand-picked events with BSB references, each tied to its scene", () => {
    const t = bookTimeline("ruth")!;
    expect(t.mode).toBe("events");
    expect(t.eventCount).toBe(9);
    expect(t.phrase).toBe("in the days of the judges");
    expect(t.phrase.toLowerCase()).not.toContain("conquest");
    expect(t.events.map((e) => e.title)).toEqual([
      "Famine in Bethlehem",
      "Elimelech's family moves to Moab",
      "Elimelech and his sons die",
      "Ruth's vow and return with Naomi",
      "Ruth gleans in Boaz's field",
      "The threshing floor",
      "Boaz at the town gate",
      "The redemption and marriage",
      "Obed is born, with the line to David",
    ]);
    expect(t.events.every((e) => e.sceneId && e.reference.startsWith("Ruth "))).toBe(true);
    expect(t.events[0]).toMatchObject({ reference: "Ruth 1:1", sceneId: "to-moab" });
    expect(t.before).toMatchObject({ slug: "judges", open: true });
    expect(t.after).toMatchObject({ slug: "1-samuel", open: true });
  });

  it("Genesis: seven sections that cover all 74 scenes in order", () => {
    const t = bookTimeline("genesis")!;
    expect(t.mode).toBe("sections");
    expect(t.eventCount).toBe(74);
    expect(t.sections!.map((s) => s.label)).toEqual(["Creation", "The Fall", "The Flood", "Babel", "Abraham", "Isaac and Jacob", "Joseph in Egypt"]);
    expect(t.sections!.flatMap((s) => s.events.map((e) => e.id))).toEqual(t.events.map((e) => e.id));
    expect(t.sections![0]!.events[0]!.id).toBe("creation-light");
    expect(t.sections![0]!.reference).toBe("Genesis 1:1-2:25");
    expect(t.before).toBeUndefined();
    expect(t.after).toMatchObject({ slug: "exodus", open: true });
  });

  it("Deuteronomy, Joshua and John use their authored sections; Deuteronomy keeps 36 events", () => {
    const d = bookTimeline("deuteronomy")!;
    expect(d.mode).toBe("sections");
    expect(d.eventCount).toBe(36);
    expect(d.phrase).toBe("in the fortieth year");
    expect(d.before).toMatchObject({ slug: "numbers", open: true });
    expect(d.after).toMatchObject({ slug: "joshua", open: true });
    expect(bookTimeline("joshua")!.sections!.length).toBeGreaterThanOrEqual(5);
    expect(bookTimeline("john")!.sections!.map((s) => s.label)).toContain("Resurrection");
    for (const slug of ["deuteronomy", "joshua", "john", "genesis"]) {
      const sections = bookTimeline(slug)!.sections!;
      expect(sections.length).toBeGreaterThanOrEqual(5);
      expect(sections.length).toBeLessThanOrEqual(10);
    }
  });

  it("agrees with the whole-Bible timeline: same scenes per book", () => {
    for (const slug of ["deuteronomy", "genesis", "joshua"]) {
      const t = bookTimeline(slug)!;
      const whole = bibleTimeline().flatMap((e) => e.books).filter((b) => b.slug === slug).flatMap((b) => b.scenes.map((s) => s.id));
      expect(t.events.map((e) => e.id).sort()).toEqual([...whole].sort());
    }
  });

  it("Luke's 83 scenes build a sectioned timeline; a book with no scenes gets one era dot and its link stays hidden", () => {
    const t = bookTimeline("luke")!;
    expect(t.mode).not.toBe("era");
    expect(t.eventCount).toBe(83);
    expect(t.sections?.length).toBeGreaterThanOrEqual(5);
    expect(t.events.every((e) => e.id.startsWith("luke-"))).toBe(true);
    expect(bookTimeline("nope")).toBeNull();
    expect(bookTimeline(undefined)).toBeNull();
    expect(hasBookTimeline([])).toBe(false);
    expect(hasBookTimeline([{ status: "soon" } as never])).toBe(false);
    expect(hasBookTimeline([{ status: "built" } as never])).toBe(true);
  });

  it("scales by the data: up to 12 events one dot each, more than 12 sections (automatic split when none are authored)", () => {
    const scene = (i: number, ch: number) => ({
      id: `s${i}`, title: `Scene ${i}`, reference: `Test ${ch}:1-5`, canonicalRef: "", order: i, era: "e", palette: "clay" as const,
      timelineId: "exodus", castIds: [], thumbnail: "", status: "built" as const,
    });
    const make = (n: number) => buildBookTimeline({ slug: "test", name: "Test", timelineIds: ["exodus"], scenes: Array.from({ length: n }, (_, i) => scene(i + 1, Math.floor(i / 2) + 1)) });
    expect(make(3).mode).toBe("events");
    expect(make(TIMELINE_DOT_LIMIT).mode).toBe("events");
    for (const n of [13, 20, 40, 80]) {
      const t = make(n);
      expect(t.mode).toBe("sections");
      expect(t.sections!.length).toBeGreaterThanOrEqual(5);
      expect(t.sections!.length).toBeLessThanOrEqual(10);
      expect(t.sections!.flatMap((s) => s.events).length).toBe(n);
      expect(t.sections![0]!.label).toMatch(/^Chapters? \d/);
    }
    expect(make(3).phrase).toBe("during the exodus");
  });

  it("parses and joins BSB references", () => {
    expect(parseReference("Genesis 27:41-28:9")).toMatchObject({ c1: 27, v1: 41, c2: 28, v2: 9 });
    expect(parseReference("Ruth 1:1")).toMatchObject({ c1: 1, v1: 1, c2: 1, v2: 1 });
    expect(parseReference("nope")).toBeNull();
    expect(referenceRange("Genesis 1:1-5", "Genesis 2:1-25")).toBe("Genesis 1:1-2:25");
    expect(referenceRange("Ruth 1:1-5", "Ruth 1:6-18")).toBe("Ruth 1:1-18");
  });

  it("only enabled neighbors are tappable and nothing invents dates", () => {
    const view = src("src/components/timeline/BookTimelineView.tsx");
    expect(view).toContain("Not open yet");
    // Neighbor cards show only the kicker and the book name (Barry, Dec 19, 2026).
    expect(view).not.toContain(">See the timeline<");
    expect(view).toContain("bookTimelineHref(other.slug)");
    expect(view).toContain("other.open ?");
    for (const f of [view, src("src/components/timeline/BookTimelineCard.tsx")]) expect(f).not.toMatch(/\b(year|BC|AD)\b/);
    const list = switcherBookList();
    expect(list.length).toBe(66);
  });

  it("wires the screens: link, card, zoom-out, back to #hub-map, and back to the book timeline", () => {
    expect(bookTimelineHref("deuteronomy")).toBe("/timeline?book=deuteronomy");
    expect(bookTimelineWholeHref("deuteronomy")).toBe("/timeline?book=deuteronomy&view=whole#you-are-here");
    expect(bookMapHref("ruth")).toBe("/book/ruth#hub-map");
    const view = src("src/components/timeline/BookTimelineView.tsx");
    expect(view).toContain("bookMapHref(slug)");
    expect(view).toContain("See the whole story");
    expect(view.indexOf("<BookTimelineCard")).toBeLessThan(view.indexOf("book-timeline-zoom-out"));
    const card = src("src/components/timeline/BookTimelineCard.tsx");
    expect(card).toContain("List");
    expect(card).toContain("aria-expanded");
    expect(card).toContain("All sections");
    const css = src("src/app/friday-fixes.css");
    expect(css).toMatch(/\.btl-card \{[^}]*height: 96px;[^}]*max-height: 104px;/);
    const whole = src("src/components/timeline/BibleTimelineView.tsx");
    // Retired standalone page (Dec 28, 2026): the whole-Bible "You are here" Back goes to the hub Timeline group.
    expect(whole).not.toContain("bookTimelineHref(hereSlug)");
    expect(whole).toContain("`/book/${hereSlug}#timeline`");
    const page = src("src/app/timeline/page.tsx");
    expect(page).toContain("redirect(`/book/${book.slug}");
    expect(page).toContain("#timeline`);");
    const hub = src("src/components/book/landing/HubBookTimeline.tsx");
    expect(hub).toContain("<BookTimelineEras");
    expect(src("src/components/book/landing/BookLanding.tsx")).toContain("<HubBookTimeline slug={book.slug} />");
    expect(src("src/lib/readingEscapeLinks.ts")).toContain("bookTimelineWholeHref(slug)");
    expect(whole).toContain("You are here");
    expect(whole).toContain("const openProps = isHere ? { open: true } : {};");
    const map = src("src/components/book/JourneyOverviewMap.tsx");
    expect(map.indexOf("book-timeline-link")).toBeGreaterThan(map.indexOf("{activeMap.context}"));
    expect(map.indexOf("book-timeline-link")).toBeLessThan(map.indexOf("<MapCanvas"));
    expect(src("src/components/book/BookHubClient.tsx")).toContain("jumpToHubSection(id");
  });
});

describe("era-grouped timeline (Genesis only)", () => {
  const ERAS: [string, string, number][] = [
    ["creation", "Creation", 5],
    ["fall", "The Fall", 4],
    ["flood", "The Flood", 5],
    ["babel", "Babel", 3],
    ["abraham", "Abraham", 17],
    ["isaac-jacob", "Isaac and Jacob", 24],
    ["joseph", "Joseph in Egypt", 16],
  ];

  it("Genesis is grouped by era, in order, with the agreed scene counts", () => {
    const t = bookTimeline("genesis")!;
    expect(t.grouping).toBe("eras");
    expect(t.sections!.map((s) => [s.id, s.label, s.events.length])).toEqual(ERAS);
    expect(t.sections!.reduce((n, s) => n + s.events.length, 0)).toBe(74);
  });

  it("only a book whose data asks for eras gets era grouping; others never invent them", () => {
    const flagged = TIMELINE_BOOKS.filter((b) => bookTimeline(b.slug)?.grouping === "eras").map((b) => b.slug);
    expect(flagged).toEqual(["genesis"]);
    for (const slug of ["exodus", "leviticus", "deuteronomy", "joshua", "john"]) {
      const t = bookTimeline(slug)!;
      expect(t.grouping, slug).toBeUndefined();
      expect(t.mode).toBe("sections");
    }
    expect(bookTimeline("ruth")!.grouping).toBeUndefined();
    expect(bookTimeline("luke")!.grouping).toBeUndefined();
  });

  it("grouping needs resolvable authored sections: the flag alone does nothing", () => {
    const events = Array.from({ length: 14 }, (_, i) => ({ id: `e${i}`, title: `E${i}`, reference: `Test 1:${i + 1}`, sceneId: `s${i}` }));
    const mk = (extra: object) =>
      buildBookTimeline({ slug: "x", name: "X", scenes: [], timelineIds: [], timelineEvents: events, timelineGrouping: "eras", ...extra } as never);
    expect(mk({}).grouping).toBeUndefined();
    expect(mk({ timelineSections: [{ id: "a", label: "A", fromSceneId: "nope" }] }).grouping).toBeUndefined();
  });

  it("the page renders era sections for Genesis and the compact card for everyone else", () => {
    const view = src("src/components/timeline/BookTimelineView.tsx");
    expect(view).toContain('timeline.grouping === "eras"');
    expect(view).toContain("<BookTimelineEras");
    expect(view).toContain("<BookTimelineCard");
    expect(view).toContain("book-timeline-zoom-out");
    expect(view).toContain("Neighbor side=\"before\"");
    expect(view).toContain("Neighbor side=\"after\"");
    const eras = src("src/components/timeline/BookTimelineEras.tsx");
    expect(eras).toContain("book-timeline-dot-");
    expect(eras).toContain("/scene/");
    expect(eras).toContain("<h2");
  });

  it("chips are at least 44px tall, wrap long titles, and use the app palette", () => {
    const css = src("src/app/friday-fixes.css");
    const chip = /\.bte-chip \{([^}]*)\}/.exec(css)![1]!;
    expect(chip).toMatch(/min-height:\s*44px/);
    expect(/\.bte-txt \{([^}]*)\}/.exec(css)![1]).toMatch(/overflow-wrap:\s*anywhere/);
    for (const hex of ["#a5502e", "#2f6f6a", "#3d6b3a", "#c9a24a"]) expect(css).toContain(hex);
    expect(css).toMatch(/@media \(min-width: 1800px\)[\s\S]*repeat\(12, minmax\(0, 1fr\)\)/);
    expect(css).toContain('html[data-theme="night"] .book-timeline-page.is-eras');
  });
});

describe("book timeline neighbor labels", () => {
  it("labels the neighbor books 'Previous book' and 'Next book', with no middle 'Here' card", async () => {
    const view = src("src/components/timeline/BookTimelineView.tsx");
    expect(view).toContain('side === "before" ? "Previous book" : "Next book"');
    expect(view).not.toMatch(/\? "Before" : "After"/);
    expect(view).not.toContain("book-timeline-here");
    expect(view).not.toContain('<span className="kicker">Here</span>');

    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { BookTimelineView } = await import("@/components/timeline/BookTimelineView");
    const timeline = bookTimeline("exodus");
    expect(timeline).not.toBeNull();
    const html = renderToStaticMarkup(createElement(BookTimelineView, { timeline: timeline! }));
    const before = /data-testid="book-timeline-before"[\s\S]*?<\/(a|span)>/.exec(html)?.[0] ?? "";
    const after = /data-testid="book-timeline-after"[\s\S]*?<\/(a|span)>/.exec(html)?.[0] ?? "";
    expect(before).toContain(">Previous book<");
    expect(after).toContain(">Next book<");
    expect(html).not.toMatch(/class="kicker">(Before|After)</);
    expect(html).not.toContain("book-timeline-here");
    expect(html).not.toMatch(/class="kicker">Here</);
    expect(html).not.toContain(">See the timeline<");
    const nav = /<nav class="book-timeline-neighbors[\s\S]*?<\/nav>/.exec(html)?.[0] ?? "";
    expect(nav).toContain('data-testid="book-timeline-before"');
    expect(nav).toContain('data-testid="book-timeline-after"');
    expect((nav.match(/book-timeline-neighbor is-/g) ?? []).length).toBe(2);

    // First book on the timeline: only the Next book card, marked as a single-card row.
    const genesis = bookTimeline("genesis")!;
    const gHtml = renderToStaticMarkup(createElement(BookTimelineView, { timeline: genesis }));
    expect(gHtml).toContain('class="book-timeline-neighbors is-single"');
    expect(gHtml).not.toContain('data-testid="book-timeline-before"');
    expect(gHtml).toContain('data-testid="book-timeline-after"');
  });
});
