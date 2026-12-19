import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  FOLLOW_RESUME_MS,
  PROGRAMMATIC_QUIET_MS,
  RESIZE_SUPPRESS_MS,
  SHORT_VIEWPORT_HEIGHT,
  comfortBand,
  followBehavior,
  followScrollTop,
  isScrollKey,
  isShortViewport,
  isWindowScrollOnInnerScroller,
  lineLeftComfortBand,
  measureViewportChrome,
  planFollowScroll,
  intersectReadableArea,
  prefersReducedMotion,
  readableArea,
  shouldClearProgrammatic,
  shouldPauseFollow,
  shouldRecenterOnViewportChange,
  viewportBox,
} from "@/lib/speech/readAlongFollow";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

const idle = { suppressPause: false, pointerDown: false, touchActive: false };

describe("read-along auto-follow geometry", () => {
  it("builds a 28–50% comfort band in the readable area and targets the upper middle", () => {
    const area = readableArea(0, 1000, 100, 100); // 800px readable, from 100 to 900
    expect(area.top).toBe(100);
    expect(area.height).toBe(800);
    expect(area.bottom).toBe(900);
    const band = comfortBand(area);
    expect(band.start).toBe(100 + 800 * 0.28);
    expect(band.end).toBe(100 + 800 * 0.5);
    expect(band.target).toBe(100 + 800 * 0.38);
  });

  it("keeps a centered 35–65% comfort band when the readable area is short", () => {
    expect(isShortViewport(SHORT_VIEWPORT_HEIGHT)).toBe(false);
    expect(isShortViewport(SHORT_VIEWPORT_HEIGHT - 1)).toBe(true);
    const area = readableArea(0, 390, 0, 0);
    expect(area.height).toBe(390);
    const band = comfortBand(area);
    expect(band.start).toBe(390 * 0.25);
    expect(band.end).toBe(390 * 0.55);
    expect(band.target).toBe(390 * 0.4);
    expect(lineLeftComfortBand(180, 220, band)).toBe(false);
    expect(lineLeftComfortBand(20, 60, band)).toBe(true);
    expect(lineLeftComfortBand(300, 340, band)).toBe(true);
  });

  it("only requests a follow scroll after the line leaves the comfort band", () => {
    const band = comfortBand(readableArea(0, 1000, 0, 0));
    // 28–50% of 0–1000 is 280–500
    expect(lineLeftComfortBand(400, 450, band)).toBe(false);
    expect(lineLeftComfortBand(100, 200, band)).toBe(true);
    expect(lineLeftComfortBand(700, 780, band)).toBe(true);
    expect(lineLeftComfortBand(300, 400, band)).toBe(false);
    expect(followScrollTop(200, 700, 400)).toBe(500);
    expect(followScrollTop(0, 100, 400)).toBe(0);
  });

  it("accounts for top and bottom chrome, including a floating follow pill, and uses instant scrolling only when motion is reduced", () => {
    const chrome = measureViewportChrome(
      [
        { top: 0, bottom: 80 },
        { top: 900, bottom: 1000 },
      ],
      1000,
    );
    expect(chrome.top).toBe(80);
    expect(chrome.bottom).toBe(100);
    // Pill sits above the bottom edge (chapter/scene pages use bottom: 72px).
    const withPill = measureViewportChrome([{ top: 274, bottom: 318 }], 390);
    expect(withPill.bottom).toBe(390 - 274);
    const visual = measureViewportChrome([{ top: 40, bottom: 100 }], 300, 40);
    expect(visual.top).toBe(60);
    expect(prefersReducedMotion({ matches: true })).toBe(true);
    expect(prefersReducedMotion({ matches: false })).toBe(false);
    expect(followBehavior(true)).toBe("auto");
    expect(followBehavior(false)).toBe("smooth");
    expect(followBehavior(false, true)).toBe("smooth");
    expect(followBehavior(true, true)).toBe("auto");
    expect(FOLLOW_RESUME_MS).toBe(4000);
  });

  it("prefers the visual viewport box when one is available", () => {
    expect(viewportBox({ height: 320, offsetTop: 24 }, 390)).toEqual({ top: 24, height: 320 });
    expect(viewportBox(null, 390)).toEqual({ top: 0, height: 390 });
    expect(viewportBox(undefined, 390)).toEqual({ top: 0, height: 390 });
  });
});

