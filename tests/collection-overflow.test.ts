import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("collection grid overflow", () => {
  it("reflows cards with a fluid minmax and no page-level zoom lock", () => {
    const css = src("src/app/globals.css");
    const layout = src("src/app/layout.tsx");
    expect(css).toMatch(/\.collection-grid, \.cast-card-grid \{[\s\S]*?grid-template-columns:\s*repeat\(auto-fill, minmax\(clamp\(96px, 28vw, 160px\), 1fr\)\)/);
    expect(css).toMatch(/\.collection-grid > li,[\s\S]*?min-width:\s*0/);
    expect(css).toMatch(/\.trade-card \{[\s\S]*?max-width:\s*100%/);
    expect(css).toMatch(/\.card-front-photo,[\s\S]*?max-width:\s*100%/);
    expect(layout).not.toMatch(/maximum-scale/);
    expect(layout).not.toMatch(/user-scalable\s*=\s*no/);
  });
});
