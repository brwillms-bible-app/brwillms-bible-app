import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = (p: string) => fs.readFileSync(path.join(root, p), "utf8");

describe("Add to Home Screen lives only in the settings gear (Barry, Dec 22, 2026)", () => {
  it("is not rendered anywhere on Home", () => {
    for (const file of [
      "src/components/dashboard/HomeDashboard.tsx",
      "src/components/HomeStoryFocus.tsx",
      "src/components/HomeCommandCenter.tsx",
      "src/app/page.tsx",
    ]) {
      expect(src(file), file).not.toContain("AddToHomeScreen");
      expect(src(file), file).not.toContain("a2hs-home");
    }
  });

  it("stays in the settings gear with its install prompt and per-browser steps", () => {
    expect(src("src/components/SettingsMenu.tsx")).toContain("<AddToHomeScreen />");
    const ui = src("src/components/pwa/AddToHomeScreen.tsx");
    expect(ui).toContain('data-testid="a2hs-settings"');
    expect(ui).not.toContain('placement === "home"');
    expect(ui).toContain("beforeinstallprompt");
    expect(ui).toContain("deferred.prompt()");
    expect(ui).toContain("a2hsStepsFor");
    expect(ui).toContain("Add to Home Screen");
  });
});
