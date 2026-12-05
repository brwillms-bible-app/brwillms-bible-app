import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const css = fs.readFileSync(path.resolve(__dirname, "../src/app/globals.css"), "utf8");

describe("trading card flip", () => {
  it("pre-rotates the back face so flipped text is not mirrored", () => {
    expect(css).toMatch(/\.trade-card-back\s*\{[^}]*transform:\s*rotateY\(180deg\)/);
    expect(css).toMatch(/\.trade-card-back\s*\{[^}]*-webkit-transform:\s*rotateY\(180deg\)/);
    expect(css).toMatch(/\.trade-card-front\s*\{[^}]*transform:\s*rotateY\(0deg\)/);
    expect(css).toMatch(/\.trade-card\.is-flipped \.trade-card-inner\s*\{[^}]*transform:\s*rotateY\(180deg\)/);
    expect(css).toMatch(/\.trade-card-inner\s*\{[^}]*-webkit-transform-style:\s*preserve-3d/);
    expect(css).toMatch(/\.trade-card-face\s*\{[^}]*backface-visibility:\s*hidden/);
    expect(css).toMatch(/\.trade-card-face\s*\{[^}]*-webkit-backface-visibility:\s*hidden/);
    // A CSS filter on the 3D card flattens the flip in Safari and can leave the back mirrored.
    expect(css).not.toMatch(/\.unlock-reveal-card \.trade-card\s*\{[^}]*filter:\s*drop-shadow/);
  });
});
