import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  activeSource,
  clipPosition,
  formatClock,
  getSnapshot,
  isEligible,
  pickActive,
  registerSource,
  resetFloatingPlayer,
  subscribe,
  toggleActive,
  type FloatingSource,
} from "@/lib/speech/floatingPlayer";

const root = path.resolve(__dirname, "..");
const read = (p: string) => readFileSync(path.join(root, p), "utf8");

function source(id: string, over: Partial<FloatingSource> = {}): FloatingSource {
  return {
    id,
    label: id,
    playing: false,
    hasPlayed: false,
    time: 0,
    duration: 100,
    status: "ok",
    toggle: () => {},
    anchors: () => [],
    ...over,
  };
}

afterEach(() => resetFloatingPlayer());

describe("floating play/pause state", () => {
  it("formats clock times", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(75.9)).toBe("1:15");
    expect(formatClock(3725)).toBe("1:02:05");
    expect(formatClock(Number.NaN)).toBe("0:00");
  });

  it("measures progress through the whole file or through a clip", () => {
    expect(clipPosition({ time: 25, duration: 100 })).toEqual({ elapsed: 25, total: 100, progress: 0.25 });
    // A scene that plays the 40%..60% slice of a long chapter recording.
    const clip = { startRatio: 0.4, endRatio: 0.6 };
    const mid = clipPosition({ time: 50, duration: 100, clip });
    expect(mid.total).toBeCloseTo(20);
    expect(mid.elapsed).toBeCloseTo(10);
    expect(mid.progress).toBeCloseTo(0.5);
    expect(clipPosition({ time: 10, duration: 100, clip }).elapsed).toBe(0);
    expect(clipPosition({ time: 99, duration: 100, clip }).progress).toBe(1);
    expect(clipPosition({ time: 5, duration: Number.NaN }).total).toBe(0);
  });

  it("is not eligible before the first play, is while playing or paused mid-way, and is not after the end", () => {
    expect(isEligible(source("a"))).toBe(false);
    expect(isEligible(source("a", { time: 30 }))).toBe(false); // a saved place alone is not "started"
    expect(isEligible(source("a", { playing: true, hasPlayed: true, time: 5 }))).toBe(true);
    expect(isEligible(source("a", { hasPlayed: true, time: 40 }))).toBe(true);
    expect(isEligible(source("a", { hasPlayed: true, time: 100 }))).toBe(false);
    // A dropped connection keeps the control so the listener can retry.
    expect(isEligible(source("a", { hasPlayed: true, time: 100, status: "failed" }))).toBe(true);
  });

  it("follows whatever is playing, else the last one that played", () => {
    const a = source("a", { hasPlayed: true, time: 10 });
    const b = source("b", { playing: true, hasPlayed: true, time: 5 });
    expect(pickActive([a, b], "a")?.id).toBe("b");
    expect(pickActive([a, source("b")], "a")?.id).toBe("a");
    expect(pickActive([a], undefined)).toBeUndefined();
  });

  it("publishes snapshots, hands taps to the player's own toggle, and clears on unregister", () => {
    const toggle = vi.fn();
    const seen: Array<string | undefined> = [];
    const stop = subscribe(() => seen.push(getSnapshot()?.id));
    const handle = registerSource(source("chapter", { label: "Luke 15", toggle }));
    expect(getSnapshot()).toBeNull();

    handle.update({ playing: true, hasPlayed: true, time: 30, duration: 120 });
    expect(getSnapshot()).toMatchObject({ id: "chapter", label: "Luke 15", playing: true, elapsed: 30, total: 120, progress: 0.25 });

    handle.update({ playing: false, time: 31 });
    expect(getSnapshot()).toMatchObject({ playing: false, elapsed: 31 });
    expect(activeSource()?.id).toBe("chapter");
    toggleActive();
    expect(toggle).toHaveBeenCalledTimes(1);

    // Sub-second ticks do not re-render the control.
    const before = seen.length;
    handle.update({ time: 31.2 });
    expect(seen.length).toBe(before);

    handle.update({ hasPlayed: false, time: 0 });
    expect(getSnapshot()).toBeNull();
    handle.update({ playing: true, hasPlayed: true, time: 4 });
    handle.unregister();
    expect(getSnapshot()).toBeNull();
    stop();
  });

  it("only one player is followed at a time, the most recent to play", () => {
    const a = registerSource(source("a", { label: "Luke 15" }));
    const b = registerSource(source("b", { label: "Map description" }));
    a.update({ playing: true, hasPlayed: true, time: 10 });
    expect(getSnapshot()?.id).toBe("a");
    a.update({ playing: false });
    b.update({ playing: true, hasPlayed: true, time: 3 });
    expect(getSnapshot()?.id).toBe("b");
    b.update({ playing: false });
    expect(getSnapshot()?.id).toBe("b");
  });
});

