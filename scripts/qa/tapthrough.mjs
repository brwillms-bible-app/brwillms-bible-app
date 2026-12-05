#!/usr/bin/env node
/**
 * Emmaus tap-through QA (reusable).
 *
 *   node scripts/qa/tapthrough.mjs --base http://localhost:3000 --out /workspace/emmaus-qa/run1
 *     [--profiles phone,desktop,portrait1080,portrait1440,landscape1080,landscape1440,ultrawide,phone-landscape] [--themes light,dark] [--flows home,scene-john,...]
 *
 * For each viewport profile × theme it walks the flows below, taps every control the flow names,
 * saves before/after PNGs, and writes report.json + report.md with automatic flags:
 *   overflow      page wider than the viewport (or an element sticking out past the right edge)
 *   clipped       text cut off inside its box (overflow hidden / ellipsis / line clamp)
 *   over-art      anything drawn on top of a large image (pills, seals, buttons, captions, gradients)
 *   no-change     a tap that changed nothing (same URL, same DOM, same pixels)
 *   console       console errors and uncaught page errors
 *   missing       a control the flow expected was not on the page
 *   stretched     an image's on-screen box does not match its natural aspect (stretched art)
 *   long-line     a text block's measure is wider than ~80ch (hard to read on wide screens)
 *   sparse        large empty first-viewport regions, or scene art taller than ~72% of the viewport
 * Needs playwright-core and a Chrome/Chromium (CHROME_PATH, default /usr/bin/google-chrome).
 * Never triggers paid audio: it only taps Listen on pages whose audio is already published.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : "1"]);
    return acc;
  }, []),
);
const BASE = (args.base || "http://localhost:3000").replace(/\/$/, "");
const OUT = path.resolve(args.out || "qa-out");
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";

export const PROFILES = {
  phone: { label: "iPhone 390", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { label: "Desktop 1440×900", viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  portrait1080: { label: "Portrait monitor 1080×1920", viewport: { width: 1080, height: 1920 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  portrait1440: { label: "Portrait monitor 1440×2560", viewport: { width: 1440, height: 2560 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  landscape1080: { label: "Landscape monitor 1920×1080", viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  landscape1440: { label: "Landscape monitor 2560×1440", viewport: { width: 2560, height: 1440 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  ultrawide: { label: "Ultrawide 3440×1440", viewport: { width: 3440, height: 1440 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  "phone-landscape": { label: "iPhone landscape 844×390", viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
const THEMES = ["light", "dark"];

/** Device state so Home shows Continue + Continue listening, and a few cards are earned. */
function seedScript(dark) {
  const now = Date.now();
  const seed = {
    "pba.settings.v1": JSON.stringify({ nightMode: dark }),
    // Older than the 4-hour auto-resume window, so "/" shows Home with a Continue card instead of jumping to John 6.
    "pba.lastScene.v1": JSON.stringify({ sceneId: "", href: "/book/john/6", verse: 35, at: now - 6 * 3600_000 }),
    "pba.readingPlan.v1": JSON.stringify({ path: "explore", planId: null, startedOn: null }),
    "pba.listenResume.v1": JSON.stringify({ href: "/book/john/6", label: "John 6", time: 92, at: now - 60_000 }),
    "pba.collection.v1": JSON.stringify({ completedSceneIds: ["the-word-became-flesh", "water-into-wine", "creation-day-one"] }),
  };
  return `(() => { try { if (sessionStorage.getItem("qa-seeded")) return; sessionStorage.setItem("qa-seeded", "1");
    const s = ${JSON.stringify(seed)}; for (const k in s) localStorage.setItem(k, s[k]);
    // Verse of the day already seen today, so its popup does not cover every capture.
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
    localStorage.setItem("pba.votd.v1", JSON.stringify({ lastShown: today })); } catch (e) {} })();`;
}

