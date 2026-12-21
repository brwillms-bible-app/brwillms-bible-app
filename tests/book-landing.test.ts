import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  LANDING_BOOK_SLUGS,
  LISTEN_COMING_LABEL,
  LISTEN_COMING_SR,
  bookContinueTarget,
  countMark,
  groupForHash,
  groupProgress,
  finishedChapterCount,
  openedMapCount,
  hasLandingPage,
  landingOrientation,
  learnDoor,
  readButton,
} from "@/lib/bookLanding";
import { LAST_SCENE_STORAGE_KEY, RESUME_WINDOW_MS, resumeBootScript } from "@/lib/continueProgress";
import { getBookIndex, hubHrefForBook, listBookSlugs } from "@/lib/books";
import { findChapterAudio } from "@/lib/speech/audioMap";
import { getTriviaSet, triviaHref } from "@/lib/trivia";
import { bundledBookBySlug } from "@/lib/scripture/bsbGenesis";
import { LandingDoors } from "@/components/book/landing/LandingDoors";
import { LandingChecklist } from "@/components/book/landing/LandingChecklist";
import { personRowsForBook } from "@/lib/personProfile";
import { BackButton } from "@/components/BackButton";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const LANDING_FILES = [
  "src/lib/bookLanding.ts",
  "src/components/book/landing/BookLanding.tsx",
  "src/components/book/landing/LandingDoors.tsx",
  "src/components/book/landing/LandingChecklist.tsx",
  "src/components/book/landing/LandingPeople.tsx",
  "src/components/book/landing/ReadContinueButton.tsx",
  "src/components/book/landing/useLandingProgress.ts",
];

describe("book landing: every live book", () => {
  it("every live book uses the Listen, Learn, Look landing page", () => {
    expect([...LANDING_BOOK_SLUGS].sort()).toEqual(
      ["1-chronicles","1-corinthians","1-john","1-kings","1-peter","1-samuel","1-thessalonians","1-timothy","2-chronicles","2-corinthians","2-john","2-kings","2-peter","2-samuel","2-thessalonians","2-timothy","3-john","acts","amos","colossians","daniel","deuteronomy","ecclesiastes","ephesians","esther","exodus","ezekiel","ezra","galatians","genesis","habakkuk","haggai","hebrews","hosea","isaiah","james","jeremiah","job","joel","john","jonah","joshua","jude","judges","lamentations","leviticus","luke","malachi","mark","matthew","micah","nahum","nehemiah","numbers","obadiah","philemon","philippians","proverbs","psalms","revelation","romans","ruth","song-of-solomon","titus","zechariah","zephaniah"],
    );
    for (const slug of LANDING_BOOK_SLUGS) expect(hasLandingPage(slug)).toBe(true);
    // Any book the app lists must have a landing page (a new enabled book fails here until it is added).
    for (const slug of listBookSlugs()) expect(hasLandingPage(slug), slug).toBe(true);
    // Books that are not enabled stay off.
    expect(listBookSlugs()).toHaveLength(66);
    expect(hasLandingPage(undefined)).toBe(false);
  });

  it("the book route switches to the landing page through hasLandingPage", () => {
    const page = src("src/app/book/[slug]/page.tsx");
    expect(page).toContain("if (hasLandingPage(book.slug))");
    expect(page).toContain("<BookLanding");
  });

  it("uses the promoted book title: h1 Ruth, subtitle A Story of Kindness, testament pill as the only eyebrow", () => {
    const landing = src("src/components/book/landing/BookLanding.tsx");
    expect(landing).toContain("title={book.name}");
    expect(landing).toContain("subtitle={book.subtitle}");
    expect(landing).toContain('eyebrow={<span className="pill">{intro.testament}</span>}');
    const ruth = getBookIndex("ruth")!;
    expect(ruth.name).toBe("Ruth");
    expect(ruth.subtitle).toBe("A Story of Kindness");
    expect(landingOrientation("ruth")).toEqual({ author: "Unknown", setIn: "The days of the judges" });
    expect(ruth.glance?.keyVerse.ref).toBe("Ruth 1:16");
  });
});

