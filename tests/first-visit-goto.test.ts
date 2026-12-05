import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { hasResumeTarget } from "@/lib/continueProgress";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("first-visit Home without the Go to section", () => {
  it("hides Go to until there is something to resume, and keeps other first-visit paths", () => {
    const dash = src("src/components/dashboard/HomeDashboard.tsx");
    const css = src("src/app/globals.css");
    expect(hasResumeTarget).toBeTypeOf("function");
    expect(dash).toContain('data-has-goto={canResume ? "true" : "false"}');
    expect(dash).toContain('data-testid="dash-goto"');
    expect(dash).toMatch(/\{canResume \? \(\s*<nav className="dash-panel dash-panel-links"/);
    expect(css).toContain('.dash[data-has-goto="false"]');
    expect(css).toContain('.dash[data-plan-active="true"][data-has-goto="false"]');
    expect(dash).toContain("useLayoutEffect");

    // Scene list is still reachable without the All pictures tile.
    const focus = src("src/components/HomeStoryFocus.tsx");
    const browse = src("src/components/BrowseAllScenes.tsx");
    expect(focus).toContain("BrowseAllScenes");
    expect(browse).toContain("Browse all scenes");
    expect(browse).toContain('id={BROWSE_SCENES_HASH}');

    // Skip link still targets main, not the Go to section.
    expect(src("src/app/layout.tsx")).toContain('href="#main-content"');
    expect(src("src/app/layout.tsx")).toContain('id="main-content"');

    // Reading plans stay reachable from the first-visit choice and Settings.
    expect(src("src/components/plans/FirstVisitChoice.tsx")).toContain('href="/plans"');
    expect(src("src/components/SettingsMenu.tsx")).toContain('href="/plans"');
    expect(src("src/components/MainNav.tsx") + src("src/lib/navSections.ts")).toContain("My Album");
  });
});
