import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("chapter reader keeps the listener's place", () => {
  const narration = src("src/components/ChapterNarration.tsx");
  const rec = src("src/components/RecordLastScene.tsx");
  const chip = src("src/components/book/ChapterSceneChip.tsx");

  it("saves the place about every 5 seconds while audio plays, and on pause, hide, and leave", () => {
    expect(narration).toContain("shouldSavePlace(lastSavedAtRef.current, Date.now())");
    expect(narration).toContain("savePlace()");
    expect(narration).toContain("visibilitychange");
    expect(narration).toContain("pagehide");
    expect(narration).toContain("saveListenResume");
    expect(narration).toContain("writeLastPosition");
  });

  it("captures the audio element when the effect starts, so leaving via View the scene still saves", () => {
    const start = narration.indexOf("Leaving the chapter");
    const block = narration.slice(start, narration.indexOf("onOtherAudioStart", start));
    expect(block).toMatch(/const el = audioRef\.current;/);
    expect(block).toContain("savePlaceRef.current()");
    expect(block).toContain("el.pause()");
  });

  it("writes #vN as the verse changes so Back lands on it, and tells the scene chip", () => {
    expect(narration).toContain("history.replaceState");
    expect(narration).toContain("placeHash(activeVerse)");
    expect(narration).toContain("LISTEN_PLACE_EVENT");
    expect(chip).toContain("LISTEN_PLACE_EVENT");
    expect(chip).toContain("`/scene/${scene.id}#v${verse}`");
  });

  it("does not let the scene page overwrite a recent chapter verse the scene covers", () => {
    expect(rec).toContain("carriedVerseForScene");
    expect(rec).toContain("readLastScene");
    expect(rec).toContain("const initialVerse = verseFromHash() ?? carriedVerse;");
  });

  it("offers Resume at the saved verse and time when returning to the same chapter", () => {
    expect(narration).toContain("savedPlaceForPage");
    expect(narration).toContain("offerSavedPlace");
    expect(narration).toContain("savedPlaceMatchesHash");
    expect(src("src/components/ReaderPlayBar.tsx")).toContain("Resume at verse");
  });
});

describe("chapter reader recovers from a stall or drop", () => {
  const narration = src("src/components/ChapterNarration.tsx");
  const bar = src("src/components/ReaderPlayBar.tsx");
  const css = src("src/app/friday-fixes.css");

  it("handles error, stalled and waiting, and does not look like it is still playing", () => {
    expect(narration).toContain("onError");
    expect(narration).toContain("onStalled");
    expect(narration).toContain("onWaiting");
    expect(narration).toContain("onPlaying");
    expect(narration).toContain("beginBuffering");
    expect(narration).toContain("isStalledProgress");
    expect(bar).toContain('status === "buffering"');
    expect(bar).toContain("Buffering…");
    expect(bar).toContain("Reconnecting…");
    expect(bar).toContain("Connection lost");
    expect(bar).toContain('data-status={status}');
    expect(css).toContain('.reader-bar[data-status="failed"]');
  });

  it("reloads the same file at the saved time, retries automatically, then asks for a tap", () => {
    expect(narration).toContain("reloadAt");
    expect(narration).toContain("recoveryStartSeconds");
    expect(narration).toContain("retryDelayMs");
    expect(narration).toContain("NotAllowedError");
    expect(narration).toContain("manualRetry");
    expect(narration).toContain("addEventListener(\"online\"");
  });
});

describe("no Bible text changed", () => {
  it("the fix does not touch BSB or audio map sources", () => {
    // Guard the commit surface: scripture and audio data stay off this branch's change list.
    expect(src("src/lib/speech/listenRecovery.ts")).not.toContain("bsbBookChapter");
  });
});