/* ---------- flows: each step is { name, go?, tap?, select?, scroll?, expectChange? } ---------- */
export const FLOWS = {
  home: [
    { name: "home", go: "/" },
    { name: "home-continue-listening-dismiss", tap: '[data-testid="continue-listening-dismiss"]' },
    { name: "home-timeline", tap: '[data-testid="home-timeline-link"]' },
  ],
  timeline: [
    { name: "timeline", go: "/timeline" },
    { name: "timeline-john-open", tap: '[data-testid="bible-timeline"] details:has(a[href*="the-word-became-flesh"]) > summary', scroll: true },
    { name: "timeline-scene-link", tap: '[data-testid="bible-timeline"] a[href="/scene/the-woman-at-the-well"]' },
  ],
  "hub-john": [
    { name: "john-hub", go: "/book/john" },
    { name: "john-tab-cards", tap: '.hub-bottom-tabs a[href="#hub-cast"], .hub-sticky-nav a[href="#hub-cast"]' },
    { name: "john-card-flip", tap: '#hub-cast .trade-card[data-state="unlocked"] .trade-card-hit' },
    { name: "john-card-flip-back", tap: '#hub-cast .trade-card[data-state="unlocked"] .trade-card-back .trade-card-hit' },
    { name: "john-who-pill", tap: '.book-glance [data-testid="glance-who-Peter"]' },
    { name: "john-who-close", tap: '[data-testid="glance-overlay-close"]' },
    { name: "john-where-pill", tap: '.book-glance [data-testid^="glance-where-Sychar"], .book-glance [data-testid^="glance-where-"]' },
    { name: "john-where-close", tap: '[data-testid="glance-overlay-close"]' },
    { name: "john-tab-map", tap: '.hub-bottom-tabs a[href="#hub-map"], .hub-sticky-nav a[href="#hub-map"]' },
    { name: "john-map-pin", tap: "#hub-map .maplibregl-marker, #hub-map .map-pin", wait: 1500 },
    { name: "john-tab-scenes", tap: '.hub-bottom-tabs a[href="#story-grid"], .hub-sticky-nav a[href="#story-grid"]' },
    { name: "john-view-full", tap: '[data-testid="hub-view-toggle"] button:not([aria-pressed="true"])' },
  ],
  "scene-john": [
    { name: "john-scene", go: "/scene/the-woman-at-the-well" },
    { name: "john-scene-art", tap: '[data-testid="scene-art-open"]' },
    { name: "john-scene-art-close", key: "Escape" },
    { name: "john-scene-listen", tap: '[data-testid="scene-start"]', wait: 1500 },
    { name: "john-scene-pause", tap: '[data-testid="scene-start"]' },
    { name: "john-scene-recap", scrollTo: ".scene-recap" },
    { name: "john-scene-where", tap: '[data-testid^="recap-where-"]' },
    { name: "john-scene-where-close", tap: '[data-testid="glance-overlay-close"]' },
    { name: "john-scene-who", tap: '[data-testid^="recap-who-"]' },
    { name: "john-scene-who-close", tap: '[data-testid="glance-overlay-close"]' },
    { name: "john-scene-next", tap: ".scene-pin-nav .story-step-next, [data-testid='scene-next']" },
    { name: "john-scene-back", tap: '[data-testid="back-button"]' },
  ],
  "scene-genesis": [
    { name: "genesis-scene", go: "/scene/burial-at-machpelah" },
    { name: "genesis-scene-listen", tap: '[data-testid="scene-start"]', wait: 1500 },
    { name: "genesis-scene-pause", tap: '[data-testid="scene-start"]' },
    { name: "genesis-scene-bottom", scrollTo: ".scene-pin-nav, .story-step-nav" },
    { name: "genesis-scene-back", tap: '[data-testid="back-button"]' },
  ],
  "card-earned": [
    { name: "card-earned", go: "/scene/the-woman-at-the-well?demo=reveal" },
    { name: "card-earned-close", tap: '[data-testid="unlock-continue"], [data-testid="unlock-reveal-close"]' },
  ],
  chapter: [
    { name: "john-6-seed", eval: `localStorage.setItem("pba.listenResume.v1", JSON.stringify({ href: "/book/john/6", label: "John 6", time: 92, at: Date.now() }))` },
    { name: "john-6", go: "/book/john/6" },
    { name: "john-6-continue-play", tap: '[data-testid="continue-listening-play"]', wait: 1500 },
    { name: "john-6-bottom", scrollTo: ".story-step-nav" },
  ],
  album: [
    { name: "album", go: "/collection" },
    { name: "album-characters", tap: '[data-testid="collection-filter-characters"]' },
    { name: "album-pick-john", select: ['[data-testid="collection-book-picker"]', "john"] },
    { name: "album-all", tap: '[data-testid="collection-filter-all"]' },
    { name: "album-card", tap: '.collection-page .trade-card[data-state="unlocked"] .trade-card-hit' },
    { name: "album-card-flip", tap: '[data-testid="card-detail"] .trade-card-front .trade-card-hit' },
    { name: "album-card-close", tap: '[data-testid="card-detail-close"]' },
  ],
  "hub-genesis": [
    { name: "genesis-hub", go: "/book/genesis" },
    { name: "genesis-tab-map", tap: '.hub-bottom-tabs a[href="#hub-map"], .hub-sticky-nav a[href="#hub-map"]' },
    { name: "genesis-map-pin", tap: "#hub-map .maplibregl-marker, #hub-map .map-pin", wait: 1500 },
  ],
  "scene-first": [
    { name: "john-first", go: "/scene/the-word-became-flesh" },
    { name: "john-first-next", scrollTo: ".story-step-nav, .scene-pin-nav" },
    { name: "john-first-who-jesus", tap: '[data-testid^="recap-who-Jesus"]', wait: 800 },
    { name: "john-first-who-close", tap: '[data-testid="glance-overlay-close"]' },
  ],
  "scene-why": [
    { name: "why-dust", go: "/scene/writing-in-the-dust" },
    { name: "why-dust-scroll", scrollTo: "[data-testid='scene-why-it-matters']" },
    { name: "why-man", go: "/scene/behold-the-man" },
    { name: "why-way", go: "/scene/the-way-the-truth-and-the-life" },
  ],
  "map-sychar": [
    { name: "john-map", go: "/book/john#hub-map" },
    { name: "john-map-tab", tap: '.hub-bottom-tabs a[href="#hub-map"], .hub-sticky-nav a[href="#hub-map"]', wait: 1500 },
    { name: "john-map-sychar", tap: '#hub-map [aria-label*="Sychar"], #hub-map [title*="Sychar"]', wait: 800 },
  ],
  "scene-genesis-who": [
    { name: "genesis-who-scene", go: "/scene/abram-called" },
    { name: "genesis-who-pill", tap: '[data-testid^="recap-who-"]', wait: 800 },
    { name: "genesis-who-close", tap: '[data-testid="glance-overlay-close"]' },
  ],
};

