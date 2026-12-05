import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const appDir = path.resolve(__dirname, "..", "src", "app");
const allCss = fs
  .readdirSync(appDir)
  .filter((f) => f.endsWith(".css"))
  .map((f) => ({ file: f, css: fs.readFileSync(path.join(appDir, f), "utf8") }));

/**
 * Regression: tapping Full (or scrolling the book hub) made the screen flash at ~60 Hz.
 * A later rule collapsed the hidden sticky nav to height 0. Hiding shrank the page by one bar,
 * scroll anchoring moved scrollY back by the same amount, which showed the bar again, which grew
 * the page again: an endless hide/show loop. Hiding must never change layout.
 */
describe("hub sticky nav hide/show does not change layout (no flicker loop)", () => {
  it("no stylesheet collapses .hub-sticky-nav.is-hidden", () => {
    const collapsing = /(height|max-height|min-height)\s*:\s*0(px)?\s*[;}]|display\s*:\s*none|(^|\n)\s*margin\s*:\s*0\s*;|padding-(top|bottom)\s*:\s*0\s*;/;
    for (const { file, css } of allCss) {
      const re = /([^{}]*\.hub-sticky-nav\.is-hidden[^{}]*)\{([^{}]*)\}/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(css))) {
        // The reduced-motion block only restores visibility; it may not collapse either.
        expect(m[2], `${file}: ${m[1].trim()}`).not.toMatch(collapsing);
      }
    }
  });

  it("hides the parchment band by clearing the stack background, not by shrinking the nav", () => {
    const css = allCss.map((c) => c.css).join("\n");
    expect(css).toMatch(/\.hub-sticky-stack:has\(> \.hub-sticky-nav\.is-hidden\)\s*\{[^}]*background:\s*transparent/);
  });
});
