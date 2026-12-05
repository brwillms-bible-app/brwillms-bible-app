import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Listen button at the top of scene and chapter pages", () => {
  it("keeps the audio bar above the verses in ScenePlayer and omits a separate Play audio button", () => {
    const player = src("src/components/ScenePlayer.tsx");
    const controlsAt = player.indexOf('data-testid="speech-controls"');
    const versesAt = player.indexOf("<SyncedSpeechPassage");
    const listAt = player.indexOf('<ol className="verses">');
    expect(controlsAt).toBeGreaterThan(0);
    expect(versesAt).toBeGreaterThan(controlsAt);
    expect(listAt).toBeGreaterThan(controlsAt);
    expect(player).toContain("scene-listen-top");
    expect(player).toContain("useListeningTracker(sceneId)");
    expect(player).toContain('<audio');
    expect(player).toContain("controls");
    expect(player).not.toContain('data-testid="play-speech"');
    expect(player).not.toContain("▶ Play audio");
    expect(player).not.toContain("audio-soon");
    expect(player).not.toContain("Audio coming soon");
    expect(player).not.toContain("Narration coming soon");
  });

  it("uses Listen as the one primary audio control, then pause", () => {
    const player = src("src/components/ScenePlayer.tsx");
    const start = player.slice(player.indexOf("const start"), player.indexOf("const data ="));
    expect(start).toContain("unlockAmbient()");
    expect(start).toContain("playSpeech()");
    expect(start.indexOf("playSpeech()")).toBeLessThan(start.indexOf("await beginScene()"));
    expect(start).toContain("speechEl.pause()");
    expect(player).toContain("Listen");
    expect(player).toContain("⏸ Pause");
    expect(player).not.toContain("▶ Start");
    expect(player).not.toContain("▶ Resume");
    // Dec 4: Listen/Pause sit below the art; nothing is drawn over the painting.
    expect(player).not.toContain("start-overlay");
    expect(player).toContain("art-controls");
    expect(player).toContain("pauseAmbient");
    expect(player).toContain('data-testid="scene-start"');
    expect(player).not.toContain('data-testid="play-speech"');
  });

  it("puts the chapter Listen button above the verses", () => {
    const chapter = src("src/components/ChapterScripture.tsx");
    const narration = src("src/components/ChapterNarration.tsx");
    const listenAt = chapter.indexOf("JourneyListenButton");
    const paneAt = chapter.indexOf("<ScripturePane");
    expect(listenAt).toBeGreaterThan(0);
    expect(paneAt).toBeGreaterThan(listenAt);
    expect(narration.indexOf("className=\"journey-listen")).toBeGreaterThan(0);
    expect(narration.indexOf("className=\"journey-listen")).toBeLessThan(narration.indexOf("<SyncedSpeechPassage"));
    expect(narration).toContain("useListeningTracker");
  });
});

describe("scene passage renders once", () => {
  it("does not mount a second ScripturePane under ScenePlayer", () => {
    const page = src("src/app/scene/[id]/page.tsx");
    const player = src("src/components/ScenePlayer.tsx");
    expect(page).toContain("<ScenePlayer");
    expect(page).not.toContain("ScripturePane");
    expect(page).not.toContain("scene-scripture");
    expect(page).not.toContain('heading="The passage"');
    expect(page).toContain("initialVerses");
    expect(player).toContain("initialVerses");
    expect(player).toContain("continue-chapter");
    expect(page).toContain("continueChapter");
  });

  it("adds space between the divine-speech legend and the Continue chapter button", () => {
    const css = src("src/app/globals.css");
    expect(css).toMatch(/\.scripture\.card \.hub-btn \{[^}]*margin-top:\s*16px/);
    const player = src("src/components/ScenePlayer.tsx");
    expect(player).toContain('className="scripture card"');
    expect(player).toContain("DivineSpeechLegend");
  });
});
