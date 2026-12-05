import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { scenesForBook } from "@/lib/cards";
import {
  DEFAULT_SHARE_STARTER,
  DEMO_SHARE_SAMPLE_TEXT,
  LIVE_SITE_ORIGIN,
  LOCAL_DATA_NOTICE,
  SHARE_TITLE,
  allReflectionPrompts,
  isReflectDemo,
  isReflectionSceneId,
  isShareDemo,
  parseSavedReflection,
  publicSceneUrl,
  reflectionCopyText,
  reflectionPromptFor,
  reflectionShareContent,
  reflectionStorageKey,
  shareUrlOmitsReflection,
} from "@/lib/reflections";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("scene reflection prompts", () => {
  it("has a short prompt for every built Genesis scene", () => {
    const built = scenesForBook("genesis").filter((scene) => scene.status === "built");
    expect(built.length).toBeGreaterThan(0);
    const prompts = allReflectionPrompts();
    expect(new Set(prompts.map((item) => item.sceneId)).size).toBe(prompts.length);
    for (const scene of built) {
      const entry = reflectionPromptFor(scene.id);
      expect(entry, scene.id).toBeTruthy();
      expect(entry!.prompt.length, scene.id).toBeGreaterThan(20);
      expect(entry!.prompt.length, scene.id).toBeLessThan(140);
      expect(entry!.passageRef).toMatch(/^Genesis /);
      expect(entry!.prompt).not.toMatch(/you must|you should believe|doctrine|theology/i);
    }
  });

  it("parses a per-scene storage key and saved text", () => {
    expect(reflectionStorageKey("creation-light")).toBe("pba.reflection.v1.creation-light");
    expect(isReflectionSceneId("creation-light")).toBe(true);
    expect(isReflectionSceneId("../etc/passwd")).toBe(false);
    expect(parseSavedReflection("creation-light", { text: "  the light  ", updatedAt: 10 })).toEqual({
      sceneId: "creation-light",
      text: "the light",
      updatedAt: 10,
    });
    expect(parseSavedReflection("creation-light", { text: "   " })).toBeNull();
  });

  it("treats only demo=reflect as the on-demand prompt trigger", () => {
    expect(isReflectDemo("reflect")).toBe(true);
    expect(isReflectDemo("reveal")).toBe(false);
    expect(isReflectDemo("unlock-some")).toBe(false);
    expect(isReflectDemo("share")).toBe(false);
  });
});

describe("reflection share helpers", () => {
  const prompt = reflectionPromptFor("creation-people");
  const saved = {
    sceneId: "creation-people",
    text: DEMO_SHARE_SAMPLE_TEXT,
    updatedAt: 1,
  };

  it("builds an Emmaus invitation with a scene-only public link", () => {
    expect(prompt).toBeTruthy();
    expect(prompt!.passageRef).toBe("Genesis 1:26-31");
    expect(DEFAULT_SHARE_STARTER).toContain("Emmaus");
    expect(DEFAULT_SHARE_STARTER.toLowerCase()).toContain("want to read it with me");
    const share = reflectionShareContent(saved, prompt);
    expect(share.title).toBe(SHARE_TITLE);
    expect(share.title).toContain("Emmaus");
    expect(share.text.startsWith(DEFAULT_SHARE_STARTER)).toBe(true);
    expect(share.text).toContain(DEMO_SHARE_SAMPLE_TEXT);
    expect(share.text).toContain("Genesis 1:26-31");
    expect(share.url).toBe(`${LIVE_SITE_ORIGIN}/scene/creation-people`);
    expect(share.url).toBe(publicSceneUrl("creation-people"));
    expect(share.url).not.toContain("?");
    expect(share.url).not.toContain(DEMO_SHARE_SAMPLE_TEXT);
    expect(share.url).not.toContain(encodeURIComponent(DEMO_SHARE_SAMPLE_TEXT));
    expect(shareUrlOmitsReflection(share)).toBe(true);
    expect(reflectionCopyText(share)).toBe(`${share.text}\n\n${share.url}`);
    expect(reflectionCopyText(share)).toContain(LIVE_SITE_ORIGIN);
  });

  it("lets the starter line be edited without putting the note in the URL", () => {
    const share = reflectionShareContent(saved, prompt, "Come walk through this with me in Emmaus.");
    expect(share.text.startsWith("Come walk through this with me in Emmaus.")).toBe(true);
    expect(share.text).toContain(DEMO_SHARE_SAMPLE_TEXT);
    expect(share.url).toBe(publicSceneUrl("creation-people"));
    expect(shareUrlOmitsReflection(share)).toBe(true);
  });

  it("treats only demo=share as the on-demand share trigger", () => {
    expect(isShareDemo("share")).toBe(true);
    expect(isShareDemo("reflect")).toBe(false);
    expect(isShareDemo("reveal")).toBe(false);
    expect(isShareDemo("unlock-some")).toBe(false);
  });
});