describe("floating play/pause wiring and styles", () => {
  const css = read("src/app/floating-play.css");
  const control = read("src/components/FloatingPlayControl.tsx");

  it("is mounted once in the root layout and styled there", () => {
    const layout = read("src/app/layout.tsx");
    expect(layout).toContain("<FloatingPlayControl />");
    expect(layout).toContain('import "./floating-play.css"');
  });

  it("chapter narration, scene narration and journey audio each feed it from their existing audio element", () => {
    for (const file of ["ChapterNarration", "ScenePlayer", "JourneyListenButton"]) {
      expect(read(`src/components/${file}.tsx`), file).toContain("useFloatingPlayer(");
    }
    // No second audio element: the control and its hook never create one.
    expect(control).not.toMatch(/<audio\s|new Audio|createElement\(["']audio/);
    expect(read("src/components/useFloatingPlayer.ts")).not.toMatch(/<audio\s|new Audio/);
    // The player's own controls are the "scrolled out of view" anchors.
    expect(read("src/components/ReaderPlayBar.tsx")).toContain("data-float-anchor");
    expect(read("src/components/ScenePlayer.tsx")).toContain("data-float-anchor");
  });

  it("has a labelled play/pause and a jump-back button, each at least 44px", () => {
    expect(control).toContain('aria-label={toggleLabel}');
    expect(control).toContain("Back to the player for");
    expect(control).toContain('type="button"');
    expect(css).toMatch(/\.float-play-toggle\s*\{[^}]*width: 48px;[^}]*height: 48px/s);
    expect(css).toMatch(/\.float-play-jump\s*\{[^}]*min-height: 44px/s);
    expect(css).toContain(":focus-visible");
  });

  it("sits above the iPhone safe area, with a night theme and reduced-motion fallback", () => {
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain('html[data-theme="night"] .float-play');
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("var(--panel)");
    expect(css).toContain("var(--accent2");
  });

  it("clears fixed bottom bars, anchors to the reading column, and reserves room under the text", () => {
    expect(control).toContain(".story-step-nav");
    expect(control).toContain(".plan-reading-end");
    expect(control).toContain(".scripture-text");
    expect(control).toContain("--fp-right");
    expect(css).toContain('html[data-float-play="on"]');
    expect(control).toContain('"data-float-play", "on"');
  });

  it("scopes each player's anchors by id, so a map Listen button never counts as the scene's own", () => {
    expect(read("src/components/useFloatingPlayer.ts")).toContain('[data-float-anchor="');
    expect(read("src/components/ScenePlayer.tsx")).toContain('data-float-anchor="scene"');
    expect(read("src/components/JourneyListenButton.tsx")).toContain("data-float-anchor={`journey:");
  });

  it("drops the title on phones so the capsule stays short and clear of the Previous / Next pills", () => {
    expect(css).toMatch(/@media \(max-width: 520px\)\s*\{[^}]*\.float-play-label \{ display: none; \}/s);
    expect(control).toContain("lift + 18");
    expect(control).toContain(".story-step-nav");
  });

  it("a paused map or journey recording continues from the same spot instead of restarting", () => {
    expect(read("src/components/JourneyListenButton.tsx")).toContain('if (el.getAttribute("src") !== audioSrc) el.src = audioSrc;');
  });

  it("shows only once the player's own controls are off screen", () => {
    expect(control).toContain("setAway(");
    expect(control).toContain("is-visible");
    expect(css).toMatch(/\.float-play\s*\{[^}]*visibility: hidden/s);
  });
});

describe("floating play/pause on desktop (1280px and wider)", () => {
  const control = read("src/components/FloatingPlayControl.tsx");

  it("only changes the visibility rule on desktop, keeping the phone rule as it was", () => {
    expect(control).toContain('const DESKTOP = "(min-width: 1280px)"');
    expect(control).toContain("window.matchMedia(DESKTOP).matches");
    expect(control).toContain("return r.bottom > 0 && r.top < vh;");
  });

  it("does not let the sticky Listen button under the painting keep it hidden on desktop scene pages", () => {
    expect(control).toContain("heldByStickyArt(a)");
    expect(control).toContain('n.classList.contains("art-frame-wrap")');
    expect(control).toContain('getComputedStyle(n).position === "sticky"');
  });

  it("treats a control scrolled out of the reading column as out of view on desktop", () => {
    expect(control).toContain("isOnScreen(a, vh)");
    expect(control).toContain("overflowY");
  });
});
