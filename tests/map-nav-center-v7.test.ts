import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

describe("Maps standard v7: Prev / Next bar centered in the detail card", () => {
  it("does not keep the old right padding reserved for the close button on the card", () => {
    expect(css).not.toMatch(/\.map-place-detail\.map-spotlight-strip \{[^}]*padding-right: 48px/);
    const rules = [...css.matchAll(/\.map-place-detail\.map-spotlight-strip \{([^}]*)\}/g)].map((m) => m[1]);
    for (const body of rules) {
      const pr = body.match(/padding-right:\s*(\d+)px/);
      if (pr) expect(Number(pr[1])).toBe(12);
    }
  });

  it("keeps room for the close button only in the details row below the bar", () => {
    expect(css).toMatch(/\.map-place-detail-body \{[^}]*padding-right: 44px/);
  });
});
