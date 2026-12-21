import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {
  LAST_SCENE_STORAGE_KEY,
  continueHref,
  continueTabHref,
  readLastScene,
  resolveContinueChoice,
  resolveLaunchNavigation,
  resumeBootScript,
  resumeHref,
  resumeTargetHref,
  writeLastPosition,
  writeLastScene,
} from "@/lib/continueProgress";
import {
  chapterForSceneVerse,
  chapterHref,
  chapterHrefForScene,
  chapterResumeHref,
  chipVerseFromHash,
  launchSceneTable,
  sceneForVerse,
  sceneSpanForId,
  scenesForChapter,
} from "@/lib/resumeChapter";
import { applyReviewTour, parseReviewTour, REVIEW_TOUR_VALUES } from "@/lib/reviewTour";
import { LISTEN_RESUME_KEY } from "@/lib/listenResume";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

/* ---------- a tiny in-memory browser for the storage helpers ---------- */
function installWindow(): Record<string, string> {
  const store: Record<string, string> = {};
  const localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => {
      store[k] = String(v);
    },
    removeItem: (k: string) => {
      delete store[k];
    },
  };
  (globalThis as unknown as { window: unknown }).window = {
    localStorage,
    dispatchEvent: () => true,
    setTimeout: () => 0,
  };
  return store;
}
function removeWindow() {
  delete (globalThis as unknown as { window?: unknown }).window;
}

/* ---------- run the inline boot script against a fake page ---------- */
function runBoot(opts: { path?: string; search?: string; hash?: string; referrer?: string; last?: unknown }) {
  let replaced: string | undefined;
  const store: Record<string, string> = {};
  if (opts.last !== undefined) store[LAST_SCENE_STORAGE_KEY] = JSON.stringify(opts.last);
  const ctx = {
    location: {
      pathname: opts.path ?? "/",
      search: opts.search ?? "",
      hash: opts.hash ?? "",
      origin: "https://emmaus.example",
      replace: (h: string) => {
        replaced = h;
      },
    },
    document: { referrer: opts.referrer ?? "" },
    localStorage: { getItem: (k: string) => store[k] ?? null },
    window: { matchMedia: () => ({ matches: false }), navigator: {} },
    URL,
  };
  vm.runInNewContext(resumeBootScript(), ctx);
  return replaced;
}

