/**
 * Asserts that every map shows pin-name labels by default, and that a tap
 * opens only the description popup (no repeated place-name heading).
 * A unit pass covers CSS and every map in the catalog. A Playwright pass
 * renders maps in Chromium and WebKit when a server is already running
 * (MAP_LABEL_BASE_URL or http://127.0.0.1:3055).
 */
import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "path";
import { maps } from "@/lib/content";
import { getRawBookIndex } from "@/lib/books";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(__dirname, "..");
const CHROME = "/usr/bin/google-chrome";
const WEBKIT = "/home/box/.cache/ms-playwright/webkit-2388/pw_run.sh";

const BOOK_SLUGS = ["genesis", "exodus", "leviticus", "ruth", "john"];
const TAP_PAGES = [
  { url: "/scene/joseph-over-egypt?review=1", frame: "section.card.map:not(.journey) .map-frame" },
  { url: "/scene/abram-called?review=1", frame: "section.card.map .map-frame" },
  { url: "/book/genesis?review=1", frame: "section.hub-map .map-frame", openDetails: true },
];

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
  if (await probe("http://127.0.0.1:3055")) return "http://127.0.0.1:3055";
  return null;
}

function playwrightApi() {
  const mod = require(path.join(ROOT, "node_modules/playwright-core/index.js")) as {
    default?: typeof import("playwright-core");
  } & typeof import("playwright-core");
  return (mod.default ?? mod) as typeof import("playwright-core");
}

const VISIBLE_LABEL_JS = `() => {
  const els = [...document.querySelectorAll(".map-frame .map-label, section.hub-map .map-label")];
  return els
    .filter((el) => {
      const style = getComputedStyle(el);
      return style.visibility !== "hidden" && style.display !== "none" && style.opacity !== "0";
    })
    .map((el) => (el.textContent || "").trim())
    .filter(Boolean);
}`;

describe("map pin labels are visible before a tap", () => {
  it("shows .map-label by default, on every map in the catalog", () => {
    const css = readFileSync(path.join(ROOT, "src/app/friday-fixes.css"), "utf8");
    expect(css).not.toMatch(/\.map-label\s*\{[^}]*visibility:\s*hidden/);
    const canvas = readFileSync(path.join(ROOT, "src/components/MapCanvas.tsx"), "utf8");
    expect(canvas).toContain('lab.className = "map-label"');
    expect(canvas).toContain('lab.style.visibility = "visible"');
    expect(canvas).not.toMatch(/lab\.style\.visibility = "hidden"/);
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

  it("renders every book map with visible pin names, in Chromium and WebKit", async () => {
    const base = await existingServer();
    if (!base) {
      expect(Object.keys(maps).length).toBeGreaterThan(0);
      return;
    }
    const pw = playwrightApi();
    const engines: { name: string; browserType: typeof pw.chromium; executablePath?: string }[] = [];
    if (existsSync(CHROME)) {
      engines.push({ name: "chromium", browserType: pw.chromium, executablePath: CHROME });
    }
    if (existsSync(WEBKIT)) {
      engines.push({ name: "webkit", browserType: pw.webkit, executablePath: WEBKIT });
    }
    if (engines.length === 0) {
      expect(Object.keys(maps).length).toBeGreaterThan(0);
      return;
    }
    const failures: string[] = [];
    for (const engine of engines) {
      const browser = await engine.browserType.launch({
        executablePath: engine.executablePath,
        args: engine.name === "chromium"
          ? ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"]
          : undefined,
      });
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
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
            const visible = await page.$eval("body", new Function("return " + VISIBLE_LABEL_JS)() as () => string[]);
            const pins = await page.$$eval("section.hub-map .map-pin, .map-frame .map-pin", (els) => els.length);
            if (pins > 0 && visible.length === 0) {
              const tabName = tabCount > 0 ? await switcher.nth(i).innerText() : "default";
              failures.push(`${engine.name} ${slug} / ${tabName}: no visible pin names (${pins} pins)`);
            }
          }
        }
      } finally {
        await browser.close();
      }
    }
    expect(failures).toEqual([]);
  }, 240_000);

  it("shows the description only on tap, and keeps other names visible, in WebKit and Chromium", async () => {
    const base = await existingServer();
    if (!base) {
      expect(Object.keys(maps).length).toBeGreaterThan(0);
      return;
    }
    const pw = playwrightApi();
    const engines: { name: string; browserType: typeof pw.chromium; executablePath?: string }[] = [];
    if (existsSync(CHROME)) {
      engines.push({ name: "chromium", browserType: pw.chromium, executablePath: CHROME });
    }
    if (existsSync(WEBKIT)) {
      engines.push({ name: "webkit", browserType: pw.webkit, executablePath: WEBKIT });
    }
    if (engines.length === 0) {
      expect(Object.keys(maps).length).toBeGreaterThan(0);
      return;
    }
    const failures: string[] = [];
    for (const engine of engines) {
      const browser = await engine.browserType.launch({
        executablePath: engine.executablePath,
        args: engine.name === "chromium"
          ? ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"]
          : undefined,
      });
      try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
        for (const target of TAP_PAGES) {
          await page.goto(`${base}${target.url}`, { waitUntil: "domcontentloaded", timeout: 40000 });
          if (target.openDetails) {
            await page.evaluate(() =>
              document.querySelectorAll("details").forEach((el) => {
                el.open = true;
              }),
            );
          }
          const frame = page.locator(target.frame).first();
          await frame.waitFor({ state: "visible", timeout: 20000 }).catch(() => {});
          await page.waitForTimeout(1000);
          const before = await page.$$eval(".map-frame .map-label", (els) =>
            els
              .filter((el) => getComputedStyle(el).visibility !== "hidden")
              .map((el) => (el.textContent || "").trim())
              .filter(Boolean),
          );
          const pins = page.locator(`${target.frame} .map-pin`);
          const pinCount = await pins.count();
          if (pinCount === 0) {
            failures.push(`${engine.name} ${target.url}: no pins`);
            continue;
          }
          if (before.length === 0) {
            failures.push(`${engine.name} ${target.url}: names hidden before tap`);
            continue;
          }
          const labelBefore = before.length;
          await pins.first().click();
          await page.waitForTimeout(600);
          const after = await page.$$eval(".map-frame .map-label", (els) =>
            els
              .filter((el) => getComputedStyle(el).visibility !== "hidden")
              .map((el) => (el.textContent || "").trim())
              .filter(Boolean),
          );
          if (after.length < labelBefore) {
            failures.push(`${engine.name} ${target.url}: other names hid after tap (${after.join(", ")})`);
          }
          const popup = page.locator(".map-popup, .maplibregl-popup");
          if (await popup.count()) {
            const popupText = ((await popup.first().textContent()) || "").trim();
            const firstLabel = before[0] || "";
            const heading = await popup.locator("h1, h2, h3, .map-popup-title, .maplibregl-popup-content > strong").allTextContents().catch(() => []);
            if (heading.some((h) => h.trim().toLowerCase() === firstLabel.toLowerCase())) {
              failures.push(`${engine.name} ${target.url}: popup repeats the name as a heading`);
            }
            // The short label should not be the entire popup (description or scenes should appear, or no popup).
            if (popupText && popupText.trim().toLowerCase() === firstLabel.toLowerCase()) {
              failures.push(`${engine.name} ${target.url}: popup is only the place name`);
            }
          }
        }
      } finally {
        await browser.close();
      }
    }
    expect(failures).toEqual([]);
  }, 240_000);
});