describe("read-along auto-follow pause rules", () => {
  it("does not pause on a bare scroll event", () => {
    expect(shouldPauseFollow({ type: "scroll" }, idle)).toBe(false);
  });

  it("pauses on wheel, scroll keys, and a moving touch or pointer", () => {
    expect(shouldPauseFollow({ type: "wheel" }, idle)).toBe(true);
    expect(shouldPauseFollow({ type: "keydown", key: "PageDown" }, idle)).toBe(true);
    expect(shouldPauseFollow({ type: "keydown", key: "ArrowDown" }, idle)).toBe(true);
    expect(shouldPauseFollow({ type: "keydown", key: " " }, idle)).toBe(true);
    expect(shouldPauseFollow({ type: "keydown", key: "a" }, idle)).toBe(false);
    expect(isScrollKey("Home")).toBe(true);
    expect(
      shouldPauseFollow({ type: "touchmove", movement: 12 }, { ...idle, touchActive: true }),
    ).toBe(true);
    expect(
      shouldPauseFollow({ type: "touchmove", movement: 2 }, { ...idle, touchActive: true }),
    ).toBe(false);
    expect(shouldPauseFollow({ type: "touchmove", movement: 20 }, idle)).toBe(false);
    expect(
      shouldPauseFollow({ type: "pointermove", movement: 12 }, { ...idle, pointerDown: true }),
    ).toBe(true);
    expect(
      shouldPauseFollow({ type: "scroll" }, { ...idle, pointerDown: true }),
    ).toBe(true);
    expect(
      shouldPauseFollow({ type: "scroll" }, { ...idle, touchActive: true }),
    ).toBe(true);
  });

  it("ignores pause signals during the resize suppression window", () => {
    const suppressed = { ...idle, suppressPause: true };
    expect(shouldPauseFollow({ type: "scroll" }, suppressed)).toBe(false);
    expect(shouldPauseFollow({ type: "wheel" }, suppressed)).toBe(false);
    expect(shouldPauseFollow({ type: "keydown", key: "PageDown" }, suppressed)).toBe(false);
    expect(
      shouldPauseFollow({ type: "touchmove", movement: 20 }, { ...suppressed, touchActive: true }),
    ).toBe(false);
    expect(RESIZE_SUPPRESS_MS).toBe(400);
  });

  it("clears the programmatic flag only after a quiet period with no scroll", () => {
    expect(PROGRAMMATIC_QUIET_MS).toBe(150);
    expect(shouldClearProgrammatic(1000, 1149)).toBe(false);
    expect(shouldClearProgrammatic(1000, 1150)).toBe(true);
    expect(shouldClearProgrammatic(1000, 1100, 150)).toBe(false);
  });

  it("re-centers only on a width change, not on a height-only address-bar resize", () => {
    expect(shouldRecenterOnViewportChange({ width: 844 }, { width: 844 })).toBe(false);
    expect(shouldRecenterOnViewportChange({ width: 844 }, { width: 845 })).toBe(false);
    expect(shouldRecenterOnViewportChange({ width: 844 }, { width: 390 })).toBe(true);
    expect(shouldRecenterOnViewportChange({ width: 390 }, { width: 844 })).toBe(true);
  });

  it("does not treat a window scroll as a pause signal on an inner scroller", () => {
    const box = { tagName: "OL" } as HTMLElement;
    const windowLike = { name: "window" };
    expect(isWindowScrollOnInnerScroller("window", windowLike as unknown as EventTarget, windowLike)).toBe(false);
    expect(isWindowScrollOnInnerScroller(box, windowLike as unknown as EventTarget, windowLike)).toBe(true);
    expect(isWindowScrollOnInnerScroller(box, box, windowLike)).toBe(false);
  });
});

