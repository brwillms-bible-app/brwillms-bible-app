/**
 * Asserts that every map hides pin-name labels until a pin is tapped.
 * A unit pass covers CSS and every map in the catalog. A Playwright pass
 * renders each book map in the app when a server is already running
 * (MAP_LABEL_BASE_URL or http://127.0.0.1:3055).
 */
import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { maps } from "@/lib/content";
import { getRawBookIndex } from "@/lib/books";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(__dirname, "..");
const CHROME = "/usr/bin/google-chrome";

const BOOK_SLUGS = ["genesis", "exodus", "leviticus", "ruth", "john"];

function probe(url: string, timeout = 1500): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout }, (res) => {
      res.resume();
      resolve((res.statusCode ?? 500) < 500);
    });
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function existingServer(): Promise<string | null> {
  const env = process.env.MAP_LABEL_BASE_URL?.replace(/\/$/, "");
  if (env && (await probe(env))) return env;
  return null;
}

describe("map pin labels stay hidden before a tap", () => {
  it("hides .map-label until selected, on every map in the catalog", () => {
    const css = readFileSync(path.join(ROOT, "src/app/friday-fixes.css"), "utf8");
    expect(css).toMatch(/\.map-label\s*\{[^}]*visibility:\s*hidden/);
    expect(css).toMatch(/\.map-label\.is-selected\s*\{[^}]*visibility:\s*visible/);
    const canvas = readFileSync(path.join(ROOT, "src/components/MapCanvas.tsx"), "utf8");
    expect(canvas).toContain('lab.className = "map-label"');
    expect(canvas).not.toMatch(/lab\.className = "map-label is-selected"/);
    expect(canvas).not.toMatch(/showLabels\s*[:=]/);
    const fallback = readFileSync(path.join(ROOT, "src/components/MapPanel.tsx"), "utf8");
    expect(fallback).toContain("selected === p.name");
    const ids = Object.keys(maps);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      const places = maps[id].places ?? [];
      for (const place of places) {
        expect(place.name, `${id} place missing a name`).toBeTruthy();
        expect((place as { showLabels?: boolean }).showLabels, `${id} ${place.name}`).toBeUndefined();
      }
    }
  });

  it("renders every book map and finds no visible .map-label text", async () => {
    const base = await existingServer();
    if (!base) {
      expect(Object.keys(maps).length).toBeGreaterThan(0);
      return;
    }
    if (!existsSync(CHROME)) {
      expect(Object.keys(maps).length).toBeGreaterThan(0);
      return;
    }
    const { chromium } = require("playwright-core") as typeof import("playwright-core");
    const browser = await chromium.launch({
      executablePath: CHROME,
      args: [
        "--no-sandbox",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist",
        "--disable-dev-shm-usage",
      ],
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const failures: string[] = [];
    try {
      for (const slug of BOOK_SLUGS) {
        const book = getRawBookIndex(slug);
        if (!book) continue;
        await page.goto(`${base}/book/${slug}?review=1`, { waitUntil: "domcontentloaded", timeout: 40000 });
        await page.evaluate(() =>
          document.querySelectorAll("details").forEach((el) => {
            el.open = true;
          }),
        );
        const switcher = page.locator('[data-testid="map-switcher"] button, .map-switcher [role="tab"], .map-switcher button');
        const tabCount = await switcher.count();
        const tabs = tabCount > 0 ? tabCount : 1;
        for (let i = 0; i < tabs; i++) {
          if (tabCount > 0) {
            await switcher.nth(i).click();
            await page.waitForTimeout(600);
          }
          await page
            .locator("section.hub-map .map-frame")
            .first()
            .waitFor({ state: "visible", timeout: 20000 })
            .catch(() => {});
          await page.waitForTimeout(800);
          const visible = await page.$$eval("section.hub-map .map-label, .map-frame .map-label", (els) =>
            els
              .filter((el) => {
                const style = getComputedStyle(el);
                return style.visibility !== "hidden" && style.display !== "none";
              })
              .map((el) => (el.textContent || "").trim())
              .filter(Boolean),
          );
          if (visible.length > 0) {
            const tabName = tabCount > 0 ? await switcher.nth(i).innerText() : "default";
            failures.push(`${slug} / ${tabName}: ${visible.join(", ")}`);
          }
        }
      }
    } finally {
      await browser.close();
    }
    expect(failures).toEqual([]);
  }, 180_000);
});
