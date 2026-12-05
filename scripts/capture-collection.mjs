import { chromium } from "playwright-core";

const BASE = "http://127.0.0.1:3456";
const out = (name) => `/workspace/${name}`;

async function shot(page, path, fullPage = true) {
  await page.screenshot({ path, fullPage, animations: "disabled" });
  console.log("wrote", path);
}

async function withViewport(browser, size, fn) {
  const context = await browser.newContext({
    viewport: size,
    deviceScaleFactor: size.width < 500 ? 2 : 1,
  });
  const page = await context.newPage();
  await fn(page, size);
  await context.close();
}

const executablePath = process.env.PLAYWRIGHT_CHROMIUM || "/usr/bin/google-chrome";
const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
  headless: true,
});

try {
  for (const size of [
    { width: 1280, height: 800, tag: "1280" },
    { width: 390, height: 844, tag: "390" },
  ]) {
    await withViewport(browser, size, async (page) => {
      await page.goto(`${BASE}/collection?demo=unlock-some`, { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="collection-page"]');
      await page.waitForSelector('[data-testid="trade-card-char-abram"][data-state="unlocked"]');
      await page.waitForSelector('[data-testid="trade-card-char-adam"][data-state="locked"]');
      await shot(page, out(`cards-preview-collection-${size.tag}.png`));

      await page.locator('[data-testid="trade-card-char-abram"] .trade-card-hit').first().click();
      await page.waitForSelector('[data-testid="card-detail"]');
      await page.waitForTimeout(200);
      await shot(page, out(`cards-preview-detail-${size.tag}.png`), false);
      await page.locator('[data-testid="card-detail"] button:has-text("Close")').click();
    });

    await withViewport(browser, size, async (page) => {
      await page.goto(`${BASE}/book/genesis?demo=unlock-some`, { waitUntil: "networkidle" });
      await page.waitForSelector("#hub-cast-heading");
      const section = page.locator("section.collection-cast");
      await section.scrollIntoViewIfNeeded();
      await page.waitForSelector('[data-testid="trade-card-char-abram"][data-state="unlocked"]');
      await page.waitForSelector('[data-testid="trade-card-char-adam"][data-state="locked"]');
      await section.screenshot({ path: out(`cards-preview-characters-front-${size.tag}.png`), animations: "disabled" });
      console.log("wrote", out(`cards-preview-characters-front-${size.tag}.png`));

      await page.locator('[data-testid="trade-card-char-abram"] .trade-card-hit').first().click();
      await page.waitForSelector('[data-testid="trade-card-char-abram"][data-flipped="true"]');
      await page.waitForTimeout(200);
      await section.scrollIntoViewIfNeeded();
      await section.screenshot({ path: out(`cards-preview-characters-back-${size.tag}.png`), animations: "disabled" });
      console.log("wrote", out(`cards-preview-characters-back-${size.tag}.png`));
    });

    await withViewport(browser, size, async (page) => {
      await page.goto(`${BASE}/scene/creation-people?demo=unlock-some`, { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="i-finished"]');
      await page.locator('[data-testid="i-finished"]').click();
      await page.waitForSelector('[data-testid="unlock-reveal"]');
      await page.waitForTimeout(250);
      await shot(page, out(`cards-preview-unlock-${size.tag}.png`), false);
    });
  }
} finally {
  await browser.close();
}
