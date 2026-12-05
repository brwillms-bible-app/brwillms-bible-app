import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("All pictures Go tile", () => {
  it("opens the scene list on the first tap without waiting for the hash to already be set", () => {
    const dash = src("src/components/dashboard/HomeDashboard.tsx");
    const browse = src("src/components/BrowseAllScenes.tsx");
    // A native same-page hash link, not a Next.js Link to "/#browse-scenes",
    // so the App Router does not swallow the first iPhone tap.
    expect(dash).toContain('href="#browse-scenes"');
    expect(dash).not.toContain('href="/#browse-scenes"');
    expect(dash).toContain("openBrowseScenesList");
    expect(browse).toContain("pba:open-browse-scenes");
    expect(browse).toContain("setOpen(true)");
    expect(browse).toContain("scrollIntoView");
    expect(browse).toContain("popstate");
    // Opening must not depend on location.hash already being #browse-scenes.
    expect(browse).toMatch(/const reveal = \(\) => \{\s*setOpen\(true\)/);
    expect(browse).not.toMatch(/if \(link\) window\.setTimeout\(apply, 0\)/);
  });
});
