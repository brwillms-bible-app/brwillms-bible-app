import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("trading card art is a uniform square", () => {
  it("gives the front art a fixed 1:1 ratio and a reserved plate height", () => {
    const css = src("src/app/friday-fixes.css");
    // The Friday override used to set aspect-ratio: auto so the plate could
    // grow and the picture shrank — that made grid images uneven.
    expect(css).toMatch(
      /\.trade-card-front \.trade-card-art \{[\s\S]*?aspect-ratio:\s*1\s*\/\s*1/,
    );
    expect(css).toMatch(
      /\.trade-card-front \.trade-card-plate \{[\s\S]*?height:\s*6\.25rem/,
    );
    expect(css).toMatch(/\.trade-card \{[\s\S]*?aspect-ratio:\s*auto/);
    // Must not re-introduce a flexible art box on the glance overlay either.
    expect(css).not.toMatch(
      /\.glance-overlay-card \.trade-card-front \.trade-card-art \{[\s\S]*?aspect-ratio:\s*auto/,
    );
  });

  it("does not change the locked-card unlock wording", () => {
    const tsx = src("src/components/collection/TradingCard.tsx");
    // Short locked hint approved and live on 5 Dec 2026.
    expect(tsx).toMatch(/🔒 <\/span>\s*Unlock\s*</);
  });
});
