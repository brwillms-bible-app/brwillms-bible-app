import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { READER_BAR_SPEEDS } from "@/lib/playbackSpeed";
import { boxInViewport, containerScrollTopFor, pickVisibleVerse } from "@/lib/speech/readerScroll";
import { resumeVerseFromHash, scaledSeekSeconds, verseStartSeconds } from "@/lib/speech/resumeVerse";
import { findChapterAudio } from "@/lib/speech/audioMap";
import { bsbBookChapter } from "@/lib/scripture/bsbGenesis";
import {
  layoutVersesWithSegments,
  timingsFromFrameCounts,
  verseTimingsFromLayout,
} from "@/lib/speech/sync";
import { continueChapterCta } from "@/lib/readingPlans";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("resume verse from the #vN hash", () => {
  const verses = [1, 2, 3, 4, 5, 6, 7, 8];
  it("reads #v6", () => expect(resumeVerseFromHash("#v6", verses)).toBe(6));
  it("hides the bar with no hash", () => {
    expect(resumeVerseFromHash("", verses)).toBeUndefined();
    expect(resumeVerseFromHash("#", verses)).toBeUndefined();
  });
  it("ignores junk, verse 1 and verses that are not on the page", () => {
    expect(resumeVerseFromHash("#verse6", verses)).toBeUndefined();
    expect(resumeVerseFromHash("#v1", verses)).toBeUndefined();
    expect(resumeVerseFromHash("#v0", verses)).toBeUndefined();
    expect(resumeVerseFromHash("#v99", verses)).toBeUndefined();
    expect(resumeVerseFromHash("#v6x", verses)).toBeUndefined();
  });
  it("matches what Read the rest of a scene links to", () => {
    const cta = continueChapterCta({ passageRef: "Genesis 1:1-5", book: "Genesis", chapter: 1 });
    expect(cta?.href).toBe("/book/genesis/1#v6");
    const hash = `#${cta!.href.split("#")[1]}`;
    expect(resumeVerseFromHash(hash, verses)).toBe(6);
  });
});

describe("seeking to the verse", () => {
  it("scales a base start time to the real file length", () => {
    expect(scaledSeekSeconds(26, 264, 264)).toBe(26);
    expect(scaledSeekSeconds(26, 264, 528)).toBe(52);
    expect(scaledSeekSeconds(26, 0, 100)).toBe(26);
    expect(scaledSeekSeconds(26, 264, NaN)).toBe(26);
  });

  it("Genesis 1 has measured timings, so verse 6 gets a real start time near 0:26", () => {
    const audio = findChapterAudio("Genesis", 1)!;
    expect(audio.measuredTimings).toBeTruthy();
    const verses = bsbBookChapter("Genesis", 1)!.map((v) => ({ number: v.verse, text: v.text }));
    const laid = layoutVersesWithSegments(verses, audio.segments);
    const base = timingsFromFrameCounts(audio.measuredTimings!.frames, audio.measuredTimings!.sampleRate);
    const timings = verseTimingsFromLayout(laid, base);
    const v6 = verseStartSeconds(timings, 6)!;
    const v12 = verseStartSeconds(timings, 12)!;
    expect(v6).toBeGreaterThan(20);
    expect(v6).toBeLessThan(33);
    expect(v12).toBeGreaterThan(v6);
    expect(verseStartSeconds(timings, 999)).toBeUndefined();
  });

  it("every chapter with a saved recording carries timings (so the bar can seek)", () => {
    for (const [book, chapter] of [["Genesis", 1], ["John", 3], ["Luke", 5]] as const) {
      const a = findChapterAudio(book, chapter);
      expect(a?.measuredTimings?.frames.length, `${book} ${chapter}`).toBeGreaterThan(0);
    }
  });
});

describe("reader scroll math (the text scrolls inside .reader-scroll, not the window)", () => {
  it("scrolls the container so the verse sits just under the top", () => {
    expect(containerScrollTopFor({ containerTop: 282, containerScrollTop: 0, elementTop: 1330, margin: 24 })).toBe(1024);
    expect(containerScrollTopFor({ containerTop: 282, containerScrollTop: 500, elementTop: 300, margin: 24 })).toBe(494);
  });
  it("clamps to the scrollable range", () => {
    expect(containerScrollTopFor({ containerTop: 282, containerScrollTop: 0, elementTop: 100, margin: 24 })).toBe(0);
    expect(containerScrollTopFor({ containerTop: 0, containerScrollTop: 0, elementTop: 9000, max: 4000 })).toBe(4000);
  });
  it("picks the verse nearest the upper part of the window", () => {
    const rows = [
      { verse: 5, top: -80, bottom: -10 },
      { verse: 6, top: 60, bottom: 100 },
      { verse: 7, top: 190, bottom: 260 },
      { verse: 8, top: 700, bottom: 760 },
    ];
    expect(pickVisibleVerse(rows, { top: 0, bottom: 450 })).toBe(6);
    expect(pickVisibleVerse([], { top: 0, bottom: 450 })).toBeUndefined();
  });
  it("the bar-in-viewport check is strict", () => {
    expect(boxInViewport({ top: 210, bottom: 270, left: 36, right: 354 }, 390, 844)).toBe(true);
    expect(boxInViewport({ top: -96, bottom: -36, left: 36, right: 354 }, 390, 844)).toBe(false);
    expect(boxInViewport({ top: 800, bottom: 870, left: 0, right: 390 }, 390, 844)).toBe(false);
  });
});

