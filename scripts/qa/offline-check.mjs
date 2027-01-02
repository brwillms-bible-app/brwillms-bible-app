import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("playwright-core");
const BASE = process.argv[2] || "http://127.0.0.1:3483";
const LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(BASE);
const results = [];
const log = (name, ok, detail) => { results.push({ name, ok, detail }); console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " — " + detail : "")); };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-dev-shm-usage"] });

async function status(page) {
  return page.evaluate(() => new Promise((resolve) => {
    const sw = navigator.serviceWorker.controller;
    if (!sw) return resolve(null);
    const ch = new MessageChannel();
    ch.port1.onmessage = (e) => resolve(e.data);
    sw.postMessage({ type: "STATUS" }, [ch.port2]);
    setTimeout(() => resolve(null), 5000);
  }));
}
async function waitFor(page, fn, ms = 90000) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    last = await fn();
    if (last && last.done) return last;
    await page.waitForTimeout(1000);
  }
  return last;
}
async function ready(page) {
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 60000 });
}

// 1. Main flow: visit Home and John online, then go offline.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await ready(page);
  await page.goto(BASE + "/book/john", { waitUntil: "networkidle" });
  const saved = await waitFor(page, async () => { const s = await status(page); const b = s?.books?.john; return { done: b && b.status === "saved", s }; }, 180000);
  log("John saved in background after opening the book", !!saved?.done, JSON.stringify(saved?.s?.books?.john));
  const mark = await waitFor(page, async () => ({ done: (await page.locator('[data-testid="saved-offline"]').count()) > 0 }), 15000);
  log("Book hub shows 'Saved for offline'", !!mark?.done);
  const cachesInfo = await page.evaluate(async () => { const out = {}; for (const n of await caches.keys()) out[n] = (await (await caches.open(n)).keys()).length; return out; });
  console.log("caches", JSON.stringify(cachesInfo));

  await ctx.setOffline(true);
  const shell = await page.goto(BASE + "/", { waitUntil: "load" }).catch((e) => null);
  const homeText = await page.locator("body").innerText();
  log("Offline: Home (app shell) loads", !!shell && shell.status() === 200 && /Emmaus/.test(homeText) && !(await page.locator('[data-testid="offline-fallback"]').count()), "status " + shell?.status());
  const hub = await page.goto(BASE + "/book/john", { waitUntil: "load" }).catch(() => null);
  log("Offline: John book hub loads", !!hub && (await page.locator('[data-testid="book-hub"]').count()) > 0, "status " + hub?.status());
  const sceneHref = await page.evaluate(() => document.querySelector('a[href^="/scene/"]')?.getAttribute("href"));
  const sid = "/scene/the-word-became-flesh";
  const sc = await page.goto(BASE + sid, { waitUntil: "load" }).catch(() => null);
  const body = await page.locator("body").innerText();
  const scripture = await page.evaluate(() => { const els = [...document.querySelectorAll("p, li, span")]; return els.some((e) => /In the beginning was the Word/.test(e.textContent || "")); });
  log("Offline: John scene loads with Scripture text", !!sc && scripture && !(await page.locator('[data-testid="offline-fallback"]').count()), sid + " status " + sc?.status());
  const art = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll("img")].filter((i) => (i.currentSrc || i.src).includes("/art/"));
    const out = [];
    for (const i of imgs) { if (!i.complete || i.naturalWidth === 0) { await new Promise((r) => { i.onload = r; i.onerror = r; setTimeout(r, 4000); }); } out.push({ src: (i.currentSrc || i.src).replace(location.origin, ""), ok: i.naturalWidth > 0 }); }
    return out;
  });
  log("Offline: scene art loads (phone art)", art.length > 0 && art.every((a) => a.ok), JSON.stringify(art.slice(0, 4)));
  const audioSrc = await page.evaluate(() => document.querySelector("audio")?.getAttribute("src") || document.querySelector("audio source")?.getAttribute("src"));
  const audio = await page.evaluate(async () => {
    const m = await (await fetch("/offline/books.json")).json();
    const files = m.books.john.audio;
    const full = await fetch(files[0]);
    const range = await fetch(files[0], { headers: { Range: "bytes=0-99" } });
    const rb = await range.arrayBuffer();
    return { file: files[0], full: full.status, fullBytes: (await full.clone().arrayBuffer()).byteLength, range: range.status, rangeBytes: rb.byteLength, type: full.headers.get("content-type") };
  });
  log("Offline: John narration loads (full and range request)", audio.full === 200 && audio.fullBytes > 1000 && audio.range === 206 && audio.rangeBytes === 100, JSON.stringify(audio) + " page audio: " + audioSrc);
  const ch = await page.goto(BASE + "/book/john/3", { waitUntil: "load" }).catch(() => null);
  log("Offline: John chapter page loads", !!ch && /God so loved|loved the world/.test(await page.locator("body").innerText()), "status " + ch?.status());

  // Uncached chapter -> offline Scripture reader with full text
  const ob = await page.goto(BASE + "/book/obadiah/1", { waitUntil: "load" }).catch(() => null);
  const obText = await page.locator("body").innerText();
  log("Offline: uncached chapter shows Scripture text", !!ob && (await page.locator('[data-testid="offline-reader"]').count()) > 0 && /vision of Obadiah/.test(obText) && !/\.\.\.$/.test(obText), "status " + ob?.status());
  // Uncached non-chapter page -> friendly fallback
  const un = await page.goto(BASE + "/timeline", { waitUntil: "load" }).catch(() => null);
  const unText = await page.locator("body").innerText().catch(() => "");
  const fallbackShown = (await page.locator('[data-testid="offline-fallback"]').count()) > 0;
  const backCount = await page.locator('[data-testid="back-button"]').count();
  log("Offline: uncached page shows friendly fallback with Back", fallbackShown && backCount > 0, "/timeline status " + un?.status() + " " + unText.slice(0, 80).replace(/\n/g, " "));
  const st = await page.goto(BASE + "/settings", { waitUntil: "load" }).catch(() => null);
  await page.waitForTimeout(1500);
  log("Offline: Settings Offline & storage loads", !!st && (await page.locator('[data-testid="offline-storage"]').count()) > 0 && /Offline/.test(await page.locator('[data-testid="offline-online-state"]').innerText()), "status " + st?.status());
  const deployedAssets = await page.evaluate(async () => {
    const assets = [];
    for (const name of await caches.keys()) {
      if (name.startsWith("emmaus-shell-")) assets.push(...(await (await caches.open(name)).keys()).map((k) => new URL(k.url).pathname));
    }
    const pre = { assets };
    const picks = [
      pre.assets.find((u) => u.includes("/app/scene/") && u.endsWith(".js")),
      pre.assets.find((u) => u.includes("/app/settings/page") && u.endsWith(".js")),
      pre.assets.find((u) => u.endsWith(".css")),
    ].filter(Boolean);
    return await Promise.all(picks.map(async (u) => {
      try { const r = await fetch(u + "?dpl=dpl_offline_check", { cache: "no-store" }); return { u, status: r.status }; }
      catch (e) { return { u, status: 0 }; }
    }));
  });
  log("Offline: static files with Vercel deployment query load", deployedAssets.length === 3 && deployedAssets.every((a) => a.status === 200), JSON.stringify(deployedAssets));
  // In-app client navigation while offline.
  const mediaPaths = await page.evaluate(async () => (await (await caches.open("emmaus-offline-media")).keys()).map((k) => new URL(k.url).pathname));
  const fullArt = mediaPaths.filter((p) => p.startsWith("/art/") && !p.endsWith("-phone.webp"));
  log("Only phone-size book art is stored", mediaPaths.length > 0 && fullArt.length === 0, mediaPaths.length + " media files; full-size art: " + JSON.stringify(fullArt));
  const passage = await page.evaluate(async () => {
    const r = await fetch("/api/passage?ref=" + encodeURIComponent("Obadiah 1:1-3") + "&translation=bsb");
    return { status: r.status, body: await r.json().catch(() => null) };
  });
  log("Offline: uncached BSB passage API returns stored Scripture", passage.status === 200 && passage.body?.verses?.length === 3);

  await page.click('[data-testid="offline-remove"]');
  await page.click('[data-testid="offline-remove-yes"]');
  await page.waitForFunction(() => /Downloads were removed/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
  const remaining = await page.evaluate(async () => (await (await caches.open("emmaus-offline-media")).keys()).length);
  await page.goto(BASE + "/book/obadiah/1", { waitUntil: "load" });
  await page.waitForTimeout(500);
  log("Remove downloads while offline keeps Scripture text", remaining === 0 && /vision of Obadiah/.test(await page.locator("body").innerText()), "remaining media " + remaining);
  await ctx.setOffline(false);
  await ctx.close();
}

