import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { V1_SCENE_IDS } from "@/lib/v1Scope";
import {
  RESUME_WINDOW_MS,
  START_SCENE_ID,
  continueHref,
  earnedV1SceneIds,
  isFreshResume,
  isResumeHref,
  nextUnearnedV1SceneId,
  parseLastScene,
  resolveContinueChoice,
  resolveLaunchNavigation,
  resumeBootScript,
  resumeHref,
  v1SceneSummaries,
} from "@/lib/continueProgress";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const scenes = v1SceneSummaries();
const RESUME_BOOT_SCRIPT = resumeBootScript();

describe("continue / next-scene logic", () => {
  it("falls back to Start here: Day One when nothing is stored", () => {
    const choice = resolveContinueChoice({ scenes });
    expect(choice.kind).toBe("start");
    expect(choice.sceneId).toBe(START_SCENE_ID);
    expect(choice.title).toBe("Day One: Light Shines");
    expect(choice.nextSceneId).toBe(START_SCENE_ID);
    expect(choice.earnedCount).toBe(0);
    expect(choice.total).toBe(V1_SCENE_IDS.length);
  });

  it("picks the first unearned v1 scene as Up next after a partial collection", () => {
    const completed = V1_SCENE_IDS.slice(0, 2);
    const choice = resolveContinueChoice({ completedSceneIds: [...completed, "word-was-god"], scenes });
    expect(earnedV1SceneIds([...completed, "word-was-god"])).toEqual([...completed]);
    expect(nextUnearnedV1SceneId(completed)).toBe(V1_SCENE_IDS[2]);
    expect(choice.kind).toBe("up-next");
    expect(choice.sceneId).toBe(V1_SCENE_IDS[2]);
    expect(choice.title).toBe("Sun, Stars, and Creatures");
    expect(choice.nextSceneId).toBe(V1_SCENE_IDS[2]);
    expect(choice.earnedCount).toBe(2);
  });

  it("prefers an unearned lastScene over the next story-order scene", () => {
    const completed = V1_SCENE_IDS.slice(0, 2);
    const lastSceneId = V1_SCENE_IDS[4];
    const choice = resolveContinueChoice({ completedSceneIds: completed, lastSceneId, scenes });
    expect(choice.kind).toBe("continue");
    expect(choice.sceneId).toBe("garden-of-eden");
    // Resume is chapter-first (Option B): the card opens the chapter reader, not the scene page.
    expect(choice.title).toBe("Genesis 2");
    expect(choice.nextSceneId).toBe("garden-of-eden");
    expect(choice.href).toBe("/book/genesis/2#v1");
  });

  it("keeps Continue on the last scene and verse even after that scene is earned", () => {
    const completed = V1_SCENE_IDS.slice(0, 5);
    const choice = resolveContinueChoice({
      completedSceneIds: completed,
      last: { sceneId: "garden-of-eden", at: 1, verse: 8, href: "/scene/garden-of-eden#v8" },
      scenes,
    });
    expect(choice.kind).toBe("continue");
    expect(choice.sceneId).toBe("garden-of-eden");
    expect(choice.verse).toBe(8);
    expect(choice.href).toBe("/book/genesis/2#v8");
  });

  it("points Continue at a non-v1 last scene and verse", () => {
    const choice = resolveContinueChoice({
      last: { sceneId: "come-and-see", at: 1, verse: 46, href: "/scene/come-and-see#v46" },
      scenes,
    });
    expect(choice.kind).toBe("continue");
    expect(choice.sceneId).toBe("come-and-see");
    expect(choice.href).toBe("/book/john/1#v46");
    expect(choice.title).toBe("John 1");
  });

  it("shows the finished state when every v1 scene is earned", () => {
    const choice = resolveContinueChoice({ completedSceneIds: [...V1_SCENE_IDS], scenes });
    expect(choice.kind).toBe("finished");
    expect(choice.sceneId).toBeNull();
    expect(choice.nextSceneId).toBeNull();
    expect(choice.earnedCount).toBe(V1_SCENE_IDS.length);
  });

  it("parses pba.lastScene.v1 payloads and ignores junk", () => {
    expect(parseLastScene({ sceneId: "the-fall", at: 123 })).toEqual({ sceneId: "the-fall", at: 123 });
    expect(parseLastScene({ sceneId: "", at: 1 })).toBeNull();
    expect(parseLastScene(null)).toBeNull();
    expect(parseLastScene({ sceneId: "the-fall", at: 123, verse: 7, href: "/scene/the-fall#v7" })).toEqual({
      sceneId: "the-fall",
      at: 123,
      verse: 7,
      href: "/scene/the-fall#v7",
    });
    expect(parseLastScene({ sceneId: "the-fall", at: 1, href: "https://evil.example/x" })).toEqual({
      sceneId: "the-fall",
      at: 1,
    });
  });
});

