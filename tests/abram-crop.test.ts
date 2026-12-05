import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Abram card crop keeps his head in frame", () => {
  it("focuses the Abram still near the top (head), not the middle of the figure", () => {
    const text = fs.readFileSync(path.resolve(__dirname, "../src/lib/cards.ts"), "utf8");
    const m = text.match(/"char-abram":\s*\{[^}]*objectPosition:\s*"(\d+)% (\d+)%"/);
    expect(m, "char-abram front still has an objectPosition").toBeTruthy();
    expect(Number(m![2])).toBeLessThanOrEqual(25);
  });
});