// 2. Save-data rule
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => { Object.defineProperty(Navigator.prototype, "connection", { get: () => ({ saveData: true, effectiveType: "4g" }), configurable: true }); });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await ready(page);
  await page.goto(BASE + "/book/ruth", { waitUntil: "networkidle" });
  const r = await waitFor(page, async () => { const s = await status(page); const b = s?.books?.ruth; return { done: b && b.status !== "saving", s }; }, 120000);
  const ruth = r?.s?.books?.ruth;
  const media = await page.evaluate(async () => (await (await caches.open("emmaus-offline-media")).keys()).map((k) => new URL(k.url).pathname).filter((p) => p.startsWith("/art/ruth") || p.startsWith("/audio/ruth")));
  log("Save-data: Ruth text saved but no pictures/narration prefetched", ruth?.status === "text" && media.length === 0, JSON.stringify(ruth) + " media " + media.length);
  await page.goto(BASE + "/settings", { waitUntil: "networkidle" });
  await page.click('[data-testid="offline-metered-opt-in"]');
  await page.goto(BASE + "/book/ruth", { waitUntil: "networkidle" });
  const r2 = await waitFor(page, async () => { const s = await status(page); const b = s?.books?.ruth; return { done: b && b.status === "saved", s }; }, 120000);
  log("Save-data opt-in: Ruth pictures and narration then saved", !!r2?.done, JSON.stringify(r2?.s?.books?.ruth));
  await ctx.close();
}