describe("read-along auto-follow wiring", () => {
  it("lives in the shared passage component and covers scene and chapter narration", () => {
    const hook = src("src/components/useReadAlongFollow.ts");
    const passage = src("src/components/SyncedSpeechPassage.tsx");
    const scene = src("src/components/ScenePlayer.tsx");
    const chapter = src("src/components/ChapterNarration.tsx");
    const css = src("src/app/globals.css");
    expect(passage).toContain("useReadAlongFollow");
    expect(passage).toContain("playing");
    expect(passage).toContain('data-testid="follow-along"');
    expect(passage).toContain("Follow along");
    expect(passage).not.toMatch(/scrollIntoView/);
    expect(hook).toContain("if (!playing || !following || activeVerse < 0) return");
    expect(hook).toContain("prefersReducedMotion");
    expect(hook).toContain("planFollowScroll");
    expect(hook).toContain("touchmove");
    expect(hook).toContain("shouldPauseFollow");
    expect(hook).toContain("shouldRecenterOnViewportChange");
    expect(hook).toContain("visualViewport");
    expect(hook).toContain("orientationchange");
    expect(hook).toContain("isWindowScrollOnInnerScroller");
    expect(hook).toContain(".follow-along-pill");
    expect(hook).toContain("FOLLOW_RESUME_MS");
    expect(hook).toContain("if (playing && !wasPlaying.current)");
    expect(hook).toContain("setFollowing(true)");
    expect(scene).toContain("playing={playing || speechPlaying}");
    expect(chapter).toContain("playing={playing}");
    expect(css).toContain(".follow-along-pill");
    expect(css).toContain("prefers-reduced-motion");
  });

  it("uses the shared follow path for Luke chapters and Exodus scenes", () => {
    const chapterPage = src("src/app/book/[slug]/[chapter]/page.tsx");
    const scenePage = src("src/app/scene/[id]/page.tsx");
    const audio = src("src/data/audio.json");
    const exodusScenes = src("src/data/ot-scenes/exodus.json");
    expect(chapterPage).toContain("ChapterScripture");
    expect(chapterPage).toContain("book={book.name}");
    expect(chapterPage).toContain("findChapterAudio(book.name, n)");
    expect(scenePage).toContain("<ScenePlayer");
    expect(exodusScenes).toContain('"id": "exodus-the-burning-bush"');
    expect(audio).toMatch(/"id":\s*"luke-2"/);
    expect(audio).toContain("Luke 2:1-52");
    expect(audio).toContain("/audio/luke-2-1-52.m4a");
  });
});

