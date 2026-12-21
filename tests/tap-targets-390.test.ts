import { afterAll, describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { spawn, type ChildProcess } from "node:child_process";
import http from "node:http";
import path from "node:path";
import net from "node:net";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core") as typeof import("playwright-core");

const ROOT = path.resolve(__dirname, "..");
const CHROME = "/usr/bin/google-chrome";
const MIN = 44;

const TARGETS: { name: string; path: string; sel: string }[] = [
  { name: "header nav links", path: "/book/genesis", sel: ".topbar nav a" },
  { name: "header logo", path: "/book/genesis", sel: ".topbar .logo" },
  { name: "sticky prev / back / next", path: "/scene/creation-people", sel: ".scene-pin-nav a" },
  { name: "collection filter chips", path: "/collection?demo=unlock-some", sel: ".collection-filters .chip" },
  { name: "Ruth Read / Continue button", path: "/book/ruth", sel: ".landing-read-btn" },
  { name: "Ruth Listen / Learn / Look doors", path: "/book/ruth", sel: ".landing-door" },
  { name: "Ruth In this book groups", path: "/book/ruth", sel: ".landing-group-head" },
  // Every live book shares the dashboard; check the busiest, one with no art or scenes, and one with no maps.
  { name: "Genesis Read / Continue button", path: "/book/genesis", sel: ".landing-read-btn" },
  { name: "Genesis Listen / Learn / Look doors", path: "/book/genesis", sel: ".landing-door" },
  { name: "Genesis In this book groups", path: "/book/genesis", sel: ".landing-group-head" },
  { name: "Joshua In this book groups", path: "/book/joshua", sel: ".landing-group-head" },
  { name: "Luke Read / Continue button", path: "/book/luke", sel: ".landing-read-btn" },
  { name: "Luke Listen / Learn / Look doors", path: "/book/luke", sel: ".landing-door" },
  { name: "Luke In this book groups", path: "/book/luke", sel: ".landing-group-head" },
  { name: "trivia start / skip", path: "/trivia/ruth", sel: ".trivia-actions .trivia-btn" },
];

let started: ChildProcess | undefined;
let origin = process.env.TAP_TARGET_BASE_URL?.replace(/\/$/, "") ?? "";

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

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const addr = s.address();
      if (!addr || typeof addr === "string") {
        s.close();
        reject(new Error("no port"));
        return;
      }
      const port = addr.port;
      s.close(() => resolve(port));
    });
    s.on("error", reject);
  });
}

async function waitFor(url: string, ms = 60000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await probe(url, 2000)) return;
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server did not start at ${url}`);
}

async function ensureServer() {
  if (origin && (await probe(origin))) return origin;
  if (await probe("http://127.0.0.1:3061")) {
    origin = "http://127.0.0.1:3061";
    return origin;
  }
  const port = await freePort();
  origin = `http://127.0.0.1:${port}`;
  started = spawn(
    "npx",
    ["next", "dev", "-p", String(port)],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        SCRIPTURE_PROVIDER: "bsb",
        NEXT_PUBLIC_MAP_STYLE_URL: "https://tiles.openfreemap.org/styles/liberty",
      },
      stdio: "pipe",
    },
  );
  await waitFor(origin);
  return origin;
}

afterAll(() => {
  if (started) started.kill("SIGTERM");
});

describe("tap targets at 390px", () => {
  it("gives every listed control a bounding box of at least 44×44 CSS pixels", async () => {
    const base = await ensureServer();
    const browser = await chromium.launch({
      executablePath: CHROME,
      headless: true,
      args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"],
    });
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    });

    const failures: string[] = [];
    const seenPaths = new Set<string>();

    for (const target of TARGETS) {
      if (!seenPaths.has(target.path)) {
        await page.goto(base + target.path, { waitUntil: "domcontentloaded", timeout: 90000 });
        await page.waitForTimeout(800);
        // Client-only controls (My Album renders "Loading your album…" until hydration) can take longer than
        // 800 ms now that the album holds every book's cards; wait for the control itself, then measure.
        await page.waitForSelector(target.sel, { state: "visible", timeout: 30000 }).catch(() => undefined);
        seenPaths.add(target.path);
      }
      const boxes = await page.$$eval(target.sel, (nodes) =>
        nodes
          .map((n) => {
            const r = (n as HTMLElement).getBoundingClientRect();
            const s = getComputedStyle(n);
            const text = (n.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 48);
            return {
              text,
              w: r.width,
              h: r.height,
              visible: s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0,
            };
          })
          .filter((b) => b.visible),
      );
      expect(boxes.length, `${target.name} (${target.sel}) should render visible controls`).toBeGreaterThan(0);
      for (const box of boxes) {
        if (box.w < MIN || box.h < MIN) {
          failures.push(
            `${target.name} “${box.text}” is ${box.w.toFixed(1)}×${box.h.toFixed(1)} (need ≥${MIN}×${MIN})`,
          );
        }
      }
    }

    await browser.close();
    expect(failures, failures.join("\n")).toEqual([]);
  }, 120_000);
});
