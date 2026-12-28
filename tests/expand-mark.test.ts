import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

/** Expand/collapse indicators that must be the shared plus/minus circle, never a chevron. */
const EXPAND_CHEVRON_CLASSES = [
  "jis-exp-chevron",
  "ot-books-chevron",
  "ot-books-cue-chevron",
  "landing-group-chevron",
  "collection-shelf-chevron",
  "map-legend-chevron",
  "xref-chevron",
  "discuss-chevron",
  "rail-more-chevron",
  "ff-acc-chevron",
  "bp-chevron",
  "bible-era-book-chevron",
];

describe("expandable sections use the shared plus/minus circle", () => {
  it("does not render a chevron expand indicator on collapsible sections", () => {
    const offenders: string[] = [];
    for (const file of walk(path.join(root, "src"))) {
      const src = fs.readFileSync(file, "utf8");
      for (const cls of EXPAND_CHEVRON_CLASSES) {
        if (src.includes(cls)) offenders.push(path.relative(root, file) + " " + cls);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("defines one plus/minus circle with a 44px tap size", () => {
    const css = fs.readFileSync(path.join(root, "src/app/expand-mark.css"), "utf8");
    const mark = fs.readFileSync(path.join(root, "src/components/ExpandMark.tsx"), "utf8");
    expect(mark).toContain("expand-mark-plus");
    expect(mark).toContain("expand-mark-minus");
    expect(css).toMatch(/\.expand-mark \{[\s\S]*?width:\s*44px/);
    expect(css).toMatch(/\.expand-mark \{[\s\S]*?height:\s*44px/);
    expect(css).toMatch(/border-radius:\s*50%/);
  });
});
