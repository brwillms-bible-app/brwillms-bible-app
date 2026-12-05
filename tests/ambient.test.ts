import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  AMBIENT_BED_GAIN,
  AMBIENT_DUCKED_GAIN,
  AMBIENT_SOURCES,
  AMBIENT_TYPES,
  SCENE_AMBIENT_TYPE,
  ambientGain,
  ambientRampSeconds,
  ambientSourceFor,
  ambientTypeForScene,
} from "@/lib/ambient";
import { DEFAULT_SETTINGS, parseAppSettings } from "@/lib/appSettings";
import { scenes } from "@/lib/content";
import { OT_REGISTRY } from "@/lib/otRegistry";

// Text-only books have no Listen control, so they carry no atmosphere bed yet.
const TEXT_ONLY_SCENE_IDS = new Set(
  OT_REGISTRY.filter((b) => (b.index as { textOnly?: boolean }).textOnly).flatMap((b) => (b.scenes as { scenes: { id: string }[] }).scenes.map((s) => s.id)),
);

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("ambient textures", () => {
  it("defaults Ambient sounds to on, and missing stored values stay on", () => {
    expect(DEFAULT_SETTINGS.ambientSounds).toBe(true);
    expect(parseAppSettings({}).ambientSounds).toBe(true);
    expect(parseAppSettings({ ambientSounds: false }).ambientSounds).toBe(false);
    expect(parseAppSettings({ ambientSounds: "no" }).ambientSounds).toBe(true);
  });

  it("places an Ambient sounds switch next to Narration in Settings, styled like the other toggles", () => {
    const menu = src("src/components/SettingsMenu.tsx");
    expect(menu).toMatch(/<ToggleSwitch\s+label="Narration"/);
    expect(menu).toMatch(/<ToggleSwitch\s+label="Ambient sounds"/);
    expect(menu).toContain('testId="settings-ambient-sounds"');
    expect(menu).toContain("unlockAmbient");
    expect(menu).toContain("writeAppSettings({ ambientSounds })");
  });

  it("tags every Genesis and John scene, plus the bundled Luke Nativity scene", () => {
    expect(scenes.length).toBeGreaterThan(100);
    const missing = scenes.filter((scene) => !TEXT_ONLY_SCENE_IDS.has(scene.id) && !ambientTypeForScene(scene.id));
    expect(missing.map((scene) => scene.id)).toEqual([]);
    expect(ambientTypeForScene("unknown-scene")).toBeNull();
    expect(ambientTypeForScene(undefined)).toBeNull();
  });

  it("maps distinctive settings to the expected beds", () => {
    expect(SCENE_AMBIENT_TYPE["garden-of-eden"]).toBe("garden");
    expect(SCENE_AMBIENT_TYPE["the-flood"]).toBe("sea");
    expect(SCENE_AMBIENT_TYPE["tower-of-babel"]).toBe("city");
    expect(SCENE_AMBIENT_TYPE["abram-called"]).toBe("desert");
    expect(SCENE_AMBIENT_TYPE["covenant-promise"]).toBe("night");
    expect(SCENE_AMBIENT_TYPE["jacob-wrestles"]).toBe("river");
    expect(SCENE_AMBIENT_TYPE["binding-of-isaac"]).toBe("wilderness");
    expect(SCENE_AMBIENT_TYPE["nicodemus-at-night"]).toBe("night");
    expect(SCENE_AMBIENT_TYPE["walking-on-the-water"]).toBe("sea");
    expect(SCENE_AMBIENT_TYPE["breakfast-by-the-sea"]).toBe("sea");
    expect(SCENE_AMBIENT_TYPE["the-arrest-in-the-garden"]).toBe("garden");
    expect(SCENE_AMBIENT_TYPE["the-woman-at-the-well"]).toBe("river");
    expect(SCENE_AMBIENT_TYPE["before-pilate"]).toBe("city");
  });

  it("ships a CC0 loop for each type, with wilderness sharing the desert file", () => {
    expect(AMBIENT_SOURCES.map((source) => source.type)).toEqual([...AMBIENT_TYPES]);
    for (const source of AMBIENT_SOURCES) {
      expect(source.license).toBe("CC0");
      expect(source.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
      expect(source.url).toMatch(/^https:\/\/freesound\.org\/people\//);
      const rel = source.src.replace(/^\//, "");
      const file = path.join(root, "public", rel);
      expect(fs.existsSync(file), source.src).toBe(true);
      const size = fs.statSync(file).size;
      expect(size).toBeGreaterThan(80_000);
      expect(size).toBeLessThan(600_000);
    }
    expect(ambientSourceFor("wilderness").src).toBe(ambientSourceFor("desert").src);
  });

  it("ducks the bed smoothly under narration and rises more slowly after", () => {
    expect(AMBIENT_BED_GAIN).toBe(0.07);
    expect(AMBIENT_DUCKED_GAIN).toBe(0.015);
    expect(ambientGain(false, false)).toBe(0);
    expect(ambientGain(true, false)).toBe(AMBIENT_BED_GAIN);
    expect(ambientGain(true, true)).toBe(AMBIENT_DUCKED_GAIN);
    expect(AMBIENT_DUCKED_GAIN).toBeLessThan(AMBIENT_BED_GAIN);
    expect(ambientRampSeconds(AMBIENT_BED_GAIN, AMBIENT_DUCKED_GAIN)).toBe(0.4);
    expect(ambientRampSeconds(AMBIENT_DUCKED_GAIN, AMBIENT_BED_GAIN)).toBe(0.9);
    expect(ambientRampSeconds(0, AMBIENT_BED_GAIN)).toBe(0.7);
  });

  it("starts the bed from a user gesture in the scene player and ducks when narration plays", () => {
    const player = src("src/components/ScenePlayer.tsx");
    expect(player).toContain("useAmbientBed");
    expect(player).toContain("unlockAmbient");
    expect(player).toContain("setNarrationPlaying");
    expect(player).toContain('data-testid="ambient-status"');
    expect(player).not.toContain("iPhones and iPads block audio that starts by itself");
    const engine = src("src/lib/ambientEngine.ts");
    expect(engine).not.toMatch(/\.autoplay\s*=|autoPlay/);
    expect(engine).toContain("Must be unlocked from a user gesture");
    expect(engine).toContain("node.loop = true");
    expect(src("src/lib/ambientEngine.ts")).toContain("node.playbackRate.value = 1");
    expect(src("src/lib/ambientEngine.ts")).toContain("createGain");
    expect(src("src/lib/ambientEngine.ts")).not.toMatch(/wakeLock|navigator\.wakeLock/);
    expect(src("src/components/JourneyListenButton.tsx")).toContain('setNarrationPlaying("journey"');
    expect(src("src/components/ChapterNarration.tsx")).toContain('setNarrationPlaying("verses"');
  });

  it("starts narration with the atmosphere when Start the story is tapped, before any await", () => {
    const player = src("src/components/ScenePlayer.tsx");
    const start = player.slice(player.indexOf("const start"), player.indexOf("const data ="));
    const playAt = start.indexOf("playSpeech()");
    const awaitAt = start.indexOf("await fetch");
    expect(playAt).toBeGreaterThan(0);
    expect(awaitAt).toBeGreaterThan(playAt);
    expect(start).toContain("unlockAmbient()");
    expect(start.indexOf("unlockAmbient()")).toBeLessThan(awaitAt);
    // Garden of Eden has saved narration, as production does; this is not a missing-file issue.
    expect(src("src/data/audio.json")).toContain('"/audio/genesis-2-1-25.m4a"');
    expect(src("src/data/scenes.json")).toContain('"id": "garden-of-eden"');
  });

  it("lists CC0 sources on the copyright page and never calls ElevenLabs for atmosphere", () => {
    const page = src("src/app/copyright/page.tsx");
    expect(page).toContain("Ambient sounds");
    expect(page).toContain("dhallcomposer");
    expect(page).toContain("SamsterBirdies");
    expect(page).toContain("qubodup");
    expect(page).toContain("DreamSavvyr");
    expect(page).toContain("MrFossy");
    expect(page).toContain("steaq");
    expect(page).toContain("creativecommons.org/publicdomain/zero/1.0");
    const ambientFiles = [
      "src/lib/ambient.ts",
      "src/lib/ambientEngine.ts",
      "src/components/useAmbientBed.ts",
    ];
    for (const rel of ambientFiles) {
      expect(src(rel)).not.toMatch(/elevenlabs|ElevenLabs|api\.elevenlabs/i);
    }
  });
});