describe("resume href and launch routing", () => {
  const origin = "https://emmaus.example";
  const now = 1_700_000_000_000;
  const fresh = { sceneId: "the-fall", at: now - 60_000, verse: 11, href: "/scene/the-fall#v11" };
  const stale = { sceneId: "the-fall", at: now - RESUME_WINDOW_MS - 1, verse: 11, href: "/scene/the-fall#v11" };

  it("builds scene hrefs for starting a scene, and chapter hrefs for resuming one", () => {
    expect(continueHref("the-fall", 11)).toBe("/scene/the-fall#v11");
    expect(continueHref("the-fall")).toBe("/scene/the-fall");
    // A starting-a-scene href is still the scene; a RESUME href is the chapter at the verse.
    expect(resumeHref(fresh)).toBe("/book/genesis/3#v11");
    expect(isResumeHref("/scene/the-fall#v11")).toBe(true);
    expect(isResumeHref("/book/genesis/12#v4")).toBe(true);
    expect(isResumeHref("https://example.com/scene/the-fall")).toBe(false);
    expect(isFreshResume(fresh.at, now)).toBe(true);
    expect(isFreshResume(stale.at, now)).toBe(false);
    expect(RESUME_WINDOW_MS).toBe(4 * 60 * 60 * 1000);
  });

  it("reopens the exact verse on a cold home launch within the 4-hour window", () => {
    expect(
      resolveLaunchNavigation({ pathname: "/", referrer: "", origin, standalone: false, last: fresh, now }),
    ).toEqual({ action: "replace", href: "/book/genesis/3#v11" });
  });

  it("stays on home after the window and still leaves the Continue target at that verse", () => {
    expect(
      resolveLaunchNavigation({ pathname: "/", referrer: "", origin, standalone: false, last: stale, now }),
    ).toEqual({ action: "stay" });
    const choice = resolveContinueChoice({ last: stale, scenes });
    expect(choice.href).toBe("/book/genesis/3#v11");
  });

  it("treats a standalone Journey-hub restore as a launch, but lets deep links win", () => {
    expect(
      resolveLaunchNavigation({
        pathname: "/book/genesis",
        referrer: "",
        origin,
        standalone: true,
        last: stale,
        now,
      }),
    ).toEqual({ action: "replace", href: "/" });
    expect(
      resolveLaunchNavigation({
        pathname: "/book/genesis",
        referrer: "",
        origin,
        standalone: true,
        last: fresh,
        now,
      }),
    ).toEqual({ action: "replace", href: "/book/genesis/3#v11" });
    expect(
      resolveLaunchNavigation({
        pathname: "/scene/come-and-see",
        hash: "#v46",
        referrer: "",
        origin,
        standalone: true,
        last: stale,
        now,
      }),
    ).toEqual({ action: "stay" });
    expect(
      resolveLaunchNavigation({
        pathname: "/book/genesis/12",
        referrer: "",
        origin,
        standalone: false,
        last: stale,
        now,
      }),
    ).toEqual({ action: "stay" });
  });

  it("does not override in-app navigations that have a same-origin referrer", () => {
    expect(
      resolveLaunchNavigation({
        pathname: "/",
        referrer: `${origin}/book/genesis`,
        origin,
        standalone: false,
        last: fresh,
        now,
      }),
    ).toEqual({ action: "stay" });
  });

  it("inlines a before-paint boot script that uses the same 4-hour window and never sessionStorage", () => {
    expect(RESUME_BOOT_SCRIPT).toContain(String(RESUME_WINDOW_MS));
    expect(RESUME_BOOT_SCRIPT).toContain("pba.lastScene.v1");
    expect(RESUME_BOOT_SCRIPT).toContain("loc.replace");
    expect(RESUME_BOOT_SCRIPT).not.toMatch(/sessionStorage/);
    expect(RESUME_BOOT_SCRIPT).toContain("review=");
    expect(
      resolveLaunchNavigation({
        pathname: "/",
        search: "?review=after-day1",
        referrer: "",
        origin,
        standalone: false,
        last: fresh,
        now,
      }),
    ).toEqual({ action: "stay" });

    expect(src("src/app/layout.tsx")).toContain("<ResumeLaunch");
    expect(src("src/app/manifest.ts")).toContain('start_url: "/"');
    expect(src("src/app/manifest.ts")).toContain('display: "standalone"');
    expect(src("src/components/ContinueCard.tsx")).toContain("continueHref");
    expect(src("src/components/SyncedSpeechPassage.tsx")).toContain("id={`v${v.number}`}");
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).toContain("RecordLastScene");
  });
});

describe("ContinueCard SSR fallback", () => {
  it("server-renders Start here: Day One before storage hydrates", () => {
    const card = src("src/components/ContinueCard.tsx");
    const home = src("src/app/page.tsx") + src("src/components/HomeStoryFocus.tsx");
    const hub = src("src/components/book/BookHubClient.tsx");
    expect(card).toContain("Start here: ${START_SCENE_SHORT}");
    expect(card).toContain("function startView");
    expect(card).toContain("useState<ContinueChoice>(() => startView(fallback))");
    expect(card).not.toMatch(/useState\([^)]*readContinueChoice/);
    expect(home).toContain("<HomeContinueCard");
    expect(home).toContain("fallback={book.firstScene}");
    expect(card).toContain("export function HomeContinueCard");
    expect(card).toContain("export function useContinueChoice");
    expect(hub).toContain("<ContinueCard");
    expect(src("src/app/scene/[id]/page.tsx")).toContain("RecordLastScene");
    expect(src("src/components/RecordLastScene.tsx")).toContain("pba.lastScene.v1");
  });
});
