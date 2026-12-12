import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  A2HS_DISMISS_LABEL,
  A2HS_STEP_COPY,
  a2hsStepsFor,
  detectA2hsBrowser,
  hideA2hsSteps,
  shouldShowA2hsSteps,
} from "@/lib/addToHomeScreen";
import { hasResumeTarget, writeLastScene } from "@/lib/continueProgress";
import {
  START_WITH_JOHN_ID,
  continueChapterCta,
  doneWithLabel,
  finishedChapterLabel,
  getReadingPlan,
  readTheRestLabel,
} from "@/lib/readingPlans";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function stubStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
    dispatchEvent: () => true,
  });
  return store;
}

describe("UX label fixes", () => {
  it("1. hides the whole Go to section until there is a resume target", () => {
    stubStorage();
    expect(hasResumeTarget()).toBe(false);
    writeLastScene("the-word-became-flesh");
    expect(hasResumeTarget()).toBe(true);
    vi.unstubAllGlobals();

    // The Go to section is gone; Home always shows the quiet link row, and Continue is its own card.
    const dash = src("src/components/dashboard/HomeDashboard.tsx");
    expect(dash).not.toContain("canResume");
    expect(dash).not.toContain('data-testid="dash-goto"');
    expect(src("src/components/HomeQuickLinks.tsx")).toContain('data-testid="home-quick-links"');
  });

  it("2. keeps only Read the rest on a plan chapter-a-day scene, and Continue on other partial scenes", () => {
    expect(readTheRestLabel("John", 1)).toBe("Read the rest of John 1");
    expect(continueChapterCta({ passageRef: "John 2:1-12", book: "John", chapter: 2 })).toEqual({
      kind: "read-the-rest",
      label: "Read the rest of John 2",
      href: "/book/john/2#v13",
    });
    const end = src("src/components/plans/PlanReadingEnd.tsx");
    const player = src("src/components/ScenePlayer.tsx");
    expect(end).toContain("readTheRestLabel");
    expect(end).toContain("chapterDayOnScene && continueChapterHref");
    expect(end).not.toContain("!location.chapterHref");
    expect(player).toContain("planOwnsContinue");
    expect(player).toContain("continueChapter && !planOwnsContinue");
  });

  it("3. renames the scene Done button to Finish this scene", () => {
    const scene = src("src/components/collection/SceneCompletion.tsx");
    expect(scene).toContain("Finish this scene");
    expect(scene).toContain('data-testid="i-finished"');
    expect(scene).not.toMatch(/>\s*Done\s*</);
  });

  it("4. labels a locked album card Unlock", () => {
    const card = src("src/components/collection/TradingCard.tsx");
    expect(card).toMatch(/🔒 <\/span>\s*Unlock\s*<\/span>/);
    expect(card).not.toContain("Open the scene to unlock");
    expect(card).not.toContain("🔒 →");
  });

  it("5. uses Listen for scene and chapter play, and keeps Pause", () => {
    const player = src("src/components/ScenePlayer.tsx");
    const narration = src("src/components/ChapterNarration.tsx");
    expect(player).toContain("▶ Listen");
    expect(player).toContain("⏸ Pause");
    expect(player).not.toContain("▶ Start");
    expect(player).not.toContain("▶ Resume");
    expect(player).toContain("Tap Listen to hear");
    expect(narration).toContain("Listen");
    expect(narration).toContain("Pause");
  });

  it("6. labels every book-hub link with just the book name", () => {
    const files = [
      "src/app/scene/[id]/page.tsx",
      "src/components/book/ScenePinNav.tsx",
      "src/app/book/[slug]/[chapter]/page.tsx",
      "src/app/page.tsx",
      "src/components/BookIntroCard.tsx",
      "src/components/HomeStoryFocus.tsx",
      "src/app/quizzes/page.tsx",
    ].map(src).join("\n");
    expect(files).not.toContain("Back to {nav.hub.name}");
    expect(files).not.toContain("See all of {book}");
    expect(files).not.toContain("See all of {name}");
    expect(files).not.toContain("<Link href={hub}>Continue</Link>");
    expect(files).not.toContain("Back to ${book.name}");
    expect(files).not.toContain("Back to {name}");
    // Dec 4: one back button per page (BackButton), labelled with just the book name.
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).toContain("<BackButton href={back.href} label={back.label} />");
    expect(src("src/app/scene/[id]/page.tsx")).toContain("<BackButton href={hubHref} label={nav.hub.name} />");
    // Audit finding 8: the Continue tab is gone; the header is Home and My Album.
    expect(src("src/lib/navSections.ts")).not.toContain('label: "Continue"');
  });

  it("7. renames View collection to View My Album", () => {
    const scene = src("src/components/collection/SceneCompletion.tsx");
    const reveal = src("src/components/collection/UnlockReveal.tsx");
    expect(scene).toContain("View My Album");
    expect(reveal).toContain("View My Album");
    expect(scene + reveal).not.toContain("View collection");
  });

  it("8. labels the browse-scenes chip Browse scenes", () => {
    const links = src("src/components/HomeQuickLinks.tsx");
    expect(links).toContain('href="#browse-scenes"');
    expect(links).toContain("openBrowseScenesList");
    expect(links).toContain('data-testid="home-link-browse"');
    expect(links).toContain("Browse scenes");
    expect(links).not.toContain("All pictures");
  });

  it("9. uses Not now on Home and Settings, and hides install steps once dismissed", () => {
    expect(A2HS_DISMISS_LABEL).toBe("Not now");
    expect(shouldShowA2hsSteps(false, false, true)).toBe(true);
    expect(shouldShowA2hsSteps(true, false, true)).toBe(false);
    expect(shouldShowA2hsSteps(false, true, true)).toBe(false);
    stubStorage();
    hideA2hsSteps();
    expect(shouldShowA2hsSteps(true, false, true)).toBe(false);
    vi.unstubAllGlobals();
    const ui = src("src/components/pwa/AddToHomeScreen.tsx");
    expect(ui.match(/A2HS_DISMISS_LABEL/g)?.length).toBeGreaterThanOrEqual(1);
    expect(ui).toContain("hideA2hsSteps");
    expect(ui).toContain("dismissA2hs");
    expect(ui).not.toContain("Hide these steps");
    expect(ui).toContain("shouldShowA2hsSteps");
  });

  it("10. shows install steps per browser and keeps the native Android Chrome prompt", () => {
    const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
    const iosChrome = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1";
    const iosFirefox = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/120.0 Mobile/15E148 Safari/605.1";
    const androidChrome = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
    const samsung = "Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/120.0.0.0 Mobile Safari/537.36";
    const desktop = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

    expect(detectA2hsBrowser(safari)).toBe("ios-safari");
    expect(detectA2hsBrowser(iosChrome)).toBe("ios-other");
    expect(detectA2hsBrowser(iosFirefox)).toBe("ios-other");
    expect(detectA2hsBrowser("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).toBe("ios-safari");
    expect(detectA2hsBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15", 5)).toBe("ios-safari");
    expect(detectA2hsBrowser(androidChrome)).toBe("android-chrome");
    expect(detectA2hsBrowser(samsung)).toBe("samsung");
    expect(detectA2hsBrowser(desktop)).toBe("desktop");

    expect(A2HS_STEP_COPY["ios-safari"][0]).toBe("Tap Share (the square with an arrow, or under the ••• menu)");
    expect(a2hsStepsFor("ios-safari", false).items).toEqual(A2HS_STEP_COPY["ios-safari"]);
    expect(a2hsStepsFor("ios-other", false).items[0]).toBe("Open the Share menu.");
    expect(a2hsStepsFor("android-chrome", true)).toEqual({ kind: "android-chrome", items: [], useNativePrompt: true });
    expect(a2hsStepsFor("android-chrome", false).items[0]).toMatch(/Add to Home screen or Install app/);
    expect(a2hsStepsFor("samsung", false).items[0]).toMatch(/Add page to, then Home screen/);
    expect(a2hsStepsFor("desktop", true).useNativePrompt).toBe(true);
    expect(a2hsStepsFor("desktop", false).items[0]).toMatch(/Add to Home Screen or Install app/);
    expect(JSON.stringify(A2HS_STEP_COPY)).not.toMatch(/iOS 16/);

    const ui = src("src/components/pwa/AddToHomeScreen.tsx");
    expect(ui).toContain("beforeinstallprompt");
    expect(ui).toContain("detectA2hsBrowser");
    expect(ui).toContain("a2hsStepsFor");
  });
});

describe("label confirmations from the review list", () => {
  it("keeps plan Done with Book n as the control that finishes a plan day", () => {
    const plan = getReadingPlan(START_WITH_JOHN_ID)!;
    expect(doneWithLabel(plan.days[0]!)).toBe("Done with John 1");
    const end = src("src/components/plans/PlanReadingEnd.tsx");
    expect(end).toContain('data-testid="plan-done-with"');
    expect(end).toContain("markPlanDay");
    expect(end).toContain("Done with");
    expect(end).toContain("chapterDay && locationRef.current.sceneId");
    const scene = src("src/components/collection/SceneCompletion.tsx");
    expect(scene).toContain("Finish this scene");
    expect(scene).not.toContain("markPlanDay");
  });

  it("sends View My Album to the album page", () => {
    const scene = src("src/components/collection/SceneCompletion.tsx");
    const reveal = src("src/components/collection/UnlockReveal.tsx");
    expect(scene).toContain('href="/collection"');
    expect(scene).toContain("View My Album");
    expect(reveal).toContain('href="/collection"');
    expect(reveal).toContain("View My Album");
  });

  it("keeps Finished Book n as the plan-flow label, not above the chapter buttons", () => {
    expect(finishedChapterLabel("John", 2)).toBe("Finished John 2");
    expect(src("src/components/plans/PlanReadingEnd.tsx")).toContain("finishedChapterLabel");
    expect(src("src/app/book/[slug]/[chapter]/page.tsx")).not.toContain("finishedChapterLabel");
    expect(src("src/components/StoryStepNav.tsx")).not.toContain("finishedLabel");
  });
});

describe("divine speech legend and official BSB quotes", () => {
  it("shows the LORD legend only when the passage has a the_lord speaker", () => {
    const player = src("src/components/ScenePlayer.tsx");
    const chapter = src("src/components/ChapterNarration.tsx");
    const pane = src("src/components/scripture/ScripturePane.tsx");
    // The three readers share divineLegendFlags: hasLord is true only for a the_lord / voice_from_heaven speaker.
    expect(pane).toContain("divineLegendFlags(speakerLayout");
    expect(player).toContain("divineLegendFlags(laidOut");
    expect(chapter).toContain("divineLegendFlags(laidOut");
    const marks = src("src/lib/speech/jesusMark.ts");
    expect(marks).toContain("hasLord: GOD_SPEAKERS.some((speaker) => passageHasSpeaker(verses, speaker))");
    expect(player).not.toContain('hasLord={!passageHasSpeaker(laidOut, "jesus") || passageHasSpeaker(laidOut, "the_lord")}');
    expect(chapter).not.toContain('hasLord={!passageHasSpeaker(laidOut, "jesus") || passageHasSpeaker(laidOut, "the_lord")}');
  });

  it("quotes John 6:20 and Genesis 50:20 byte-exact from the official BSB text", () => {
    const official = fs.readFileSync(path.join(root, "data/bsb-official.txt"), "utf8");
    const verse = (ref: string) => {
      const line = official.split(/\r?\n/).find((row) => row.startsWith(ref + "\t"));
      expect(line, ref).toBeTruthy();
      return line!.split("\t").slice(1).join("\t");
    };
    const john = verse("John 6:20");
    const genesis = verse("Genesis 50:20");
    expect(john).toBe("But Jesus spoke up: “It is I; do not be afraid.”");
    expect(genesis).toBe(
      "As for you, what you intended against me for evil, God intended for good, in order to accomplish a day like this—to preserve the lives of many people.",
    );
    const card = fs.readFileSync(path.join(root, "src/data/cards/john.json"), "utf8");
    expect(card).toContain(john);
    expect(src("src/data/books/genesis.json")).toContain(genesis);
  });
});