/* ---------- in-page checks ---------- */
function pageChecks() {
  const out = { overflow: [], clipped: [], overArt: [], stretched: [], longLines: [], sparse: [] };
  const vw = window.innerWidth;
  const desc = (el) => {
    const id = el.getAttribute("data-testid");
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    return `${el.tagName.toLowerCase()}${id ? `[data-testid=${id}]` : ""}${cls ? "." + cls : ""}`;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05;
  };
  const inScroller = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (/(auto|scroll)/.test(s.overflowX)) return true;
    }
    return false;
  };
  if (document.documentElement.scrollWidth > vw + 1) {
    out.overflow.push(`page scrollWidth ${document.documentElement.scrollWidth} > ${vw}`);
  }
  for (const el of document.querySelectorAll("main *, header *")) {
    if (!visible(el) || inScroller(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 2 && r.left < vw && el.closest(".maplibregl-canvas-container, .maplibregl-map") == null) {
      out.overflow.push(`${desc(el)} right=${Math.round(r.right)}`);
    }
  }
  out.overflow = [...new Set(out.overflow)].slice(0, 12);

  for (const el of document.querySelectorAll("main h1, main h2, main h3, main h4, main p, main a, main button, main span, main strong, main li, main summary, main label")) {
    if (!visible(el) || !el.textContent || !el.textContent.trim()) continue;
    if (el.closest(".sr-only, .maplibregl-map, [aria-hidden='true']")) continue;
    const s = getComputedStyle(el);
    const hidesX = s.overflowX !== "visible" || s.textOverflow === "ellipsis";
    const hidesY = s.overflowY !== "visible" || (s.webkitLineClamp && s.webkitLineClamp !== "none");
    const cutX = hidesX && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0;
    const cutY = hidesY && el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 0 && !/(auto|scroll)/.test(s.overflowY);
    if (cutX || cutY) out.clipped.push(`${desc(el)} "${el.textContent.trim().slice(0, 40)}"${cutX ? " (width)" : " (height)"}`);
  }
  out.clipped = [...new Set(out.clipped)].slice(0, 15);

  const arts = [...document.querySelectorAll("main img, [data-testid='unlock-reveal'] img, [data-testid='glance-overlay'] img")].filter((img) => {
    const r = img.getBoundingClientRect();
    return r.width >= 120 && r.height >= 90 && r.bottom > 0 && r.top < window.innerHeight;
  });
  for (const img of arts) {
    const r = img.getBoundingClientRect();
    const hits = new Set();
    for (let ix = 1; ix <= 5; ix++) {
      for (let iy = 1; iy <= 5; iy++) {
        const x = r.left + (r.width * ix) / 6;
        const y = r.top + (r.height * iy) / 6;
        if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) continue;
        const top = document.elementFromPoint(x, y);
        if (!top || top === img || top.contains(img)) continue;
        // Fixed/sticky app chrome scrolling past the art is normal page scrolling.
        let chrome = false;
        for (let p = top; p; p = p.parentElement) {
          const pos = getComputedStyle(p).position;
          if (pos === "fixed" || pos === "sticky") { chrome = !p.contains(img); break; }
        }
        if (chrome) continue;
        hits.add(desc(top));
      }
    }
    // Pseudo-element overlays (gradients, seals) on the art's own wrappers.
    for (let p = img.parentElement, depth = 0; p && depth < 3; p = p.parentElement, depth++) {
      for (const pseudo of ["::before", "::after"]) {
        const s = getComputedStyle(p, pseudo);
        if (s.content && s.content !== "none" && s.position === "absolute" && s.display !== "none" &&
            (s.backgroundImage !== "none" || s.backgroundColor !== "rgba(0, 0, 0, 0)" || (s.content !== '""' && s.content !== "''"))) {
          hits.add(`${desc(p)}${pseudo}`);
        }
      }
    }
    if (hits.size) out.overArt.push(`${desc(img)} covered by ${[...hits].slice(0, 4).join(", ")}`);
    if (img.naturalWidth && img.naturalHeight) {
      const nat = img.naturalWidth / img.naturalHeight;
      const box = r.width / r.height;
      const fit = getComputedStyle(img).objectFit;
      if (fit !== "contain" && nat > 0 && box > 0 && Math.abs(box - nat) / nat > 0.18) {
        out.stretched.push(`${desc(img)} box ${Math.round(r.width)}×${Math.round(r.height)} vs natural ${img.naturalWidth}×${img.naturalHeight} (object-fit ${fit || "fill"})`);
      }
    }
  }
  out.stretched = [...new Set(out.stretched)].slice(0, 8);

  const vh = window.innerHeight;
  for (const el of document.querySelectorAll("main p, main li, main .scripture-passage, main .scene-teaching p, main .why-it-matters, main article p")) {
    if (!visible(el) || !el.textContent || el.textContent.trim().length < 40) continue;
    if (el.closest(".sr-only, .maplibregl-map, [aria-hidden='true']")) continue;
    const r = el.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(el).fontSize) || 16;
    const ch = r.width / fs;
    if (ch > 80 && r.width > 0 && r.bottom > 0 && r.top < vh) {
      out.longLines.push(`${desc(el)} ~${Math.round(ch)}ch wide "${el.textContent.trim().slice(0, 36)}"`);
    }
  }
  out.longLines = [...new Set(out.longLines)].slice(0, 8);

  for (const el of document.querySelectorAll("main .art-frame, main .art-frame img, main .art-frame-wrap")) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.height > vh * 0.72 && r.width >= 200) {
      out.sparse.push(`${desc(el)} height ${Math.round(r.height)} is ${Math.round((r.height / vh) * 100)}% of the viewport`);
    }
  }
  let empty = 0, samples = 0;
  for (let y = 72; y < vh - 36; y += Math.max(36, vh / 8)) {
    for (let x = 32; x < vw - 32; x += Math.max(48, vw / 12)) {
      samples++;
      const top = document.elementFromPoint(x, y);
      if (!top || top === document.body || top === document.documentElement) { empty++; continue; }
      const bare = top.tagName === "MAIN" || top.classList.contains("scene-page") || top.classList.contains("book-hub") || top.classList.contains("hub-hero") || top.classList.contains("collection-wrap");
      if (bare && !top.querySelector(":scope > img, :scope > canvas")) empty++;
    }
  }
  if (samples && empty / samples > 0.45) {
    out.sparse.push(`empty first-viewport samples ${empty}/${samples}`);
  }
  out.sparse = [...new Set(out.sparse)].slice(0, 8);
  return out;
}