// 3. Eviction (test budget hook, localhost only)
if (LOCAL) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await ready(page);
  const msg = (m) => page.evaluate((m) => navigator.serviceWorker.controller.postMessage(m), m);
  const snap = async () => { const s = await status(page); return Object.fromEntries(Object.entries(s.books).map(([k, v]) => [k, v.status + ":" + Math.round((v.bytes||0)/1048576) + "MB"])); };
  for (const slug of ["ruth", "jonah"]) {
    await msg({ type: "SAVE_BOOK", slug });
    await waitFor(page, async () => { const s = await status(page); const b = s?.books?.[slug]; return { done: b && b.status === "saved" }; }, 120000);
  }
  // Make the oldest book, Ruth, part of the plan to prove plan readings are protected independently of recency.
  await msg({ type: "PLAN_AHEAD", chapters: [1,2,3,4].map((chapter) => ({ slug: "ruth", chapter })), days: 1 });
  await waitFor(page, async () => { const s = await status(page); return { done: !!s?.plan?.complete }; }, 120000);
  console.log("before", JSON.stringify(await snap()));
  await msg({ type: "TEST_BUDGET", bytes: 18 * 1024 * 1024 });
  await page.waitForTimeout(500);
  await msg({ type: "SAVE_BOOK", slug: "philippians" });
  // 7 + 4 + 6 = 17 MB; lower the limit further so eviction is required.
  await waitFor(page, async () => { const s = await status(page); const b = s?.books?.philippians; return { done: b && b.status === "saved" }; }, 120000);
  const ruthMedia = await page.evaluate(async () => {
    const m = await (await fetch("/offline/books.json")).json();
    return [...new Set(Object.values(m.books.ruth.byChapter).flatMap((c) => [...c.art, ...c.audio]))];
  });
  await msg({ type: "TEST_BUDGET", bytes: 14 * 1024 * 1024 });
  await page.waitForTimeout(2000);
  const after = await snap();
  console.log("after", JSON.stringify(after));
  log("Eviction: unprotected book removed when over budget", after.jonah === "removed:0MB", JSON.stringify(after));
  log("Eviction: current book (Philippians) kept", /^saved/.test(after.philippians || ""), JSON.stringify(after));
  const kept = await page.evaluate(async (urls) => { const c = await caches.open("emmaus-offline-media"); let n = 0; for (const u of urls) if (await c.match(u)) n++; return n; }, ruthMedia);
  log("Eviction: plan-ahead readings kept", ruthMedia.length > 0 && kept === ruthMedia.length, kept + "/" + ruthMedia.length);
  const jonahMedia = await page.evaluate(async () => (await (await caches.open("emmaus-offline-media")).keys()).map((k) => new URL(k.url).pathname).filter((p) => p.includes("/jonah")).length);
  log("Eviction: evicted media deleted from cache", jonahMedia === 0, "remaining Jonah media " + jonahMedia);
  await ctx.close();
} else {
  console.log("SKIP Eviction on remote deployment: the test budget hook exists only on localhost; run against a local production build.");
}

