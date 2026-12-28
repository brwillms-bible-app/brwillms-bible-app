/**
 * Browser checks for the fixed-viewport chapter reader. They run against a live server
 * (E2E_BASE_URL=http://127.0.0.1:3000 npm test) and are skipped otherwise, so `npm test` stays hermetic.
 * Chromium and WebKit are both exercised when playwright-core + the browsers are installed
 * (E2E_PLAYWRIGHT points at playwright-core's index.mjs; E2E_CHROME at a Chrome binary).
 */
import { describe, expect, it } from "vitest";

const BASE = process.env.E2E_BASE_URL;
const PW = process.env.E2E_PLAYWRIGHT ?? "playwright-core";
const CHROME = process.env.E2E_CHROME ?? "/usr/bin/google-chrome";
const run = BASE ? describe : describe.skip;

type Rect = { top: number; bottom: number; left: number; right: number };
const barRect = async (page: any): Promise<Rect> =>
  page.evaluate(() => {
    const r = document.querySelector('[data-testid="reader-bar"]')!.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) };
  });

for (const engine of ["chromium", "webkit"] as const) {
  run(`fixed reader in ${engine}`, () => {
    const open = async (hash = "") => {
      const pw: any = await import(/* @vite-ignore */ PW);
      const browser = await pw[engine].launch(
        engine === "chromium" ? { executablePath: CHROME, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] } : {},
      );
      const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
      await page.goto(`${BASE}/book/genesis/1${hash}`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('[data-testid="reader-bar"]');
      await page.waitForTimeout(1500);
      return { browser, page };
    };

    it("the bar stays on screen and in the same place through a long read-along scroll", async () => {
      const { browser, page } = await open();
      try {
        await page.locator('[data-testid="reader-speed-1.5"]').click();
        await page.locator('[data-testid="reader-bar-play"]').click();
        await page.waitForTimeout(2000);
        const start = await barRect(page);
        const scroller = () => page.evaluate(() => document.querySelector('[data-testid="reader-scroll"]')!.scrollTop);
        const before = await scroller();
        await page.evaluate(() => {
          const a = document.querySelector(".scripture-text audio") as HTMLAudioElement;
          a.currentTime = a.duration * 0.55;
        });
        for (let i = 0; i < 8; i++) {
          await page.waitForTimeout(800);
          const r = await barRect(page);
          expect(r.top).toBeGreaterThanOrEqual(0);
          expect(r.bottom).toBeLessThanOrEqual(844);
          expect(r.top).toBe(start.top);
          expect(await page.evaluate(() => window.scrollY)).toBe(0);
        }
        expect(await scroller()).toBeGreaterThan(before + 500);
      } finally {
        await browser.close();
      }
    }, 120_000);

    it("the speed selector changes playbackRate and is remembered", async () => {
      const { browser, page } = await open();
      try {
        const rate = () => page.evaluate(() => (document.querySelector(".scripture-text audio") as HTMLAudioElement).playbackRate);
        await page.locator('[data-testid="reader-bar-play"]').click();
        for (const v of [0.75, 1.25, 1.5, 1]) {
          await page.locator(`[data-testid="reader-speed-${v}"]`).click();
          expect(await rate()).toBe(v);
          await page.waitForSelector(`[data-testid="reader-speed-${v}"][aria-pressed="true"]`, { timeout: 5_000 });
        }
        await page.locator('[data-testid="reader-speed-1.5"]').click();
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForSelector('[data-testid="reader-bar"]');
        await page.waitForSelector('[data-testid="reader-speed-1.5"][aria-pressed="true"]', { timeout: 10_000 });
        await page.locator('[data-testid="reader-bar-play"]').click();
        await page.waitForFunction(() => (document.querySelector(".scripture-text audio") as HTMLAudioElement).playbackRate === 1.5, null, { timeout: 10_000 });
        expect(await rate()).toBe(1.5);
      } finally {
        await browser.close();
      }
    }, 120_000);

    it("a #v6 link lands on verse 6 inside the reading window, with the bar showing", async () => {
      const { browser, page } = await open("#v6");
      try {
        const info = await page.evaluate(() => {
          const v = document.getElementById("v6")!.getBoundingClientRect();
          const s = document.querySelector('[data-testid="reader-scroll"]')!.getBoundingClientRect();
          return { vTop: v.top, sTop: s.top, sBottom: s.bottom, y: window.scrollY };
        });
        expect(info.y).toBe(0);
        expect(info.vTop).toBeGreaterThanOrEqual(info.sTop);
        expect(info.vTop).toBeLessThan(info.sBottom);
        expect(await page.locator('[data-testid="reader-bar"]').textContent()).toContain("verse 6");
        const bar = await barRect(page);
        expect(bar.top).toBeGreaterThanOrEqual(0);
        await page.locator('[data-testid="reader-bar-play"]').click();
        await page.waitForTimeout(2500);
        expect(await page.locator('[data-testid="synced-passage"]').getAttribute("data-active-verse")).toBe("6");
      } finally {
        await browser.close();
      }
    }, 120_000);
  });
}