describe("Option B: which scene holds which verse (Genesis 1 stopped at v6)", () => {
  it("maps Genesis 1:6 to Sky, Sea, and Land (Genesis 1:6-13)", () => {
    const scenes = scenesForChapter("genesis", 1);
    expect(scenes.map((s) => s.id)).toEqual([
      "creation-light",
      "creation-sky-sea-land",
      "creation-sun-stars-animals",
      "creation-people",
    ]);
    const hit = sceneForVerse(scenes, 6);
    expect(hit?.id).toBe("creation-sky-sea-land");
    expect(hit?.title).toBe("Sky, Sea, and Land");
    // Boundaries: v5 is Day One, v6 and v13 are Sky, Sea, and Land, v14 starts the next scene.
    expect(sceneForVerse(scenes, 5)?.id).toBe("creation-light");
    expect(sceneForVerse(scenes, 13)?.id).toBe("creation-sky-sea-land");
    expect(sceneForVerse(scenes, 14)?.id).toBe("creation-sun-stars-animals");
    expect(sceneForVerse(scenes, 31)?.id).toBe("creation-people");
  });

  it("hides the chip when no built scene covers the verse", () => {
    expect(sceneForVerse(scenesForChapter("genesis", 1), 32)).toBeUndefined();
    expect(sceneForVerse(scenesForChapter("genesis", 1), 0)).toBeUndefined();
    expect(sceneForVerse([], 6)).toBeUndefined();
  });

  it("returns no scenes for an unknown book, and every Luke chapter now has its built scene pages", () => {
    expect(scenesForChapter("not-a-book", 1)).toEqual([]);
    for (let ch = 1; ch <= 24; ch++) {
      const found = scenesForChapter("luke", ch);
      expect(found.length, "Luke chapter " + ch + " should list its scenes").toBeGreaterThan(0);
      expect(found.every((x) => x.id.startsWith("luke-"))).toBe(true);
    }
    expect(chapterHref("luke", 2, 8)).toBe("/book/luke/2#v8");
    expect(chapterResumeHref("/book/luke/2#v8")).toBe("/book/luke/2#v8");
  });

  it("only offers built scenes (never a coming-soon scene)", () => {
    for (const slug of ["genesis", "john", "luke", "exodus", "ruth"]) {
      for (let ch = 1; ch <= 50; ch++) {
        for (const scene of scenesForChapter(slug, ch)) {
          expect(sceneSpanForId(scene.id)).not.toBeNull();
          expect(scene.title.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("splits a scene that crosses a chapter (John 7:53-8:11) by verse number", () => {
    const j7 = scenesForChapter("john", 7);
    const j8 = scenesForChapter("john", 8);
    expect(sceneForVerse(j7, 53)?.id).toBe("writing-in-the-dust");
    expect(sceneForVerse(j7, 52)?.id).toBe("rivers-of-living-water");
    expect(sceneForVerse(j8, 5)?.id).toBe("writing-in-the-dust");
    expect(sceneForVerse(j8, 12)?.id).toBe("the-light-of-the-world");
    const span = sceneSpanForId("writing-in-the-dust")!;
    expect(chapterForSceneVerse(span, 60)).toEqual({ chapter: 7, verse: 60 });
    expect(chapterForSceneVerse(span, 5)).toEqual({ chapter: 8, verse: 5 });
    expect(chapterForSceneVerse(span)).toEqual({ chapter: 7, verse: 53 });
  });

  it("reads the verse the chip follows from the hash, defaulting to the chapter start", () => {
    expect(chipVerseFromHash("#v6")).toBe(6);
    expect(chipVerseFromHash("")).toBe(1);
    expect(chipVerseFromHash("#nope")).toBe(1);
    expect(chipVerseFromHash("#v0")).toBe(1);
  });
});

describe("Option B: resume hrefs land in the chapter at the verse", () => {
  it("maps a scene (and verse) to its chapter, not the scene page", () => {
    expect(chapterHrefForScene("creation-sky-sea-land", 6)).toBe("/book/genesis/1#v6");
    expect(chapterHrefForScene("creation-sky-sea-land")).toBe("/book/genesis/1#v6");
    expect(chapterHrefForScene("creation-sky-sea-land", 9)).toBe("/book/genesis/1#v9");
    // A stale verse outside the scene falls back to the scene's first verse.
    expect(chapterHrefForScene("creation-sky-sea-land", 40)).toBe("/book/genesis/1#v6");
    expect(chapterHrefForScene("come-and-see", 46)).toBe("/book/john/1#v46");
    expect(chapterHrefForScene("no-such-scene", 3)).toBeNull();
    expect(chapterHref("genesis", 1, 6)).toBe("/book/genesis/1#v6");
  });

  it("rewrites saved scene hrefs and leaves chapter hrefs alone", () => {
    expect(chapterResumeHref("/scene/creation-sky-sea-land#v6")).toBe("/book/genesis/1#v6");
    expect(chapterResumeHref("/scene/creation-sky-sea-land")).toBe("/book/genesis/1#v6");
    expect(chapterResumeHref("/scene/creation-sky-sea-land#v6", 8)).toBe("/book/genesis/1#v8");
    expect(chapterResumeHref("/book/genesis/1#v6")).toBe("/book/genesis/1#v6");
    expect(chapterResumeHref("/read/exodus/3#v2")).toBe("/read/exodus/3#v2");
    // An unknown scene keeps its own href: a resume never dead-ends.
    expect(chapterResumeHref("/scene/no-such-scene#v3")).toBe("/scene/no-such-scene#v3");
  });

  it("keeps starting a scene on the scene page (only RESUME changes)", () => {
    expect(continueHref("creation-sky-sea-land", 6)).toBe("/scene/creation-sky-sea-land#v6");
    expect(continueHref("creation-sky-sea-land")).toBe("/scene/creation-sky-sea-land");
    expect(resumeTargetHref("creation-sky-sea-land", 6)).toBe("/book/genesis/1#v6");
    expect(resumeTargetHref(null)).toBe("/");
    expect(resumeTargetHref("no-such-scene", 3)).toBe("/scene/no-such-scene#v3");
  });

  it("resumeHref sends every saved shape to the chapter", () => {
    const at = 1;
    expect(resumeHref({ sceneId: "creation-sky-sea-land", at, verse: 6, href: "/scene/creation-sky-sea-land#v6" })).toBe(
      "/book/genesis/1#v6",
    );
    expect(resumeHref({ sceneId: "creation-sky-sea-land", at, verse: 6 })).toBe("/book/genesis/1#v6");
    expect(resumeHref({ sceneId: "", at, verse: 6, href: "/book/genesis/1#v6" })).toBe("/book/genesis/1#v6");
    expect(resumeHref({ sceneId: "", at, href: "/read/ruth/2" })).toBe("/read/ruth/2");
    expect(resumeHref({ sceneId: "", at })).toBeNull();
  });

  it("the Home Continue card opens the chapter at the verse", () => {
    const fromScene = resolveContinueChoice({
      last: { sceneId: "creation-sky-sea-land", at: 1, verse: 6, href: "/scene/creation-sky-sea-land#v6" },
    });
    expect(fromScene.kind).toBe("continue");
    expect(fromScene.href).toBe("/book/genesis/1#v6");
    expect(fromScene.title).toBe("Genesis 1");
    expect(fromScene.passage).toBe("Verse 6");
    // The card keeps the art of the scene the reader was in.
    expect(fromScene.image).toBe("/art/creation-land.webp");

    const fromChapter = resolveContinueChoice({ last: { sceneId: "", at: 1, verse: 6, href: "/book/genesis/1#v6" } });
    expect(fromChapter.kind).toBe("continue");
    expect(fromChapter.href).toBe("/book/genesis/1#v6");
    expect(fromChapter.title).toBe("Genesis 1");
  });

  it("start here / up next still open a scene", () => {
    const start = resolveContinueChoice({});
    expect(start.kind).toBe("start");
    expect(start.href).toBe("/scene/creation-light");
  });

  it("the cold-launch redirect lands in the chapter, and review= still bypasses it", () => {
    const origin = "https://emmaus.example";
    const now = 1_700_000_000_000;
    const legacy = { sceneId: "creation-sky-sea-land", at: now - 60_000, verse: 6, href: "/scene/creation-sky-sea-land#v6" };
    expect(resolveLaunchNavigation({ pathname: "/", referrer: "", origin, standalone: false, last: legacy, now })).toEqual({
      action: "replace",
      href: "/book/genesis/1#v6",
    });
    expect(
      resolveLaunchNavigation({ pathname: "/", search: "?review=1", referrer: "", origin, standalone: false, last: legacy, now }),
    ).toEqual({ action: "stay" });
    expect(
      resolveLaunchNavigation({
        pathname: "/",
        search: "?x=1&review=resume-v6",
        referrer: "",
        origin,
        standalone: false,
        last: legacy,
        now,
      }),
    ).toEqual({ action: "stay" });
  });
});

describe("Option B: saving a position (RecordLastScene, Continue tab)", () => {
  beforeEach(() => {
    installWindow();
  });
  afterEach(() => {
    removeWindow();
  });

  it("opening a scene saves its chapter at the verse, with the scene id kept for progress", () => {
    const saved = writeLastScene("creation-sky-sea-land");
    expect(saved?.sceneId).toBe("creation-sky-sea-land");
    expect(saved?.href).toBe("/book/genesis/1#v6");
    const withVerse = writeLastPosition({ sceneId: "creation-sky-sea-land", href: "/book/genesis/1#v9", verse: 9 });
    expect(withVerse?.href).toBe("/book/genesis/1#v9");
    expect(readLastScene()).toMatchObject({ sceneId: "creation-sky-sea-land", verse: 9, href: "/book/genesis/1#v9" });
  });

  it("the Continue tab goes to the chapter at the verse for a chapter position and for an older scene position", () => {
    writeLastPosition({ href: "/book/genesis/1#v6", verse: 6 });
    expect(continueTabHref()).toBe("/book/genesis/1#v6");

    window.localStorage.setItem(
      LAST_SCENE_STORAGE_KEY,
      JSON.stringify({ sceneId: "creation-sky-sea-land", at: Date.now(), verse: 6, href: "/scene/creation-sky-sea-land#v6" }),
    );
    expect(continueTabHref()).toBe("/book/genesis/1#v6");
  });

  it("a John chapter resumes in the chapter too", () => {
    writeLastPosition({ sceneId: "come-and-see", verse: 46 });
    expect(continueTabHref()).toBe("/book/john/1#v46");
    writeLastPosition({ href: "/book/john/6#v35", verse: 35 });
    expect(continueTabHref()).toBe("/book/john/6#v35");
  });

  it("the review tours resume-v6 and resume-v6-legacy seed a Genesis 1:6 position", () => {
    expect(parseReviewTour("resume-v6")).toBe("resume-v6");
    expect(parseReviewTour("resume-v6-legacy")).toBe("resume-v6-legacy");
    expect(REVIEW_TOUR_VALUES).toContain("resume-v6");
    applyReviewTour("resume-v6");
    expect(continueTabHref()).toBe("/book/genesis/1#v6");
    expect(JSON.parse(window.localStorage.getItem(LISTEN_RESUME_KEY)!)).toMatchObject({ href: "/book/genesis/1", time: 26 });
    applyReviewTour("resume-v6-legacy");
    expect(readLastScene()?.href).toBe("/scene/creation-sky-sea-land#v6");
    expect(continueTabHref()).toBe("/book/genesis/1#v6");
  });
});

describe("Option B: the inline boot script (full page load)", () => {
  const fresh = (extra: object) => ({ at: Date.now() - 60_000, ...extra });

  it("sends an older scene position to the chapter at the verse", () => {
    expect(runBoot({ last: fresh({ sceneId: "creation-sky-sea-land", verse: 6, href: "/scene/creation-sky-sea-land#v6" }) })).toBe(
      "/book/genesis/1#v6",
    );
    expect(runBoot({ last: fresh({ sceneId: "creation-sky-sea-land", verse: 8 }) })).toBe("/book/genesis/1#v8");
    expect(runBoot({ last: fresh({ sceneId: "creation-sky-sea-land" }) })).toBe("/book/genesis/1#v6");
    expect(runBoot({ last: fresh({ sceneId: "come-and-see", verse: 46, href: "/scene/come-and-see#v46" }) })).toBe("/book/john/1#v46");
    expect(runBoot({ last: fresh({ sceneId: "writing-in-the-dust", verse: 5 }) })).toBe("/book/john/8#v5");
    expect(runBoot({ last: fresh({ sceneId: "writing-in-the-dust", verse: 60 }) })).toBe("/book/john/7#v60");
  });

  it("keeps chapter positions as they are", () => {
    expect(runBoot({ last: fresh({ sceneId: "", verse: 6, href: "/book/genesis/1#v6" }) })).toBe("/book/genesis/1#v6");
  });

  it("matches the TypeScript mapping for every scene and a spread of verses", { timeout: 30_000 }, () => {
    const table = launchSceneTable();
    expect(Object.keys(table).length).toBeGreaterThan(100);
    for (const id of Object.keys(table)) {
      const span = sceneSpanForId(id)!;
      const verses = [undefined, span.startVerse, span.endVerse, span.startVerse + 1, 1, 200];
      for (const verse of verses) {
        const expected = chapterHrefForScene(id, verse);
        const last = fresh({ sceneId: id, ...(verse ? { verse } : {}) });
        expect(runBoot({ last }), `${id} v${verse}`).toBe(expected);
      }
    }
  });

  it("does not run for review links, in-app referrers, deep links or after the window", () => {
    const legacy = fresh({ sceneId: "creation-sky-sea-land", verse: 6 });
    expect(runBoot({ last: legacy, search: "?review=1" })).toBeUndefined();
    expect(runBoot({ last: legacy, search: "?_vercel_share=abc&review=1" })).toBeUndefined();
    expect(runBoot({ last: legacy, search: "?review=resume-v6" })).toBeUndefined();
    expect(runBoot({ last: legacy, referrer: "https://emmaus.example/book/genesis" })).toBeUndefined();
    expect(runBoot({ last: legacy, path: "/book/genesis/1", hash: "#v6" })).toBeUndefined();
    expect(runBoot({ last: { sceneId: "creation-sky-sea-land", at: Date.now() - 5 * 60 * 60 * 1000, verse: 6 } })).toBeUndefined();
  });
});

describe("Option B: wiring and design rules", () => {
  it("the chapter page renders the scene chip under the title", () => {
    const page = src("src/app/book/[slug]/[chapter]/page.tsx");
    expect(page).toContain("<ChapterSceneChip");
    expect(page).toContain("scenesForChapter(book.slug, n)");
    const title = page.indexOf("<h1>");
    const chip = page.indexOf("<ChapterSceneChip");
    expect(chip).toBeGreaterThan(title);
  });

  it("the chip reads 'View the scene: <title>', links to the scene and hides without a scene", () => {
    const chip = src("src/components/book/ChapterSceneChip.tsx");
    expect(chip).toContain("View the scene: {scene.title}");
    expect(chip).toContain("`/scene/${scene.id}#v${verse}`");
    expect(chip).toContain("if (scenes.length === 0) return null;");
    expect(chip).toContain('addEventListener("hashchange"');
    expect(chip).toContain("LISTEN_PLACE_EVENT");
  });

  it("every resume entry point uses the chapter-first helpers", () => {
    expect(src("src/components/RecordLastScene.tsx")).toContain("chapterHrefForScene");
    expect(src("src/components/ResumeLaunch.tsx")).toContain("resumeBootScript");
    expect(src("src/lib/activeBook.ts")).toContain("resumeTargetHref(lastSceneId, lastVerse)");
    expect(src("src/components/ContinueListeningBar.tsx")).toContain("chapterResumeHref");
    expect(src("src/components/ContinueListeningBar.tsx")).toContain("href={openHref}");
    // Audit finding 8: the Continue tab was removed; the Home card and hub buttons resume instead.
    expect(src("src/components/MainNav.tsx")).not.toContain("continueTabHref");
    const progress = src("src/lib/continueProgress.ts");
    expect(progress).toContain("resumeTargetHref(id, verse, lastHere)");
    expect(progress).toContain("export function resumeTargetHref");
  });

  it("does not fade neighbouring verses and keeps the audio components untouched", () => {
    const css = src("src/app/resume-option-b.css");
    expect(css).not.toMatch(/opacity\s*:/);
    expect(css).toContain(":target");
    expect(css).toContain("var(--highlight-verse)");
    expect(src("src/app/layout.tsx")).toContain('import "./resume-option-b.css"');
    // Option B must not edit these (the play bar branch owns them).
    expect(css).not.toContain("resume-listen");
  });
});
