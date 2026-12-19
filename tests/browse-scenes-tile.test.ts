import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("Browse books quick link", () => {
  it("jumps to the Old and New Testament at-a-glance lists with a native same-page hash link", () => {
    const links = src("src/components/HomeQuickLinks.tsx");
    const home = src("src/app/page.tsx");
    // A native same-page hash link, not a Next.js Link to "/#books-at-a-glance",
    // so the App Router does not swallow the first iPhone tap.
    expect(links).toContain('href="#books-at-a-glance"');
    expect(links).not.toContain('href="/#books-at-a-glance"');
    expect(links).not.toContain("browse-scenes");
    expect(home).toContain('id="books-at-a-glance"');
    expect(home.indexOf('id="books-at-a-glance"')).toBeLessThan(home.indexOf("<OtBookSynopses"));
  });
});
