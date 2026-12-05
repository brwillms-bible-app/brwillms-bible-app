import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

// Barry's decided tagline (Nov 21-22, 2026) is "A Walk with God". The older "A Journey with God" must not ship anywhere in the app.
const root = path.resolve(__dirname, "..");
function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : /\.(tsx?|json|css|md)$/.test(e.name) ? [p] : [];
  });
}

describe("tagline", () => {
  it("uses \"A Walk with God\" in the manifest, layout metadata, header, and home hero", () => {
    const manifest = fs.readFileSync(path.join(root, "src/app/manifest.ts"), "utf8");
    const layout = fs.readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");
    const home = fs.readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
    expect(manifest).toContain('description: "A Walk with God"');
    expect(layout.match(/description: "A Walk with God"/g)?.length).toBe(3); // site, Open Graph, Twitter
    expect(layout).toContain('className="logo-tagline">A Walk with God<');
    expect(home).toContain('className="hero-tagline">A Walk with God<');
  });

  it("never says \"A Journey with God\" anywhere under src/", () => {
    const hits = files(path.join(root, "src")).filter((f) => fs.readFileSync(f, "utf8").includes("A Journey with God"));
    expect(hits).toEqual([]);
  });
});
