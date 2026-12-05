import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  deferUntilNarrationIdle,
  isNarrationPlaying,
  setNarrationPlaying,
} from "@/lib/speech/narrationActivity";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("card award waits until narration ends", () => {
  const previousWindow = (globalThis as { window?: unknown }).window;

  beforeEach(() => {
    (globalThis as { window: EventTarget }).window = new EventTarget();
    setNarrationPlaying("verses", false);
    setNarrationPlaying("passage", false);
    setNarrationPlaying("journey", false);
  });

  afterEach(() => {
    setNarrationPlaying("verses", false);
    setNarrationPlaying("passage", false);
    setNarrationPlaying("journey", false);
    if (previousWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = previousWindow;
    }
  });

  it("presents immediately when narration is not playing", () => {
    let shown = 0;
    deferUntilNarrationIdle(() => {
      shown += 1;
    });
    expect(isNarrationPlaying()).toBe(false);
    expect(shown).toBe(1);
  });

  it("waits until narration ends before presenting the award", () => {
    setNarrationPlaying("verses", true);
    let shown = 0;
    deferUntilNarrationIdle(() => {
      shown += 1;
    });
    expect(shown).toBe(0);
    setNarrationPlaying("verses", false);
    expect(shown).toBe(1);
  });

  it("does not present if the wait is cancelled before narration ends", () => {
    setNarrationPlaying("verses", true);
    let shown = 0;
    const cancel = deferUntilNarrationIdle(() => {
      shown += 1;
    });
    cancel();
    setNarrationPlaying("verses", false);
    expect(shown).toBe(0);
  });

  it("hooks the wait into scene completion, plan Done, and end-of-chapter narration", () => {
    const scene = src("src/components/collection/SceneCompletion.tsx");
    const player = src("src/components/ScenePlayer.tsx");
    const planEnd = src("src/components/plans/PlanReadingEnd.tsx");
    const chapter = src("src/components/ChapterNarration.tsx");
    expect(scene).toContain("deferUntilNarrationIdle");
    expect(scene).not.toContain("ReflectionPrompt");
    expect(player).toContain("hintFinished()");
    expect(player).not.toContain("verse === last.number) hintFinished()");
    expect(planEnd).toContain("!isNarrationPlaying()");
    expect(chapter).toContain('setNarrationPlaying("verses"');
  });
});