async function snapshotKey(page) {
  const buf = await page.screenshot({ type: "png" });
  const dom = await page.evaluate(() => document.body.innerHTML.length + ":" + (document.activeElement?.outerHTML.slice(0, 80) ?? "") + ":" + window.scrollY);
  return { hash: crypto.createHash("sha1").update(buf).digest("hex"), dom, url: page.url(), buf };
}

async function run() {
  const profiles = (args.profiles || Object.keys(PROFILES).join(",")).split(",");
  const themes = (args.themes || THEMES.join(",")).split(",");
  const flows = (args.flows || Object.keys(FLOWS).join(",")).split(",");
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
  const report = { base: BASE, startedAt: new Date().toISOString(), runs: [] };
  for (const profileId of profiles) {
    const profile = PROFILES[profileId];
    for (const theme of themes) {
      const tag = `${profileId}-${theme}`;
      const dir = path.join(OUT, tag);
      fs.mkdirSync(dir, { recursive: true });
      const ctx = await browser.newContext({ ...profile, label: undefined, reducedMotion: "reduce" });
      await ctx.addInitScript(seedScript(theme === "dark"));
      const page = await ctx.newPage();
      const consoleErrors = [];
      page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)); });
      page.on("pageerror", (e) => consoleErrors.push(`pageerror: ${String(e.message).slice(0, 200)}`));
      const steps = [];
      let n = 0;
      for (const flowId of flows) {
        for (const step of FLOWS[flowId] || []) {
          n++;
          const file = `${String(n).padStart(2, "0")}-${step.name}`;
          const rec = { flow: flowId, step: step.name, file: `${tag}/${file}.png`, flags: [] };
          const errBefore = consoleErrors.length;
          try {
            if (step.eval) {
              await page.evaluate(step.eval);
              steps.push({ flow: flowId, step: step.name, flags: [], setup: true });
              continue;
            }
            if (step.go) {
              await page.goto(BASE + step.go, { waitUntil: "networkidle", timeout: 45000 });
              await page.waitForTimeout(800);
            } else {
              const before = await snapshotKey(page);
              fs.writeFileSync(path.join(dir, `${file}-before.png`), before.buf);
              rec.before = `${tag}/${file}-before.png`;
              if (step.key) {
                await page.keyboard.press(step.key);
              } else if (step.scrollTo) {
                const ok = await page.evaluate((sel) => { const el = document.querySelector(sel); if (!el) return false; el.scrollIntoView({ block: "center" }); return true; }, step.scrollTo);
                if (!ok) rec.flags.push(`missing: ${step.scrollTo}`);
              } else if (step.select) {
                const el = page.locator(step.select[0]).first();
                if (await el.count()) await el.selectOption(step.select[1]); else rec.flags.push(`missing: ${step.select[0]}`);
              } else if (step.tap) {
                const el = page.locator(step.tap).filter({ visible: true }).first();
                if (await el.count()) {
                  await el.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
                  if (profile.hasTouch) await el.tap({ timeout: 8000 }); else await el.click({ timeout: 8000 });
                } else rec.flags.push(`missing: ${step.tap}`);
              }
              await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
              await page.waitForTimeout(step.wait ?? 700);
              const after = await snapshotKey(page);
              if (!rec.flags.length && !step.scrollTo && before.hash === after.hash && before.dom === after.dom && before.url === after.url) {
                rec.flags.push("no-change: tap changed nothing");
              }
            }
            await page.screenshot({ path: path.join(dir, `${file}.png`) });
            const checks = await page.evaluate(pageChecks);
            for (const o of checks.overflow) rec.flags.push(`overflow: ${o}`);
            for (const c of checks.clipped) rec.flags.push(`clipped: ${c}`);
            for (const a of checks.overArt) rec.flags.push(`over-art: ${a}`);
            for (const t of checks.stretched || []) rec.flags.push(`stretched: ${t}`);
            for (const t of checks.longLines || []) rec.flags.push(`long-line: ${t}`);
            for (const t of checks.sparse || []) rec.flags.push(`sparse: ${t}`);
            rec.url = page.url().replace(BASE, "");
          } catch (e) {
            rec.flags.push(`error: ${String(e.message).split("\n")[0].slice(0, 200)}`);
            await page.screenshot({ path: path.join(dir, `${file}.png`) }).catch(() => {});
          }
          for (const c of consoleErrors.slice(errBefore)) rec.flags.push(`console: ${c}`);
          steps.push(rec);
          process.stdout.write(`${tag} ${file} ${rec.flags.length ? "⚑ " + rec.flags.length : "ok"}\n`);
        }
      }
      report.runs.push({ profile: profileId, label: profile.label, theme, steps });
      await ctx.close();
    }
  }
  await browser.close();
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
  const md = ["# Emmaus tap-through", "", `Base: ${BASE}`, ""];
  for (const r of report.runs) {
    const flagged = r.steps.filter((s) => s.flags.length);
    md.push(`## ${r.label} · ${r.theme} — ${flagged.length} flagged of ${r.steps.length}`);
    for (const s of flagged) md.push(`- **${s.step}** (${s.file})`, ...s.flags.map((f) => `  - ${f}`));
    md.push("");
  }
  fs.writeFileSync(path.join(OUT, "report.md"), md.join("\n"));
  console.log(`\nReport: ${path.join(OUT, "report.md")}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