describe("Read / Continue button", () => {
  it("reads Ruth from chapter 1 when there is no saved place in Ruth", () => {
    expect(readButton("ruth", "Ruth", bookContinueTarget("ruth", null))).toEqual({ kind: "read", label: "Read Ruth", href: "/book/ruth/1" });
    // A saved place in another book does not turn Ruth's button into Continue.
    const genesis = { sceneId: "", at: Date.now(), href: "/book/genesis/3#v4", verse: 4 };
    expect(bookContinueTarget("ruth", genesis)).toBeNull();
  });

  it("becomes Continue Ruth N at the saved chapter and verse", () => {
    const last = { sceneId: "", at: Date.now(), href: "/book/ruth/2#v7", verse: 7 };
    const target = bookContinueTarget("ruth", last);
    expect(target?.chapter).toBe(2);
    expect(target?.href).toMatch(/^\/book\/ruth\/2#v7$/);
    expect(readButton("ruth", "Ruth", target)).toMatchObject({ kind: "continue", label: "Continue Ruth 2" });
  });

  it("maps a saved Ruth scene to its chapter, like Home's resume", () => {
    const target = bookContinueTarget("ruth", { sceneId: "ruth-gleans", at: Date.now() });
    expect(target?.chapter).toBe(2);
    expect(readButton("ruth", "Ruth", target).label).toBe("Continue Ruth 2");
  });
});

describe("doors", () => {
  it("Listen is honest: Ruth and Joshua have recorded chapter narration; with no listen link the door says narration coming", () => {
    for (let n = 1; n <= 4; n++) expect(findChapterAudio("Ruth", n)).toBeDefined();
    for (let n = 1; n <= 24; n++) expect(findChapterAudio("Joshua", n), "Joshua " + n).toBeDefined();
    const html = renderToStaticMarkup(
      createElement(LandingDoors, { slug: "joshua", bookName: "Joshua", quiz: { total: 15 }, lookDetail: "12 scenes · timeline" }),
    );
    expect(html).toContain(LISTEN_COMING_LABEL);
    expect(html).toContain(`aria-label="${LISTEN_COMING_SR}"`);
    expect(html).toContain(">Coming<");
    expect(html).toMatch(/<button[^>]*data-testid="landing-door-listen"/);
    expect(html).toContain('aria-expanded="false"');
  });

  it("Learn opens the built Ruth quiz (15 questions) and says already taken + Retake in words, never a padlock", () => {
    const set = getTriviaSet("ruth");
    expect(set?.questions.length).toBe(15);
    expect(fs.existsSync(path.join(root, "src/app/trivia/[slug]/page.tsx"))).toBe(true);
    const fresh = learnDoor("ruth", "Ruth", { total: 15 }, {});
    expect(fresh).toMatchObject({ kind: "fresh", title: "The Ruth quiz", detail: "15 questions · before and after reading", href: triviaHref("ruth") });
    const taken = learnDoor("ruth", "Ruth", { total: 15 }, { before: { score: 9, total: 15, at: 1 } });
    expect(taken.kind).toBe("taken");
    expect(taken.detail).toContain("already taken (9 of 15)");
    expect(taken.action).toBe("Retake");
    for (const door of [fresh, taken]) expect(JSON.stringify(door)).not.toMatch(/🔒|lock/i);
    const html = renderToStaticMarkup(
      createElement(LandingDoors, { slug: "ruth", bookName: "Ruth", quiz: { total: 15 }, lookDetail: "x" }),
    );
    expect(html).toContain('href="/trivia/ruth"');
  });

  it("Learn without a quiz is honest and links nowhere", () => {
    const none = learnDoor("genesis", "Genesis", null, undefined);
    expect(none).toMatchObject({ kind: "none", title: "Genesis quiz coming" });
    expect(none.href).toBeUndefined();
    const html = renderToStaticMarkup(createElement(LandingDoors, { slug: "x", bookName: "X", quiz: null, lookDetail: "x" }));
    expect(html).not.toContain('href="/trivia/');
  });

  it("Look jumps to the open scenes, and old book-page anchors still open their group", () => {
    expect(groupForHash("#look")).toBe("scenes");
    expect(groupForHash("#hub-map")).toBe("maps");
    expect(groupForHash("#hub-cast")).toBe("people");
    expect(groupForHash("#nope")).toBeUndefined();
  });
});

describe("In this book checklist", () => {
  const ruth = getBookIndex("ruth")!;
  const bundled = bundledBookBySlug("ruth")!;
  const html = renderToStaticMarkup(
    createElement(LandingChecklist, {
      slug: "ruth",
      bookName: "Ruth",
      chapters: Array.from({ length: bundled.lastChapter }, (_, i) => ({ n: i + 1, verses: bundled.counts[i + 1] })),
      sections: { scenes: true, people: true, maps: true, timeline: true, quiz: true },
      scenes: ruth.scenes.map((s) => ({ id: s.id, title: s.title, reference: s.reference, thumbnail: s.thumbnail, status: s.status })),
      people: ruth.cast.map((p) => ({ id: p.id, name: p.name, role: p.role, cardId: p.cardId })),
      personRows: personRowsForBook("ruth", ruth.cast.map((p) => ({ id: p.id, name: p.name, role: p.role, cardId: p.cardId }))),
      mapIds: ["ruth-region", "ruth-moab-bethlehem", "ruth-bethlehem"],
      mapsMeta: "3 maps",
      mapsContent: null,
      timelineMeta: "Ruth's Time",
      timelineContent: null,
      quiz: { total: 15 },
    }),
  );

  it("lists all six groups, collapsed, with the open line and no padlocks", () => {
    for (const id of ["chapters", "scenes", "people", "maps", "timeline", "quiz"]) {
      expect(html).toContain(`data-testid="landing-group-${id}"`);
    }
    expect(html).toContain("Everything is open. You can pick any path first.");
    expect(html).toContain("4 chapters to read · Ruth 1–4");
    expect(html).toContain("8 illustrated scenes");
    expect(html).not.toContain('aria-expanded="true"');
    expect(html).not.toMatch(/🔒|padlock/i);
  });

  it("shows progress counts on group headers, a finished hint, and no radio-style rings", () => {
    expect(html).toContain("✓ means finished.");
    expect(html).toContain("0/4");
    expect(html).toContain("0/8");
    expect(html).toContain("0 of 4 chapters finished");
    expect(html).toContain("0 of 8 scenes read");
    expect(html).toContain("0 of ");
    expect(html).toContain("cards earned");
    expect(html).toContain("0 of 3 maps opened");
    expect(html).toContain("Timeline not viewed yet");
    expect(html).toContain("Quiz not taken");
    expect(html).toContain('data-progress="count"');
    expect(html).not.toContain('data-progress="done"');
    expect(html).not.toContain('data-mark="open"');
    expect(html).not.toContain('data-mark="done"');
    expect(html).not.toContain("landing-mark");
    expect(countMark(0, 8)).toBe("open");
    expect(countMark(3, 8)).toBe("open");
    expect(countMark(8, 8)).toBe("done");
    expect(countMark(0, 0)).toBe("open");
  });

  it("turns a finished count into a check, and counts chapters and opened maps from stored keys", () => {
    const mid = groupProgress(3, 4, "3 of 4 chapters finished", "All chapters finished");
    expect(mid).toEqual({
      done: 3,
      total: 4,
      complete: false,
      countText: "3/4",
      label: "3 of 4 chapters finished",
    });
    const done = groupProgress(8, 8, "8 of 8 scenes read", "All scenes read");
    expect(done.complete).toBe(true);
    expect(done.countText).toBe("8/8");
    expect(done.label).toBe("All scenes read");
    const quiz = groupProgress(1, 1, "Quiz not taken", "Quiz taken");
    expect(quiz.complete).toBe(true);
    expect(quiz.label).toBe("Quiz taken");
    expect(finishedChapterCount(["ruth:1", "ruth:2", "ruth:3", "genesis:1"], "ruth", [1, 2, 3, 4])).toBe(3);
    expect(openedMapCount(["ruth-region", "other"], ["ruth-region", "ruth-moab-bethlehem", "ruth-bethlehem"])).toBe(1);
  });

  it("has no per-scene rings or read tags in the scene list markup", () => {
    const checklist = src("src/components/book/landing/LandingChecklist.tsx");
    expect(checklist).toContain("Next unread scene");
    expect(checklist).not.toMatch(/Mark mark=\{done \? "done" : "open"\}/);
    expect(checklist).not.toContain("✓ Read");
    expect(html).not.toMatch(/landing-scene-link[\s\S]*landing-progress/);
  });

  it("people are tappable rows with portraits or monograms; unearned non-person cards stay teal silhouettes", () => {
    const checklist = src("src/components/book/landing/LandingChecklist.tsx");
    expect(checklist).not.toMatch(/TradingCard|🔒/);
    const people = src("src/components/book/landing/LandingPeople.tsx");
    expect(people).toContain("<CardSilhouette />");
    expect(people).toContain("In album");
    const css = src("src/app/book-landing.css");
    expect(css).toMatch(/\.landing-other-art \.card-silhouette[^{]*\{[^}]*color: var\(--accent2\)/);
  });
});

describe("palette-safe styling and tap targets", () => {
  it("book-landing.css uses palette variables only (no hard-coded colors) and 44px+ controls", () => {
    const css = src("src/app/book-landing.css");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/rgba?\(/);
    expect(css).toMatch(/\.landing-door \{[^}]*min-height: 76px/);
    expect(css).toMatch(/\.landing-read-btn \{[^}]*min-height: 56px/);
    expect(css).toMatch(/\.landing-group-head \{[^}]*min-height: 56px/);
    expect(css).toMatch(/\.landing-note-close \{[^}]*min-height: 44px/);
  });

  it("no landing file shows a padlock or hard-codes a color", () => {
    for (const file of LANDING_FILES) {
      const text = src(file);
      expect(text, file).not.toContain("🔒");
      expect(text.replace(/var\(--card\)/g, ""), file).not.toMatch(/"#[0-9a-fA-F]{3,8}"/);
    }
  });
});

describe("navigation", () => {
  it("timeline and the home book list open /book/ruth", () => {
    expect(hubHrefForBook("Ruth")).toBe("/book/ruth");
    expect(src("src/components/timeline/BibleTimelineView.tsx")).toContain("href={`/book/${book.slug}`}");
  });

  it("the reader's back arrow (← Ruth) always links to /book/ruth, not browser history", () => {
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    expect(chapter).toContain("const hub = `/book/${book.slug}`;");
    expect(chapter).toContain("<BackButton href={back.href} label={back.label} />");
    const back = src("src/components/BackButton.tsx");
    expect(back).not.toMatch(/router\.back|history\.back/);
    const html = renderToStaticMarkup(createElement(BackButton, { href: "/book/ruth", label: "Ruth" }));
    expect(html).toContain('href="/book/ruth"');
    expect(html).toContain('aria-label="Back to Ruth"');
    expect(html).toContain("←</span> Back to Ruth");
  });

  describe("four-hour resume is unchanged and the back arrow still reaches the landing page", () => {
    afterEach(() => undefined);
    function boot(opts: { path: string; referrer?: string; last: unknown; standalone?: boolean }) {
      let replaced: string | undefined;
      const store: Record<string, string> = { [LAST_SCENE_STORAGE_KEY]: JSON.stringify(opts.last) };
      vm.runInNewContext(resumeBootScript(), {
        location: { pathname: opts.path, search: "", hash: "", origin: "https://emmaus.example", replace: (h: string) => (replaced = h) },
        document: { referrer: opts.referrer ?? "" },
        localStorage: { getItem: (k: string) => store[k] ?? null },
        window: { matchMedia: () => ({ matches: Boolean(opts.standalone) }), navigator: {} },
        URL,
      });
      return replaced;
    }
    const last = { sceneId: "", at: Date.now() - 60_000, href: "/book/ruth/2#v7", verse: 7 };

    it("RESUME_WINDOW_MS is still four hours", () => {
      expect(RESUME_WINDOW_MS).toBe(4 * 60 * 60 * 1000);
    });

    it("a fresh launch inside the window still skips to the last verse", () => {
      expect(boot({ path: "/", last })).toBe("/book/ruth/2#v7");
    });

    it("after the auto-resume, tapping ← Ruth (same-origin) opens /book/ruth with no redirect, even as an installed app", () => {
      expect(boot({ path: "/book/ruth", referrer: "https://emmaus.example/book/ruth/2", last })).toBeUndefined();
      expect(boot({ path: "/book/ruth", referrer: "https://emmaus.example/book/ruth/2", last, standalone: true })).toBeUndefined();
    });
  });
});