// 4. Reading plan prefetch
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/plans", { waitUntil: "networkidle" });
  await ready(page);
  const today = new Date(); const stamp = today.getFullYear() + "-" + String(today.getMonth()+1).padStart(2,"0") + "-" + String(today.getDate()).padStart(2,"0");
  await page.evaluate((stamp) => localStorage.setItem("pba.readingPlan.v1", JSON.stringify({ version: 1, path: "plan", planId: "start-with-john", startedOn: stamp, completedByPlan: {}, completedChaptersByPlan: {} })), stamp);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const r = await waitFor(page, async () => { const s = await status(page); return { done: s?.plan?.complete && (s?.planBooks || []).length > 0, s }; }, 180000);
  log("Reading plan: next days' readings saved quietly", !!r?.done, JSON.stringify({ books: r?.s?.planBooks, days: r?.s?.plan?.days, pages: r?.s?.planPages?.length, media: r?.s?.planMedia?.length, mediaMB: Math.round((r?.s?.mediaBytes || 0)/1048576) }));
  const normalDays = r?.s?.plan?.days || 0;
  await page.evaluate(() => { for (let i = 0; i < 40; i++) navigator.serviceWorker.controller.postMessage({ type: "VIEW" }); });
  await page.waitForTimeout(1000);
  await page.goto(BASE + "/book/ruth", { waitUntil: "domcontentloaded" });
  const heavy = await waitFor(page, async () => { const s = await status(page); return { done: !!s?.heavy && !!s?.heavyAhead?.complete && (s?.plan?.days || 0) > normalDays, s }; }, 180000);
  log("Heavy reader: more plan days and extra readings cached ahead", !!heavy?.done, JSON.stringify({ heavy: heavy?.s?.heavy, normalDays, heavyDays: heavy?.s?.plan?.days, ahead: heavy?.s?.heavyAhead?.nextBook, budgetMB: Math.round((heavy?.s?.budget || 0)/1048576) }));
  await ctx.close();
}

await browser.close();
// 5. Cold restart: a persistent browser profile reopened while offline.
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "emmaus-offline-"));
  const opts = { executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-dev-shm-usage"], viewport: { width: 390, height: 844 } };
  let ctx = await chromium.launchPersistentContext(dir, opts);
  let page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(BASE + "/book/jonah", { waitUntil: "domcontentloaded" });
  await ready(page);
  const first = await waitFor(page, async () => { const s = await status(page); return { done: s?.books?.jonah?.status === "saved", s }; }, 120000);
  log("First visit directly to a book saves that book", !!first?.done);
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  await ctx.close();
  ctx = await chromium.launchPersistentContext(dir, { ...opts, offline: true });
  page = ctx.pages()[0] || await ctx.newPage();
  await ctx.setOffline(true);
  const r = await page.goto(BASE + "/book/jonah", { waitUntil: "load" }).catch(() => null);
  log("Offline after browser restart: saved book opens", !!r && (await page.locator('[data-testid="book-hub"]').count()) > 0);
  await ctx.close();
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(JSON.stringify(results, null, 1));
process.exitCode = results.length && results.every((r) => r.ok) ? 0 : 1;
