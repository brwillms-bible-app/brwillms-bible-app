import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { tabWrapAction, trapTabKey } from "@/lib/unlockReveal";
import {
  ACTIVE_VERSE_ANNOUNCE_MS,
  activeVerseLabel,
  verseAnnounceDelay,
} from "@/lib/activeVerseAnnounce";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("focus trap helper", () => {
  it("wraps Tab from last to first and Shift+Tab from first to last", () => {
    expect(tabWrapAction(false, 3, false, true, true)).toBe("first");
    expect(tabWrapAction(true, 3, true, false, true)).toBe("last");
    expect(tabWrapAction(false, 3, false, false, true)).toBeNull();
    expect(tabWrapAction(false, 3, false, false, false)).toBe("first");
    expect(tabWrapAction(true, 3, false, false, false)).toBe("last");
    expect(tabWrapAction(false, 0, false, false, false)).toBe("root");
  });

  it("is a function the dialogs can call on Tab", () => {
    expect(typeof trapTabKey).toBe("function");
  });

  it("wires Settings, the lightbox, and the unlock overlay to the shared helper", () => {
    expect(src("src/components/SettingsMenu.tsx")).toContain("trapTabKey");
    expect(src("src/components/SettingsMenu.tsx")).toContain("confirming ? confirmRef.current : panelRef.current");
    expect(src("src/components/ImageLightbox.tsx")).toContain("trapTabKey");
    expect(src("src/components/ImageLightbox.tsx")).toContain("rootRef");
    expect(src("src/components/collection/UnlockReveal.tsx")).toContain("trapTabKey");
  });
});

describe("active verse announcement", () => {
  it("names only the reference, not the verse text, and throttles repeats", () => {
    expect(activeVerseLabel("John 1", 38)).toBe("John 1:38");
    expect(activeVerseLabel("Genesis 1", 3)).toBe("Genesis 1:3");
    expect(activeVerseLabel(undefined, 14)).toBe("Verse 14");
    expect(activeVerseLabel("John 1", 0)).toBe("");
    expect(ACTIVE_VERSE_ANNOUNCE_MS).toBeGreaterThanOrEqual(500);
    expect(verseAnnounceDelay(0, 1000)).toBe(0);
    expect(verseAnnounceDelay(1000, 1200, 800)).toBe(600);
    expect(verseAnnounceDelay(1000, 2000, 800)).toBe(0);
  });

  it("exposes aria-current, a polite live region, and aria-pressed on scene Listen", () => {
    const passage = src("src/components/SyncedSpeechPassage.tsx");
    expect(passage).toContain('aria-live="polite"');
    expect(passage).toContain('data-testid="active-verse-live"');
    expect(passage).toContain('aria-current={isActive ? "true" : undefined}');
    expect(passage).toContain("verseReferencePrefix");
    expect(passage).toContain("ACTIVE_VERSE_ANNOUNCE_MS");
    expect(src("src/components/ScenePlayer.tsx")).toContain("aria-pressed={speechPlaying || playing}");
    expect(src("src/components/ScenePlayer.tsx")).toContain("verseReferencePrefix={bookName && chapter");
    expect(src("src/components/ChapterNarration.tsx")).toContain("verseReferencePrefix={`${book} ${chapter}`}");
    expect(src("src/components/ChapterNarration.tsx")).toContain("aria-pressed={playing}");
  });
});

describe("heading, skip link, dashboard label, and map tabs", () => {
  it("uses an h2 for the scene passage heading", () => {
    const player = src("src/components/ScenePlayer.tsx");
    expect(player).toContain('<h2 className="sr-only">Reading: {data?.reference ?? passage}</h2>');
    expect(player).not.toContain("<h3>📖 {data?.reference ?? passage}</h3>");
  });

  it("adds a visually hidden skip link that targets main", () => {
    const layout = src("src/app/layout.tsx");
    const css = src("src/app/globals.css");
    expect(layout).toContain('data-testid="skip-to-content"');
    expect(layout).toContain("Skip to content");
    expect(layout).toContain('href="#main-content"');
    expect(layout).toContain('<main id="main-content" tabIndex={-1}>');
    expect(css).toContain(".skip-link");
    expect(css).toContain(".skip-link:focus");
    expect(css).toContain(".skip-link:focus-visible");
  });

  it("labels Home progress by its own heading, rendered only when there is progress to show", () => {
    const dash = src("src/components/dashboard/HomeDashboard.tsx");
    // The greeting heading is gone, so nothing may point at it.
    expect(dash).not.toContain("dash-greeting");
    // H1 (council review, Dec 21, 2026): Home has ONE Progress card, labelled by its own "Progress" heading.
    expect(dash).toContain("<BibleProgressCard");
    expect(dash).not.toContain('data-testid="dash-progress"');
    const card = src("src/components/progress/BibleProgressCard.tsx");
    expect(card).toContain('aria-labelledby="bp-card-title"');
    expect(card).toContain('id="bp-card-title"');
  });

  it("keeps map marker wrappers out of the tab order", () => {
    const map = src("src/components/MapCanvas.tsx");
    expect(map).toContain("wrap.tabIndex = -1");
    expect(map).toContain("pin.tabIndex = -1");
    expect(map).toContain("label.tabIndex = -1");
    // Regions are merged into place pills (map place standard), which use the label wrapper above.
  });
});

describe("contrast tokens and 44px targets in CSS", () => {
  it("defines a darker or lighter --lord-on-highlight for each palette", () => {
    const css = src("src/app/globals.css");
    expect(css).toContain("--lord-on-highlight: #1a44c4");
    expect(css).toContain("--lord-on-highlight: #d8e8ff");
    expect(css).toContain(".speech-seg-active.speech-red-letter");
    expect(css).toContain("color: var(--lord-on-highlight)");
  });

  it("darkens Gospels breadcrumbs and sets 44px min height on the listed controls", () => {
    const css = src("src/app/globals.css");
    expect(css).toContain('html[data-palette="gospels"]:not([data-theme="night"]) .hub-crumb a');
    expect(css).toContain("color: #286870");
    expect(css).toMatch(/\.hub-crumb a,[\s\S]*?min-height:\s*44px/);
    expect(css).toMatch(/\.back \{[\s\S]*?min-height:\s*44px/);
    expect(css).toMatch(/\.settings-choice \{[\s\S]*?min-height:\s*44px/);
    expect(css).toMatch(/\.plan-today-side a,[\s\S]*?\.plan-today-change a \{[\s\S]*?min-height:\s*44px/);
  });
});