describe("playback speed on the bar", () => {
  const bar = src("src/components/ReaderPlayBar.tsx");
  const narration = src("src/components/ChapterNarration.tsx");
  it("offers exactly 0.75x, 1x, 1.25x and 1.5x", () => {
    expect([...READER_BAR_SPEEDS]).toEqual([0.75, 1, 1.25, 1.5]);
    expect(bar).toContain("READER_BAR_SPEEDS");
    expect(bar).toContain("aria-pressed");
  });
  it("the choice is applied to the one audio element's playbackRate and persisted", () => {
    expect(narration).toContain("chooseSpeed");
    expect(narration).toMatch(/playbackRate\s*=\s*speed/);
    expect(src("src/components/PlaybackSpeedChip.tsx")).toContain("writePlaybackSpeed");
    expect(src("src/lib/playbackSpeed.ts")).toContain("localStorage.setItem");
    expect(src("src/lib/playbackSpeed.ts")).toContain("pba.playbackSpeed.v1");
  });
  it("lives on the bar itself, next to play/pause", () => {
    expect(bar).toContain('data-testid="reader-bar-play"');
    expect(bar).toContain('data-testid="reader-bar-speeds"');
  });
});

describe("fixed-viewport reader wiring", () => {
  const narration = src("src/components/ChapterNarration.tsx");
  const scripture = src("src/components/ChapterScripture.tsx");
  const css = src("src/app/friday-fixes.css");
  const block = css.slice(css.indexOf("Chapter reader: stationary play bar"));
  const fixed = block.slice(block.indexOf("@media (min-height: 560px)"));

  it("the bar lives only in the audio chapter reader, so text-only chapters never get it", () => {
    expect(narration).toContain("ReaderPlayBar");
    expect(scripture).not.toContain("ReaderPlayBar");
    expect(src("src/app/read/[slug]/[chapter]/page.tsx")).not.toContain("ReaderPlayBar");
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).toContain('data-reader={chapterAudio && chapterAudioSrc ? "fixed" : undefined}');
  });
  it("the verse hash wins over a stored Continue listening time", () => {
    expect(narration).toMatch(/hidden=\{playing \|\| status !== "ok" \|\| resumeVerse !== undefined\}/);
  });
  it("the top Listen button still starts from the chapter start", () => {
    const toggle = narration.slice(narration.indexOf("const toggle = () => {"), narration.indexOf("const startAtSeconds"));
    expect(toggle).toContain("el.src = audioSrc");
    expect(toggle).not.toContain("currentTime");
  });
  it("shares one audio element with the top button", () => {
    expect(narration.match(/<audio/g)?.length).toBe(1);
    expect(src("src/components/ReaderPlayBar.tsx")).not.toContain("<audio");
  });
  it("the text scrolls in a focusable, labelled region while the page does not", () => {
    expect(narration).toContain('className="reader-scroll"');
    expect(narration).toContain("tabIndex={0}");
    expect(narration).toContain('role="region"');
    expect(fixed).toMatch(/html:has\(\.chapter-page\[data-reader="fixed"\]\)/);
    expect(fixed).toContain("100dvh");
    expect(fixed).toMatch(/overflow:\s*hidden/);
    expect(fixed).toMatch(/\.reader-scroll \{[^}]*overflow-y:\s*auto/);
  });
  it("short screens (landscape phones) fall back to a sticky bar and normal page scroll", () => {
    const short = block.slice(block.indexOf("@media (max-height: 559px)"), block.indexOf("@media (min-height: 560px)"));
    expect(short).toMatch(/position:\s*sticky/);
  });
  it("short portrait phones unlock the page so the reading window can grow with the chapter", () => {
    expect(block).toMatch(/@media \(min-height: 560px\) and \(max-height: 799px\) and \(max-width: 700px\)/);
    const phone = block.slice(block.indexOf("@media (min-height: 560px) and (max-height: 799px)"));
    expect(phone).toMatch(/\.reader-scroll \{[^}]*overflow-y:\s*visible/);
    expect(phone).toMatch(/position:\s*sticky/);
  });
  it("the bar is opaque and keeps the fade-in with one gold pulse (fade only for reduced motion)", () => {
    expect(block).toContain("reader-bar-enter");
    expect(block).toContain("reader-icon-pulse");
    expect(block).toContain("prefers-reduced-motion: reduce");
    const rule = block.slice(block.indexOf(".reader-bar {"), block.indexOf("}", block.indexOf(".reader-bar {")));
    expect(rule).toContain("var(--panel)");
  });
  it("hash scroll, saved verse and follow all target the container", () => {
    const rec = src("src/components/RecordLastScene.tsx");
    expect(rec).toContain("reader-scroll");
    expect(rec).toContain("containerScrollTopFor");
    expect(rec).toContain("pickVisibleVerse");
    expect(src("src/components/useReadAlongFollow.ts")).toContain(".reader-bar");
  });
  it("guards the page from scrolling in fixed mode", () => {
    expect(scripture).toContain("window.scrollTo(0, 0)");
    expect(scripture).toContain("(min-height: 800px), (min-height: 560px) and (min-width: 701px)");
  });
});
