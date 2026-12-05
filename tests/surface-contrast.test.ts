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

type Pair = { label: string; fg: string; bg: string; min?: number };

const NORMAL = 4.5;
const LARGE = 3;

/** Token pairs for first-visit, home heroes, the scene Start control, dark panels, night mode, and overlays. */
const pairs: Pair[] = [
  // First-visit / plan cards on parchment (light mode)
  { label: "first-visit ink on card", fg: "#3b2f25", bg: "#fbf4e1" },
  { label: "first-visit muted on card", fg: "#6e5e4c", bg: "#fbf4e1" },
  { label: "first-visit accent2 on card", fg: "#2f6f6a", bg: "#fbf4e1" },
  // Home heroes
  { label: "hero-band ink on wash", fg: "#3b2f25", bg: "#e6d5b0" },
  { label: "topbar parchment on ink", fg: "#fbf4e1", bg: "#3b2f25" },
  { label: "accent-fg on rust", fg: "#ffffff", bg: "#a5502e" },
  // Scene Start control and passage chip on the painting
  { label: "start-ref parchment on scrim", fg: "#fbf4e1", bg: "#16110c" },
  { label: "start-btn white on rust", fg: "#ffffff", bg: "#a5502e" },
  // Night theme panels and scripture
  { label: "night ink on bg", fg: "#f3ead8", bg: "#16110c" },
  { label: "night muted on bg", fg: "#cbbba6", bg: "#16110c" },
  { label: "night accent2 on bg", fg: "#9dc0be", bg: "#16110c" },
  { label: "night ink on card", fg: "#f3ead8", bg: "#221c16" },
  { label: "night muted on card", fg: "#cbbba6", bg: "#221c16" },
  { label: "night reading on scripture", fg: "#f3ead8", bg: "#1a1510" },
  { label: "night accent-fg on gold", fg: "#16110c", bg: "#c9a24a" },
  { label: "night topbar", fg: "#f3ead8", bg: "#100c09" },
  { label: "night hero-band", fg: "#f3ead8", bg: "#221c16" },
  // Night sky palette
  { label: "navy ink on card", fg: "#f3ead8", bg: "#171e32" },
  { label: "navy muted on card", fg: "#9aa3b8", bg: "#171e32" },
  { label: "navy accent2 on card", fg: "#9dc0be", bg: "#171e32" },
  { label: "navy topbar", fg: "#f3ead8", bg: "#080b14" },
  // Overlays and chips
  { label: "votd text on panel", fg: "#241c14", bg: "#fbf4e1" },
  { label: "votd accent2 on panel", fg: "#2f6f6a", bg: "#fbf4e1" },
  { label: "favorite rust on ivory", fg: "#a5502e", bg: "#fffaf0" },
  { label: "favorite night rust on panel", fg: "#e08a68", bg: "#221c16" },
  { label: "soon chip clay", fg: "#ffffff", bg: "#6e5e4c" },
  { label: "soon chip night", fg: "#f3ead8", bg: "#3a3026" },
  { label: "soon chip navy", fg: "#f3ead8", bg: "#2a3350" },
  { label: "disabled button clay", fg: "#fbf4e1", bg: "#6e5e4c" },
  { label: "disabled button night", fg: "#f3ead8", bg: "#3a3026" },
  { label: "built chip night text", fg: "#16110c", bg: "#9dc0be" },
  { label: "settings coming soon night", fg: "#cbbba6", bg: "#221c16" },
  // Jesus/LORD words on the follow-along highlight (normal-size bold, 4.5:1)
  { label: "lord on highlight (clay/gospels/eden)", fg: "#1a44c4", bg: "#f3c56e" },
  { label: "lord on highlight (night palette and theme)", fg: "#d8e8ff", bg: "#7a6030" },
  // Gospels breadcrumb teal on page and wash backgrounds
  { label: "gospels crumb on bg", fg: "#286870", bg: "#f6f4ea" },
  { label: "gospels crumb on wash", fg: "#286870", bg: "#e4efec" },
  { label: "gospels crumb on card", fg: "#286870", bg: "#fffcf6" },
];

describe("surface contrast", () => {
  it("keeps the first-visit panel on a parchment surface in light mode", () => {
    expect(css).toMatch(/\.plan-choice,[\s\S]*?background:\s*var\(--card\)/);
    // A leftover merge rule must not paint .plan-choice near-black in light mode.
    expect(css).not.toMatch(/\.plan-choice,\s*\nhtml\[data-theme="night"\] \.plan-today/);
    expect(css).toContain(".start-ref");
    expect(css).toMatch(/\.start-ref[\s\S]*?background:\s*#16110c/);
    expect(css).toMatch(/\.start-ref[\s\S]*?color:\s*#fbf4e1/);
  });

  it("meets WCAG AA for home, start, panel, night, and overlay token pairs", () => {
    for (const { label, fg, bg, min = NORMAL } of pairs) {
      const ratio = contrast(fg, bg);
      expect(ratio, `${label} ${fg} on ${bg} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
    }
    expect(LARGE).toBe(3);
  });
});
