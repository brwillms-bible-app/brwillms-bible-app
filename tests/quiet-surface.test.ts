import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  formatPlaybackSpeed,
  nextPlaybackSpeed,
  parsePlaybackSpeed,
  playbackSpeedLabel,
  PLAYBACK_SPEEDS,
  PLAYBACK_SPEED_KEY,
  readPlaybackSpeed,
  writePlaybackSpeed,
} from "@/lib/playbackSpeed";
import { parseSceneJournal } from "@/lib/sceneJournal";
import {
  isAppInstalled,
  isIosSafari,
  shouldShowHomeA2hs,
  A2HS_VISIT_THRESHOLD,
} from "@/lib/addToHomeScreen";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const css = src("src/app/globals.css");

describe("GB-93 card image crop", () => {
  it("keeps a fixed 1:1 inner art window so title length cannot change the crop", () => {
    expect(css).toMatch(/\.trade-card-art\s*\{[^}]*aspect-ratio:\s*1\s*\/\s*1/);
    expect(css).toMatch(/\.trade-card-art\s*\{[^}]*flex:\s*0 0 auto/);
    expect(css).toMatch(/\.trade-card-art img\s*\{[^}]*object-fit:\s*cover/);
    expect(css).toMatch(/\.trade-card-art img\s*\{[^}]*object-position:\s*50% 35%/);
    expect(css).toMatch(/\.trade-card\s*\{[^}]*aspect-ratio:\s*5\s*\/\s*7/);
  });
});

describe("GB-92 card close resets to the front", () => {
  it("resets flip state when the album detail dialog closes", () => {
    const card = src("src/components/collection/TradingCard.tsx");
    const client = src("src/components/collection/CollectionClient.tsx");
    expect(card).toContain("resetNonce");
    expect(card).toMatch(/useEffect\(\(\) => \{\s*setFlipped\(false\);\s*\}, \[resetNonce\]\)/);
    expect(client).toContain("closeDetail");
    expect(client).toContain("setFaceResetNonce");
    expect(client).toContain("resetNonce={faceResetNonce}");
    expect(client).toContain("onClick={closeDetail}");
  });
});

describe("GB-67 scene image tap-to-expand", () => {
  it("adds a separate expand control so Start and flip are not reused", () => {
    const player = src("src/components/ScenePlayer.tsx");
    expect(player).toContain("data-testid=\"art-expand\"");
    expect(player).toContain("View larger image");
    expect(player).toContain("ImageLightbox");
    expect(player).toContain("art-frame-wrap");
    expect(src("src/components/ImageLightbox.tsx")).toContain("data-testid=\"image-lightbox\"");
    expect(src("src/components/collection/CollectionClient.tsx")).toContain("card-expand-image");
  });
});

describe("GB-73 album header collapse", () => {
  it("collapses the album introduction behind a compact toggle", () => {
    const hero = src("src/components/collection/CollectionHero.tsx");
    const page = src("src/app/collection/page.tsx");
    expect(page + src("src/components/collection/CollectionClient.tsx")).toContain("<CollectionHero");
    expect(hero).toContain("My Album");
    expect(hero).toContain("collection-hero-toggle");
    expect(hero).toContain("aria-expanded={open}");
    expect(hero).toContain("This is your album of the story");
    expect(hero).toContain("hidden={!open}");
  });
});

describe("GB-68 per-scene journal line", () => {
  it("stores an optional free-form line per scene and leaves it skippable", () => {
    expect(parseSceneJournal(null)).toEqual({});
    expect(parseSceneJournal("{not json")).toEqual({});
    expect(parseSceneJournal(JSON.stringify({ "gen-1": "  " }))).toEqual({});
    expect(parseSceneJournal(JSON.stringify({ "gen-1": "Let there be light" }))).toEqual({
      "gen-1": "Let there be light",
    });
    const line = src("src/components/SceneJournalLine.tsx");
    expect(line).toContain("A line of your own, if you like");
    expect(line).toContain("You can skip this");
    expect(src("src/components/ScenePlayer.tsx")).not.toContain("SceneJournalLine");
  });
});