describe("reflection wiring", () => {
  const scene = read("src/components/collection/SceneCompletion.tsx");
  const prompt = read("src/components/collection/ReflectionPrompt.tsx");
  const saved = read("src/components/collection/SavedReflection.tsx");
  const shareUi = read("src/components/collection/ReflectionShare.tsx");
  const collection = read("src/components/collection/CollectionClient.tsx");
  const collectionPage = read("src/app/collection/page.tsx");
  const storage = read("src/lib/reflectionStorage.ts");
  const css = read("src/app/globals.css");
  const compliance = read("tests/compliance.test.ts");

  it("does not open a reflection popup after a scene; the journal stays in the lesson", () => {
    expect(scene).not.toContain("ReflectionPrompt");
    expect(scene).not.toContain("setShowPrompt");
    expect(scene).not.toContain("isReflectDemo");
    expect(scene).toContain("UnlockReveal");
    expect(scene).toContain("newly.length > 0");
    expect(scene).toContain("SavedReflection");
    expect(read("src/components/SceneJournalLine.tsx")).toContain('data-testid="scene-journal"');
    expect(read("src/components/ScenePlayer.tsx")).not.toContain("SceneJournalLine");
    expect(prompt).toContain('role="dialog"');
    expect(prompt).toContain('aria-modal="true"');
    expect(prompt).toContain("focusableElements");
    expect(prompt).toContain("Escape");
    expect(prompt).toContain("Just sit with it");
    expect(prompt).toContain("Your reflection (optional)");
    expect(prompt).toContain("LocalDataNotice");
    expect(prompt).toContain('data-testid="reflection-save"');
    expect(saved).toContain("Edit");
    expect(saved).toContain("Delete");
    expect(saved).toContain("ReflectionShare");
    expect(saved).toContain("defaultShareOpen");
    expect(scene).toContain("isShareDemo");
    expect(scene).toContain("DEMO_SHARE_SAMPLE_TEXT");
    expect(shareUi).toContain("Share with a friend");
    expect(shareUi).toContain("A note you can edit");
    expect(shareUi).toContain("navigator.share");
    expect(shareUi).toContain("Copy link");
    expect(shareUi).toContain("Copy text");
    expect(shareUi).toContain("The link goes to the scene only.");
    expect(shareUi).toContain('data-testid="reflection-share-starter"');
    expect(shareUi).toContain("onClick={shareNative}");
    expect(shareUi).toContain("await navigator.share(payload)");
    expect(collection).toContain("MyReflections");
    expect(scene).toContain("isShareDemo");
    expect(collectionPage).not.toContain("Preview tip");
    expect(collectionPage).not.toContain("?demo=");
    expect(storage).toContain("localStorage");
    expect(storage).toContain("reflectionStorageKey");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toMatch(/@media \(max-width: 430px\)/);
    expect(css).toContain("max-height: calc(100dvh - 20px)");
    expect(css).toContain("min-height: 48px");
    expect(css).toMatch(/@media \(max-width: 700px\)/);
    expect(prompt).toContain('data-testid="reflection-prompt-close"');
    expect(prompt).toContain("useAutoGrowTextarea");
    expect(shareUi).toContain("useAutoGrowTextarea");

    expect(LOCAL_DATA_NOTICE).toBe("Saved only on this device.");
    expect(compliance).toContain("src/lib/reflectionStorage.ts");
  });

  it("does not put reflections on a server or auto-share them", () => {
    expect(prompt).not.toMatch(/fetch\(|navigator\.share|autoPlay/);
    expect(saved).not.toMatch(/fetch\(/);
    expect(shareUi).not.toMatch(/fetch\(/);
    expect(shareUi).toContain("onClick={shareNative}");
    expect(storage).not.toMatch(/fetch\(|indexedDB|sessionStorage/);
  });
});
