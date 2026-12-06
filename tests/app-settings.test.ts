import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  CURRENT_TRANSLATION_ID,
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  TRANSLATION_OPTIONS,
  parseAppSettings,
} from "@/lib/appSettings";
import { DEFAULT_PROVIDER_ID } from "@/lib/scripture/registry";
import { pdVersesForPassageLabel } from "@/lib/scripture/pdGenesis";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function contrast(a: string, b: string): number {
  const relLum = (hex: string) => {
    const h = hex.replace("#", "");
    const [r, g, bch] = [0, 2, 4].map((i) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bch;
  };
  const [L1, L2] = [relLum(a), relLum(b)];
  const hi = Math.max(L1, L2);
  const lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}

describe("app settings", () => {
  it("defaults to the in-code BSB provider, not ESV", () => {
    expect(DEFAULT_PROVIDER_ID).toBe("bsb");
    expect(CURRENT_TRANSLATION_ID).toBe("bsb");
    expect(DEFAULT_SETTINGS).toEqual({
      translation: "bsb",
      textSize: "m",
      narration: true,
      ambientSounds: true,
      nightMode: false,
      showVerseOfTheDay: true,
      keepScreenOnWhileListening: true,
    });
    expect(SETTINGS_STORAGE_KEY).toBe("pba.settings.v1");
  });

  it("parses known values and falls back to current defaults for junk", () => {
    expect(parseAppSettings({ translation: "kjv", textSize: "l", narration: false, ambientSounds: false, nightMode: true, showVerseOfTheDay: false, keepScreenOnWhileListening: false })).toEqual({
      translation: "bsb",
      textSize: "l",
      narration: false,
      ambientSounds: false,
      nightMode: true,
      showVerseOfTheDay: false,
      keepScreenOnWhileListening: false,
    });
    expect(parseAppSettings({ translation: "nlt", textSize: "xl", narration: "no" })).toEqual(DEFAULT_SETTINGS);
    expect(parseAppSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("defaults Keep screen on while listening to on when the stored key is missing", () => {
    expect(parseAppSettings({ translation: "bsb" }).keepScreenOnWhileListening).toBe(true);
    expect(src("src/components/SettingsMenu.tsx")).toMatch(/<ToggleSwitch\s+label="Keep screen on while listening"/);
    expect(src("src/components/ChapterNarration.tsx")).toContain("useScreenWakeLock");
    expect(src("src/components/ScenePlayer.tsx")).toContain("useScreenWakeLock");
  });

  it("lists ESV, KJV, BSB, WEB, and ASV, and marks BSB as Current in the panel", () => {
    expect(TRANSLATION_OPTIONS.map((option) => option.id)).toEqual(["esv", "kjv", "bsb", "web", "asv"]);
    const menu = src("src/components/SettingsMenu.tsx");
    expect(menu).toContain("Settings");
    expect(menu).not.toContain("More settings coming soon");
    expect(menu).toContain("writeAppSettings");
    expect(menu).toContain("CURRENT_TRANSLATION_ID");
    expect(menu).toContain("Current");
    expect(menu).toContain("Start over (keep settings)");
    expect(menu).toContain("Erase everything");
    expect(menu).toContain("Show verse of the day");
    expect(menu).toContain("Keep screen on while listening");
    expect(menu).toContain("Night mode");
    expect(menu).toContain("Text size");
    expect(menu).toContain("Narration");
    expect(menu).toContain("Ambient sounds");
    expect(menu).toContain('testId="settings-keep-screen-on"');
    expect(src("src/lib/appSettings.ts")).toContain("keepScreenOnWhileListening: true");
    expect(src("src/lib/appSettings.ts")).toContain('license: "licensed, via API"');
  });

  it("bundles public-domain KJV, WEB, and ASV for Genesis 1–50", () => {
    expect(pdVersesForPassageLabel("kjv", "Genesis 1:1-2")?.[0].text).toMatch(/In the beginning God created the heaven/);
    expect(pdVersesForPassageLabel("web", "Genesis 1:1")?.[0].text).toMatch(/In the beginning, God created the heavens/);
    expect(pdVersesForPassageLabel("asv", "Genesis 1:1")?.[0].text).toMatch(/In the beginning God created the heavens/);
    expect(pdVersesForPassageLabel("kjv", "Genesis 2")?.length).toBe(25);
    expect(pdVersesForPassageLabel("web", "Genesis 3")?.length).toBe(24);
    expect(pdVersesForPassageLabel("kjv", "Genesis 4")?.length).toBe(26);
    expect(pdVersesForPassageLabel("web", "Genesis 9")?.length).toBe(29);
    expect(pdVersesForPassageLabel("asv", "Genesis 10")?.length).toBe(32);
    expect(pdVersesForPassageLabel("asv", "Genesis 12:1-9")?.length).toBe(9);
    expect(pdVersesForPassageLabel("kjv", "Genesis 36:1")?.length).toBe(1);
    expect(pdVersesForPassageLabel("kjv", "Genesis 39:1")?.length).toBe(1);
    expect(pdVersesForPassageLabel("kjv", "Genesis 50:20")?.length).toBe(1);
    expect(pdVersesForPassageLabel("web", "Genesis 41")?.length).toBe(57);
  });

  it("turns off read-along and shows the BSB narration note when another translation is selected", () => {
    const player = src("src/components/ScenePlayer.tsx");
    expect(player).toContain('settings.translation === "bsb"');
    expect(player).toContain("Narration reads the BSB");
    expect(player).toContain("allowReadAlong");
    expect(player).toContain("showSpeakerPassage && laidOut");
    expect(player).toContain("settings.narration");
    expect(src("src/components/scripture/ScripturePane.tsx")).toContain("Narration reads the BSB");
    expect(src("src/components/JourneyListenButton.tsx")).toContain("settings.narration");
  });

  it("never writes ESV text to settings storage", () => {
    const settings = src("src/lib/appSettings.ts");
    expect(settings).not.toMatch(/passages|In the beginning/);
    expect(src("src/components/scripture/ScripturePane.tsx")).toContain('cache: "no-store"');
    expect(src("src/components/scripture/ScripturePane.tsx")).toContain("translation=esv");
    expect(src("src/lib/scripture/passageRoute.ts")).toContain("never cached or stored");
  });

  it("keeps the slim top bar wordmark and the settings gear on Home (no second Emmaus hero)", () => {
    const css = src("src/app/globals.css") + src("src/app/friday-fixes.css");
    expect(css).not.toMatch(/html\[data-home\]/);
    expect(src("src/app/layout.tsx")).not.toContain("HomeChrome");
    expect(src("src/app/layout.tsx")).toContain("SettingsMenu");
    expect(src("src/app/layout.tsx")).toContain('className="logo-name">Emmaus<');
  });

  it("defines a warm night theme with scripture contrast of at least 7:1 and UI contrast of at least 4.5:1", () => {
    const css = src("src/app/globals.css");
    expect(css).toContain('html[data-theme="night"]');
    expect(css).toContain("--bg: #16110c");
    expect(css).toContain("--ink: #f3ead8");
    expect(css).toContain("--muted: #cbbba6");
    expect(css).toMatch(/html\[data-theme="night"\] \.scripture-text[\s\S]*?background:\s*#1a1510/);
    expect(css).toMatch(/html\[data-theme="night"\] \.scripture-text[\s\S]*?color:\s*#f3ead8/);
    expect(contrast("#f3ead8", "#1a1510")).toBeGreaterThanOrEqual(7);
    expect(contrast("#f3ead8", "#16110c")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#cbbba6", "#16110c")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#cbbba6", "#221c16")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#9dc0be", "#16110c")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#f3ead8", "#100c09")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#e0b080", "#1a1510")).toBeGreaterThanOrEqual(4.5);
  });

  it("uses phone-style switches for Narration and Night mode (knob right and teal when on)", () => {
    const menu = src("src/components/SettingsMenu.tsx");
    const toggle = src("src/components/ToggleSwitch.tsx");
    const css = src("src/app/globals.css");
    expect(menu).toMatch(/<ToggleSwitch\s+label="Narration"/);
    expect(menu).toMatch(/<ToggleSwitch\s+label="Ambient sounds"/);
    expect(menu).toMatch(/<ToggleSwitch\s+label="Night mode"/);
    expect(menu).not.toContain('name="narration"');
    expect(menu).not.toContain('name="night-mode"');
    expect(toggle).toContain('role="switch"');
    expect(toggle).toContain("aria-checked={checked}");
    expect(toggle).toContain("aria-labelledby");
    expect(toggle).toContain('type="button"');
    expect(css).toMatch(/\.toggle-switch\[aria-checked="true"\] \.toggle-track \{[^}]*background: #2f6f6a/);
    expect(css).toMatch(/\.toggle-switch\[aria-checked="true"\] \.toggle-knob \{[^}]*transform: translateX/);
    expect(css).toMatch(/\.toggle-switch:focus-visible/);
    expect(css).toMatch(/html\[data-theme="night"\] \.toggle-track/);
  });

  it("offers a soft start-over and a hard erase, and cancel does not clear progress", () => {
    const menu = src("src/components/SettingsMenu.tsx");
    expect(menu).not.toMatch(/window\.confirm/);
    expect(menu).toContain("softResetProgress");
    expect(menu).toContain("hardResetAll");
    expect(menu).toContain('data-testid="settings-reset-soft"');
    expect(menu).toContain('data-testid="settings-reset-hard"');
    expect(menu).toContain('data-testid="reset-confirm-keep"');
    expect(menu).toContain("Cancel");
    expect(menu).toContain("favorite verses");
    const cancelBlock = menu.slice(menu.indexOf("const cancelReset"), menu.indexOf("const confirmSoftReset"));
    const softBlock = menu.slice(menu.indexOf("const confirmSoftReset"), menu.indexOf("const confirmHardReset"));
    const hardBlock = menu.slice(menu.indexOf("const confirmHardReset"), menu.indexOf("const startHold"));
    expect(cancelBlock).not.toContain("softResetProgress");
    expect(cancelBlock).not.toContain("hardResetAll");
    expect(softBlock).toContain("softResetProgress");
    expect(hardBlock).toContain("hardResetAll");
    expect(src("src/lib/resetProgress.ts")).toContain("isKeptOnSoftReset");
  });

  it("greys out every translation except BSB until the others are live, and falls back saved picks to BSB", () => {
    const live = TRANSLATION_OPTIONS.filter((option) => option.available).map((option) => option.id);
    expect(live).toEqual(["bsb"]);
    expect(TRANSLATION_OPTIONS.filter((option) => !option.available).map((option) => option.id)).toEqual([
      "esv",
      "kjv",
      "web",
      "asv",
    ]);
    expect(parseAppSettings({ translation: "esv" }).translation).toBe("bsb");
    expect(parseAppSettings({ translation: "kjv" }).translation).toBe("bsb");
    expect(parseAppSettings({ translation: "web" }).translation).toBe("bsb");
    expect(parseAppSettings({ translation: "asv" }).translation).toBe("bsb");
    expect(parseAppSettings({ translation: "bsb" }).translation).toBe("bsb");

    const menu = src("src/components/SettingsMenu.tsx");
    const css = src("src/app/globals.css");
    expect(menu).toContain("Coming soon");
    expect(menu).toContain("is-disabled");
    expect(menu).toContain("disabled={!option.available}");
    expect(menu).toContain("aria-disabled={option.available ? undefined : true}");
    expect(menu).toContain("if (!option.available) return");
    expect(css).toMatch(/\.settings-choice\.is-disabled \{[^}]*cursor:\s*not-allowed/);
    expect(css).toContain(".settings-coming-soon");
    const settings = src("src/lib/appSettings.ts");
    expect(settings).toContain("isLiveTranslation");
    expect(settings).toContain("stored.translation !== parsed.translation");
  });
});