describe("GB-70 playback speed chip", () => {
  it("cycles 0.75×, 1×, 1.25× and 1.5× with a remembered, named control", () => {
    expect([...PLAYBACK_SPEEDS]).toEqual([0.75, 1, 1.25, 1.5]);
    expect(parsePlaybackSpeed("1.25")).toBe(1.25);
    expect(parsePlaybackSpeed("2")).toBe(1.5);
    expect(parsePlaybackSpeed("3")).toBe(1);
    expect(nextPlaybackSpeed(0.75)).toBe(1);
    expect(nextPlaybackSpeed(1)).toBe(1.25);
    expect(nextPlaybackSpeed(1.25)).toBe(1.5);
    expect(nextPlaybackSpeed(1.5)).toBe(0.75);
    expect(nextPlaybackSpeed(2)).toBe(0.75);
    expect(formatPlaybackSpeed(1)).toBe("1×");
    expect(formatPlaybackSpeed(1.25)).toBe("1.25×");
    expect(playbackSpeedLabel(1)).toBe("Playback speed, 1 times");
    expect(playbackSpeedLabel(0.75)).toBe("Playback speed, 0.75 times");
    const chip = src("src/components/PlaybackSpeedChip.tsx");
    expect(chip).toContain("aria-label={playbackSpeedLabel(speed)}");
    expect(chip).toContain("data-testid=\"playback-speed\"");
    expect(src("src/components/ScenePlayer.tsx")).toContain("PlaybackSpeedChip");
    expect(src("src/components/ScenePlayer.tsx")).toContain("controlsList=\"nodownload noplaybackrate\"");
  });

  it("round-trips the chosen speed through localStorage", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    });
    expect(readPlaybackSpeed()).toBe(1);
    writePlaybackSpeed(1.5);
    expect(store.get(PLAYBACK_SPEED_KEY)).toBe("1.5");
    expect(readPlaybackSpeed()).toBe(1.5);
    vi.unstubAllGlobals();
  });
});

describe("GB-71 Add to Home Screen", () => {
  it("hides when installed, waits for a few home visits, and describes the iOS path", () => {
    expect(isAppInstalled({ matchMedia: () => ({ matches: true }), navigator: {} } as unknown as Window)).toBe(true);
    expect(isAppInstalled({ matchMedia: () => ({ matches: false }), navigator: {} } as unknown as Window)).toBe(false);
    expect(isAppInstalled({ matchMedia: undefined as never, navigator: { standalone: true } } as unknown as Window)).toBe(true);
    expect(isIosSafari("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")).toBe(true);
    expect(isIosSafari("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1")).toBe(false);
    expect(isIosSafari("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15", 5)).toBe(true);
    expect(shouldShowHomeA2hs(2, false, false)).toBe(false);
    expect(shouldShowHomeA2hs(A2HS_VISIT_THRESHOLD, false, false)).toBe(true);
    expect(shouldShowHomeA2hs(9, true, false)).toBe(false);
    expect(shouldShowHomeA2hs(9, false, true)).toBe(false);

    const ui = src("src/components/pwa/AddToHomeScreen.tsx");
    expect(ui).toContain("beforeinstallprompt");
    expect(ui).toContain("Add to Home Screen");
    expect(ui).toContain("a2hs-dismiss");
    expect(ui).toContain("a2hsStepsFor");
    expect(ui).toContain("A2HS_DISMISS_LABEL");
    expect(src("src/lib/addToHomeScreen.ts")).toContain("Tap Share (the square with an arrow, or under the ••• menu)");
    expect(src("src/components/SettingsMenu.tsx")).toContain("AddToHomeScreen");
    // Barry, Dec 22, 2026: Add to Home Screen lives only in the settings gear, not on Home.
    expect(src("src/components/dashboard/HomeDashboard.tsx")).not.toContain("AddToHomeScreen");
  });

  it("ships a standalone manifest with 192 and 512 icons", () => {
    const manifest = src("src/app/manifest.ts");
    expect(manifest).toContain('start_url: "/"');
    expect(manifest).toContain('display: "standalone"');
    expect(manifest).toContain("/icons/icon-192.png");
    expect(manifest).toContain("/icons/icon-512.png");
    expect(manifest).toContain("/icons/icon-maskable-512.png");
    expect(fs.existsSync(path.join(root, "public/icons/icon-192.png"))).toBe(true);
    expect(fs.existsSync(path.join(root, "public/icons/icon-512.png"))).toBe(true);
    expect(fs.existsSync(path.join(root, "public/icons/icon-maskable-512.png"))).toBe(true);
    expect(fs.existsSync(path.join(root, "src/app/apple-icon.png"))).toBe(true);
  });
});