describe("read-along active verse highlight", () => {
  it("applies the speech-verse-active highlight class to the verse being read", async () => {
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { SyncedSpeechPassage } = await import("@/components/SyncedSpeechPassage");
    const verses = [
      { number: 1, parts: [{ segmentIndex: 0, speaker: "narrator", quoted: false, text: "In the beginning God created the heavens and the earth." }] },
      { number: 2, parts: [{ segmentIndex: 1, speaker: "narrator", quoted: false, text: "The earth was without form and void." }] },
    ];
    const html = renderToStaticMarkup(
      createElement(SyncedSpeechPassage, { verses, activeVerse: 2, playing: true }),
    );
    expect(html).toMatch(/data-active-verse="2"/);
    expect(html).toMatch(/data-verse="2"[^>]*class="speech-verse-active"/);
    expect(html).toMatch(/data-verse="2"[\s\S]*?speech-seg-active/);
    expect(html).not.toMatch(/data-verse="1"[^>]*speech-verse-active/);
  });

  it("keeps the highlight visible against the scripture panel in clay and night", () => {
    const css = src("src/app/globals.css");
    expect(css).toMatch(/\.chapter-page \.speech-verses li\.speech-verse-active/);
    expect(css).toMatch(/background:\s*var\(--highlight-verse\)/);
    expect(css).toMatch(/box-shadow:\s*inset 4px 0 0 var\(--accent/);
    expect(css).toMatch(/--highlight-verse:\s*#f5c97a/);
    expect(css).toMatch(/data-theme="night"[\s\S]*?--highlight-verse:\s*#6b5428/);
    // VOTD focus-visible retarget must not have removed the highlight rule.
    expect(css).toMatch(/\.favorite-btn:focus-visible/);
  });
});


describe("read-along follow scroll planning", () => {
  const portrait = { viewHeight: 844, viewTop: 0, scrollTop: 0 };

  it("(a) scrolls to the first active verse when it is below the fold", () => {
    // Chapter page: first verse starts below a 844px-tall portrait screen.
    const plan = planFollowScroll({
      ...portrait,
      lineTop: 980,
      lineBottom: 1040,
    });
    expect(plan).not.toBeNull();
    expect(plan?.scroller).toBe("window");
    expect(plan?.scrollTop).toBeGreaterThan(0);
    // After scrolling, the line midpoint should sit at the center of the 844px area.
    expect(plan?.scrollTop).toBe((980 + 1040) / 2 - 844 * 0.38);
  });

  it("(b) scrolls immediately to the current verse when follow is turned back on", () => {
    // Mid-playback, user has scrolled away; the current verse sits low in the viewport.
    const plan = planFollowScroll({
      ...portrait,
      scrollTop: 400,
      lineTop: 720,
      lineBottom: 780,
    });
    expect(plan).not.toBeNull();
    expect(plan?.scroller).toBe("window");
    expect(plan?.scrollTop).toBe(400 + ((720 + 780) / 2 - 844 * 0.38));
  });

  it("(c) scrolls on a verse change only when the new verse has left the comfort band", () => {
    const inBand = planFollowScroll({
      ...portrait,
      scrollTop: 200,
      lineTop: 350,
      lineBottom: 410,
    });
    expect(inBand).toBeNull();
    const leftBand = planFollowScroll({
      ...portrait,
      scrollTop: 200,
      lineTop: 700,
      lineBottom: 760,
    });
    expect(leftBand).not.toBeNull();
    expect(leftBand?.scrollTop).toBe(200 + ((700 + 760) / 2 - 844 * 0.38));
  });

  it("(d) treats a verse hidden under a stacked sticky header and player bar as off-screen", () => {
    const chrome = measureViewportChrome(
      [
        { top: 0, bottom: 56 },
        { top: 56, bottom: 160 },
      ],
      844,
    );
    expect(chrome.top).toBe(160);
    const area = intersectReadableArea({ top: 0, height: 844 }, 0, 844, chrome.top, chrome.bottom);
    expect(area.top).toBe(160);
    const band = comfortBand(area);
    // Hidden under the player: overlaps the raw viewport mid-band, but not the readable area.
    expect(lineLeftComfortBand(80, 130, band)).toBe(true);
    // Mid-page: follow can scroll the line back down out from under the player.
    const target = 160 + (844 - 160) * 0.38;
    const plan = planFollowScroll({
      ...portrait,
      chrome,
      scrollTop: 400,
      lineTop: 80,
      lineBottom: 130,
    });
    expect(plan).not.toBeNull();
    expect(plan?.scroller).toBe("window");
    expect(plan?.scrollTop).toBe(400 + ((80 + 130) / 2 - target));
    expect(plan?.scrollTop).toBeLessThan(400);
  });

  it("scrolls the window when the inner verse box itself is below the fold", () => {
    const plan = planFollowScroll({
      ...portrait,
      scrollTop: 0,
      windowScrollTop: 0,
      lineTop: 980,
      lineBottom: 1040,
      port: { top: 900, height: 400 },
    });
    expect(plan?.scroller).toBe("window");
    expect(plan?.scrollTop).toBe((980 + 1040) / 2 - 844 * 0.38);
  });
});
