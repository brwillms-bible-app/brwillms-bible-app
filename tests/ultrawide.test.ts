import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { ULTRAWIDE_QUERY, useUltraWide } from "@/lib/useUltraWide";

const css = readFileSync(join(__dirname, "../src/app/ultrawide.css"), "utf8");
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "").trim();

describe("ultra-wide dashboards", () => {
  it("keeps every rule inside one min-width: 2200px media query, so phone and desktop layouts cannot change", () => {
    expect(stripped.startsWith("@media (min-width: 2200px) {")).toBe(true);
    let depth = 0;
    let closedAt = -1;
    for (let i = 0; i < stripped.length; i++) {
      if (stripped[i] === "{") depth++;
      if (stripped[i] === "}") {
        depth--;
        if (depth === 0) {
          closedAt = i;
          break;
        }
      }
    }
    expect(closedAt).toBe(stripped.length - 1);
  });

  it("uses the same 2200px breakpoint in the CSS and in the hook", () => {
    expect(ULTRAWIDE_QUERY).toBe("(min-width: 2200px)");
    expect(stripped).toContain("@media " + ULTRAWIDE_QUERY);
  });

  it("is off on the server and without matchMedia, so the default layout renders first", () => {
    function Probe() {
      return createElement("span", null, useUltraWide() ? "wide" : "normal");
    }
    expect(renderToString(createElement(Probe))).toContain("normal");
  });

  it("does not hard-code colors, so the palette and Night mode carry over", () => {
    expect(stripped).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
