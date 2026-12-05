import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  HUB_HYSTERESIS_PX,
  activeHubSectionId,
  hubActivationLineY,
  hubNavHiddenAfterScroll,
  resolveHubSectionId,
} from "@/lib/hubNavState";

const root = path.resolve(__dirname, "..");

const sections = [
  { id: "hub-timeline", top: 40 },
  { id: "story-grid", top: 200 },
  { id: "hub-cast", top: 400 },
  { id: "hub-map", top: 700 },
  { id: "hub-discuss", top: 1000 },
];

describe("hub sticky nav active-section calculation", () => {
  it("picks the last section whose top is at or above the activation line", () => {
    expect(hubActivationLineY(1000)).toBe(300);
    expect(activeHubSectionId({ sections, lineY: 180, currentId: null })).toBe("hub-timeline");
    expect(activeHubSectionId({ sections, lineY: 200, currentId: "story-grid" })).toBe("story-grid");
    expect(activeHubSectionId({ sections, lineY: 900, currentId: "hub-map" })).toBe("hub-map");
    expect(activeHubSectionId({ sections, lineY: 1200, currentId: "hub-discuss" })).toBe("hub-discuss");
  });

  it("stays on the first section when every top is still below the line", () => {
    expect(activeHubSectionId({ sections, lineY: 10, currentId: null })).toBe("hub-timeline");
  });

  it("uses hysteresis so the highlight does not flip at the exact boundary", () => {
    // story-grid top is 200. Scrolling down from timeline: 200 is not clearly past 200-32.
    expect(
      activeHubSectionId({ sections, lineY: 200, currentId: "hub-timeline", hysteresisPx: HUB_HYSTERESIS_PX }),
    ).toBe("hub-timeline");
    expect(
      activeHubSectionId({ sections, lineY: 231, currentId: "hub-timeline", hysteresisPx: HUB_HYSTERESIS_PX }),
    ).toBe("hub-timeline");
    expect(
      activeHubSectionId({ sections, lineY: 232, currentId: "hub-timeline", hysteresisPx: HUB_HYSTERESIS_PX }),
    ).toBe("story-grid");

    // Scrolling up from story-grid: stay until its top is clearly below the line.
    expect(
      activeHubSectionId({ sections, lineY: 169, currentId: "story-grid", hysteresisPx: HUB_HYSTERESIS_PX }),
    ).toBe("story-grid");
    expect(
      activeHubSectionId({ sections, lineY: 168, currentId: "story-grid", hysteresisPx: HUB_HYSTERESIS_PX }),
    ).toBe("hub-timeline");
  });


  it("keeps the current chip when Overview extras sit on one row, and otherwise picks the first in the row", () => {
    const row = [
      { id: "story-grid", top: -400 },
      { id: "hub-cast", top: 120 },
      { id: "hub-map", top: 120 },
      { id: "hub-discuss", top: 122 },
    ];
    expect(resolveHubSectionId({ sections: row, lineY: 300, currentId: "hub-cast" })).toBe("hub-cast");
    expect(resolveHubSectionId({ sections: row, lineY: 300, currentId: "hub-map" })).toBe("hub-map");
    expect(resolveHubSectionId({ sections: row, lineY: 300, currentId: "story-grid" })).toBe("hub-cast");
    expect(resolveHubSectionId({ sections: row, lineY: 300, currentId: null })).toBe("hub-cast");
  });

  it("ignores tiny scroll deltas when hiding, and stays visible with reduced motion", () => {
    const start = { y: 100, lastY: 90, hidden: false, reducedMotion: false, minDelta: 12, hideAfterY: 80 };
    expect(hubNavHiddenAfterScroll({ ...start, y: 100 })).toEqual({ hidden: false, lastY: 90 });
    expect(hubNavHiddenAfterScroll({ ...start, y: 101 })).toEqual({ hidden: false, lastY: 90 });
    expect(hubNavHiddenAfterScroll({ ...start, y: 110 })).toEqual({ hidden: true, lastY: 110 });
    expect(hubNavHiddenAfterScroll({ y: 200, lastY: 180, hidden: true, reducedMotion: false, minDelta: 12 })).toEqual({
      hidden: true,
      lastY: 200,
    });
    expect(hubNavHiddenAfterScroll({ y: 168, lastY: 180, hidden: true, reducedMotion: false, minDelta: 12 })).toEqual({
      hidden: false,
      lastY: 168,
    });
    expect(hubNavHiddenAfterScroll({ y: 400, lastY: 100, hidden: false, reducedMotion: true })).toEqual({
      hidden: false,
      lastY: 400,
    });
  });

  it("locks the highlight during a clicked jump and does not collapse the bar on hide", () => {
    const nav = fs.readFileSync(path.join(root, "src/components/book/HubStickyNav.tsx"), "utf8");
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(nav).toContain("lockedRef");
    expect(nav).toContain("requestAnimationFrame");
    expect(nav).not.toContain("new IntersectionObserver");
    expect(nav).not.toMatch(/IntersectionObserver\(/);
    expect(css).toMatch(/\.hub-sticky-nav\.is-hidden \{[\s\S]*?transform: translateY\(-8px\)/);
    expect(css).not.toMatch(/\.hub-sticky-nav\.is-hidden \{[\s\S]*?max-height:\s*0/);
  });

  it("keeps the Overview / Full toggle in the sticky nav and does not hide the bar on scroll", () => {
    const nav = fs.readFileSync(path.join(root, "src/components/book/HubStickyNav.tsx"), "utf8");
    expect(nav).toContain('data-testid="hub-view-toggle"');
    expect(nav).toContain("pendingModeJump");
    expect(nav).toContain("jumpToHubSection(modeSection, { instant: true })");
    expect(nav).not.toContain("hubNavHiddenAfterScroll");
    expect(nav).not.toMatch(/is-hidden/);
    expect(nav).toContain("resolveHubSectionId");
  });
});

describe("hub section scroll margin", () => {
  it("leaves room above section headings for the sticky Overview / Full pills", () => {
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(css).toMatch(/#hub-discuss \{[^}]*scroll-margin-top: 132px/);
    expect(css).toMatch(/scroll-margin-top: 80px/);
    expect(css).not.toMatch(/#hub-discuss \{ scroll-margin-top: 64px;/);
  });
});
