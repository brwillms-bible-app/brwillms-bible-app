import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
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

describe("wiring", () => {
  const narration = src("src/components/ChapterNarration.tsx");
  const passage = src("src/components/SyncedSpeechPassage.tsx");
  const bar = src("src/components/ResumeListenBar.tsx");
  const css = src("src/app/friday-fixes.css");

  it("the bar lives only in the audio chapter reader, so text-only chapters never get it", () => {
    expect(narration).toContain("resumeVerseFromHash");
    expect(narration).toContain("ResumeListenBar");
    expect(src("src/components/ChapterScripture.tsx")).not.toContain("ResumeListenBar");
    expect(src("src/app/read/[slug]/[chapter]/page.tsx")).not.toContain("ResumeListenBar");
  });
  it("the verse hash wins over a stored Continue listening time", () => {
    expect(narration).toMatch(/hidden=\{playing \|\| resumeVerse !== undefined\}/);
  });
  it("the top Listen button still starts from the chapter start", () => {
    const toggle = narration.slice(narration.indexOf("const toggle"), narration.indexOf("const playFromVerse"));
    expect(toggle).toContain("el.src = audioSrc");
    expect(toggle).not.toContain("currentTime");
  });
  it("shares one audio element and playing state with the top button", () => {
    expect(narration.match(/<audio/g)?.length).toBe(1);
    expect(bar).not.toContain("<audio");
  });
  it("is an in-flow row, not fixed or sticky", () => {
    const block = css.slice(css.indexOf("/* ---------- Resume listen bar"));
    expect(block).toContain("height: 44px");
    expect(block).toContain("margin: 24px 0 16px");
    expect(block).not.toMatch(/position:\s*(fixed|sticky)/);
    expect(block).toContain("prefers-reduced-motion: reduce");
    expect(passage).toContain("resume-listen-row");
  });
});
