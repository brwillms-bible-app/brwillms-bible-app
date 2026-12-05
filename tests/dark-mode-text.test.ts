import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const css = fs.readFileSync(path.join(__dirname, "../src/app/globals.css"), "utf8");

function contrast(a: string, b: string): number {
  const relLum = (hex: string) => {
    const h = hex.replace("#", "");
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [L1, L2] = [relLum(a), relLum(b)];
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

describe("night mode text tokens", () => {
  it("defines reading tokens for day and night, and uses them on scripture and chapter speech", () => {
    expect(css).toContain("--text-reading: #241c14");
    expect(css).toMatch(/html\[data-theme="night"\][\s\S]*--text-reading: #f3ead8/);
    expect(css).toMatch(/html\[data-theme="night"\][\s\S]*--lord: #9db8ff/);
    expect(css).toContain("color: var(--text-reading)");
    expect(css).toContain(".chapter-page .speech-verses li { margin: 0 0 0.85em; color: var(--text-reading); }");
    expect(contrast("#f3ead8", "#16110c")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#f3ead8", "#1a1510")).toBeGreaterThanOrEqual(7);
    expect(contrast("#cbbba6", "#16110c")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#9db8ff", "#1a1510")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#241c14", "#fffaf0")).toBeGreaterThanOrEqual(4.5);
  });
});
