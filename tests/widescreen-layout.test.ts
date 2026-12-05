import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("widescreen layout", () => {
  it("raises container max-width and adds scene and grid columns only at 1280px and 1600px", () => {
    const css = src("src/app/globals.css");
    const page = src("src/app/scene/[id]/page.tsx");
    expect(page).toContain('className="scene-layout"');
    expect(css).toMatch(/@media \(min-width: 1280px\)/);
    expect(css).toMatch(/@media \(min-width: 1600px\)/);

    const wide = css.match(/@media \(min-width: 1280px\)\s*\{([\s\S]*?)\n\}\s*\n\s*@media \(min-width: 1600px\)/);
    const wider = css.match(/@media \(min-width: 1600px\)\s*\{([\s\S]*?)\n\}\s*$/);
    expect(wide).toBeTruthy();
    expect(wider).toBeTruthy();
    const at1280 = wide![1];
    const at1600 = wider![1];

    expect(at1280).toMatch(/main\s*\{\s*max-width:\s*1480px/);
    expect(at1280).toMatch(/\.hub-grid\s*\{\s*grid-template-columns:\s*repeat\(4, 1fr\)/);
    expect(at1280).toMatch(/\.scene-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1\.2fr\) minmax\(36rem, 75ch\)/);
    expect(at1280).toMatch(/\.scene-layout \.scripture\s*\{[^}]*max-width:\s*75ch/);
    expect(at1280).toMatch(/\.grid\s*\{\s*grid-template-columns:\s*repeat\(auto-fill, minmax\(200px, 1fr\)\)/);

    expect(at1600).toMatch(/main\s*\{\s*max-width:\s*1760px/);
    expect(at1600).toMatch(/\.hub-grid\s*\{\s*grid-template-columns:\s*repeat\(5, 1fr\)/);
    expect(at1600).toMatch(/minmax\(40rem, 75ch\)/);
  });

  it("does not change the phone or tablet max-width of main", () => {
    const css = src("src/app/globals.css");
    const base = css.slice(0, css.indexOf("Emmaus widescreen layout"));
    expect(base).toMatch(/main \{ max-width: 1200px;/);
    expect(base).not.toMatch(/min-width: 1280px/);
  });
});
