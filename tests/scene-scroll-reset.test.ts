import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  INSTANT_SCROLL,
  resetSceneScrollports,
  shouldHardResetSceneScroll,
  SCENE_SCROLL_PORT_SELECTORS,
} from "@/lib/sceneScrollReset";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("scene page scroll reset", () => {
  it("hard-resets on forward scene navigation, but not on Back or a verse hash", () => {
    expect(shouldHardResetSceneScroll({ hash: "", isPopstate: false })).toBe(true);
    expect(shouldHardResetSceneScroll({ hash: "#", isPopstate: false })).toBe(true);
    expect(shouldHardResetSceneScroll({ hash: "", isPopstate: true })).toBe(false);
    expect(shouldHardResetSceneScroll({ hash: "#v12", isPopstate: false })).toBe(false);
    expect(shouldHardResetSceneScroll({ hash: "#v12", isPopstate: true })).toBe(false);
  });

  it("zeroes the window, document scrollports, and inner scene boxes instantly", () => {
    const calls: Array<{ target: string; top: number; behavior?: string }> = [];
    const box = (name: string, scrollTop = 240) => ({
      scrollTop,
      scrollTo(opts?: ScrollToOptions | number) {
        const top = typeof opts === "number" ? opts : (opts?.top ?? 0);
        const behavior = typeof opts === "number" ? undefined : opts?.behavior;
        calls.push({ target: name, top, behavior });
        this.scrollTop = top;
      },
    });
    const html = box("html", 400);
    const body = box("body", 400);
    const passage = box("scripture-passage-scroll");
    const verses = box("speech-verses");
    const reader = box("reader-scroll");
    const win = {
      scrollTo(opts?: ScrollToOptions | number) {
        const top = typeof opts === "number" ? opts : (opts?.top ?? 0);
        const behavior = typeof opts === "number" ? undefined : opts?.behavior;
        calls.push({ target: "window", top, behavior });
      },
    };
    const doc = {
      defaultView: win,
      documentElement: html,
      body,
      scrollingElement: html,
      querySelectorAll(sel: string) {
        const map: Record<string, Array<typeof passage>> = {
          ".scripture-passage-scroll": [passage],
          ".speech-verses": [verses],
          ".reader-scroll": [reader],
        };
        return map[sel] ?? [];
      },
    };
    resetSceneScrollports(doc as unknown as Document);
    expect(html.scrollTop).toBe(0);
    expect(body.scrollTop).toBe(0);
    expect(passage.scrollTop).toBe(0);
    expect(verses.scrollTop).toBe(0);
    expect(reader.scrollTop).toBe(240);
    expect(calls.some((c) => c.target === "window" && c.top === 0 && c.behavior === "auto")).toBe(true);
    expect(calls.some((c) => c.target === "html" && c.top === 0 && c.behavior === "auto")).toBe(true);
    expect(calls.some((c) => c.target === "body" && c.top === 0 && c.behavior === "auto")).toBe(true);
    expect(calls.some((c) => c.target === "scripture-passage-scroll" && c.behavior === "auto")).toBe(true);
    expect(calls.some((c) => c.target === "speech-verses" && c.behavior === "auto")).toBe(true);
    expect(calls.some((c) => c.target === "reader-scroll")).toBe(false);
    expect(INSTANT_SCROLL.behavior).toBe("auto");
  });

  it("is wired to every scene page, keyed on the scene id, and leaves the chapter reader alone", () => {
    const page = src("src/app/scene/[id]/page.tsx");
    const component = src("src/components/SceneScrollReset.tsx");
    const chapter = src("src/app/book/[slug]/[chapter]/page.tsx");
    const read = src("src/app/read/[slug]/[chapter]/page.tsx");
    const rec = src("src/components/RecordLastScene.tsx");
    expect(page).toContain("SceneScrollReset");
    expect(page).toContain("<SceneScrollReset sceneId={id} />");
    expect(component).toContain("shouldHardResetSceneScroll");
    expect(component).toContain("resetSceneScrollports");
    expect(component).toContain("[sceneId]");
    expect(component).toContain("consumePopstateFlag");
    expect(src("src/lib/sceneScrollReset.ts")).toContain('behavior: "auto"');
    expect(SCENE_SCROLL_PORT_SELECTORS).not.toContain(".reader-scroll");
    expect(chapter).not.toContain("SceneScrollReset");
    expect(read).not.toContain("SceneScrollReset");
    expect(rec).not.toContain("resetSceneScrollports");
  });
});
