/* Emmaus offline service worker (approved design Jan 1, 2027).
   - App shell and all Scripture text always work offline.
   - Opening a book saves that book's pages, phone-size art and narration in the background.
   - Reading plans save the next few days ahead; heavy readers get more.
   - Size budget with LRU eviction; current book and plan-ahead days are never evicted.
   - No big media prefetch on save-data / slow connections unless the reader opts in.
   - Caches are versioned by build id so a new deploy never leaves a stale app.
   - ESV responses (/api/esv/*, translation=esv) are never cached. */
"use strict";

const MEDIA_CACHE = "emmaus-offline-media";
const META_CACHE = "emmaus-offline-meta";
const META_KEY = "/__emmaus_offline_meta__";
const VERSION_KEY = "/__emmaus_offline_version__";
const PRECACHE_URL = "/offline/precache.json";
const BUDGET_NORMAL = 150 * 1024 * 1024;
const BUDGET_HEAVY = 300 * 1024 * 1024;
const HEAVY_VIEWS = 40;
const OWN_VERSION = new URL(self.location.href).searchParams.get("v");

let versionPromise = null;
// Test-only budget override (localhost only), used by the eviction test.
let testBudget = null;
const isLocal = () => /^(127\.0\.0\.1|localhost)$/.test(self.location.hostname);

function version() {
  if (OWN_VERSION) return Promise.resolve(OWN_VERSION);
  if (!versionPromise) {
    versionPromise = (async () => {
      try {
        const c = await caches.open(META_CACHE);
        const saved = await c.match(VERSION_KEY);
        if (saved) return await saved.text();
      } catch (e) {}
      try {
        const pre = await fetch(PRECACHE_URL, { cache: "no-store" }).then((r) => r.json());
        return pre.version;
      } catch (e) {}
      const names = await caches.keys();
      const shell = names.find((n) => n.startsWith("emmaus-shell-"));
      return shell ? shell.slice("emmaus-shell-".length) : "dev";
    })();
  }
  return versionPromise;
}
const shellName = (v) => "emmaus-shell-" + v;
const pagesName = (v) => "emmaus-pages-" + v;

function isCore(u) {
  return u.startsWith("/offline/") || u.startsWith("/art/portraits/") || u.startsWith("/brand/") ||
    u.startsWith("/icons/") || u === "/icon.svg" || u === "/apple-icon.png" || u === "/manifest.webmanifest";
}

async function readMeta() {
  try {
    const c = await caches.open(META_CACHE);
    const r = await c.match(META_KEY);
    if (r) return await r.json();
  } catch (e) {}
  return { books: {}, plan: {}, planMedia: [], planPages: [], current: null, heavyAhead: null, views: 0, heavy: false, meteredOptIn: false, persistedAsked: false, paused: false };
}
let metaQueue = Promise.resolve();
function updateMeta(fn) {
  const run = metaQueue.then(async () => {
    const meta = await readMeta();
    const next = (await fn(meta)) || meta;
    const c = await caches.open(META_CACHE);
    await c.put(META_KEY, new Response(JSON.stringify(next), { headers: { "Content-Type": "application/json" } }));
    return next;
  });
  metaQueue = run.catch(() => {});
  return run;
}

let booksPromise = null;
function booksManifest() {
  if (!booksPromise) {
    booksPromise = (async () => {
      const v = await version();
      const shell = await caches.open(shellName(v));
      let r = await shell.match("/offline/books.json");
      if (!r) r = await (await caches.open(MEDIA_CACHE)).match("/offline/books.json");
      if (!r) {
        r = await fetch("/offline/books.json");
        if (r.ok) await shell.put("/offline/books.json", r.clone());
      }
      return r.json();
    })().catch(() => {
      booksPromise = null;
      return { books: {}, sceneBook: {} };
    });
  }
  return booksPromise;
}

async function pool(items, limit, fn) {
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++];
      await fn(item);
    }
  });
  await Promise.all(workers);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const pre = await fetch(PRECACHE_URL, { cache: "no-store" }).then((r) => {
      if (!r.ok) throw new Error("Offline manifest unavailable");
      return r.json();
    });
    const v = OWN_VERSION || pre.version;
    if (OWN_VERSION && pre.version !== OWN_VERSION) throw new Error("Deployment changed during install");
    if (!OWN_VERSION) versionPromise = Promise.resolve(v);
    const shell = await caches.open(shellName(v));
    const failures = [];
    const essential = new Set(["/", "/settings", "/offline/scripture.json", "/offline/books.json", "/offline/unavailable.html", "/offline/read.html"]);
    await pool([...(pre.assets || []), ...(pre.shell || [])], 6, async (u) => {
      try {
        const r = await fetch(u, { cache: "reload" });
        if (!r.ok || r.redirected) throw new Error("Failed " + u);
        await shell.put(u, r);
      } catch (e) {
        if (essential.has(u)) failures.push(u);
      }
    });
    if (failures.length) {
      await caches.delete(shellName(v));
      throw new Error("Essential offline files failed: " + failures.join(", "));
    }
    await self.skipWaiting();
  })());
});

let activationRefresh = null;
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const v = await version();
    const metaCache = await caches.open(META_CACHE);
    const saved = await metaCache.match(VERSION_KEY);
    const previous = saved ? await saved.text() : null;
    const manifest = await booksManifest();
    const media = await caches.open(MEDIA_CACHE);

    // Keep saved media that did not change; drop repainted art or re-recorded narration.
    const changed = new Set();
    const fp = manifest.fingerprints || {};
    const oldFpResponse = await metaCache.match("/__emmaus_offline_fingerprints__");
    const oldFp = oldFpResponse ? await oldFpResponse.json() : null;
    if (oldFp) {
      for (const u of await media.keys()) {
        const p = new URL(u.url).pathname;
        if (oldFp[p] && oldFp[p] !== fp[p]) {
          changed.add(p);
          await media.delete(u);
        }
      }
    }
    await metaCache.put("/__emmaus_offline_fingerprints__", new Response(JSON.stringify(fp), { headers: { "Content-Type": "application/json" } }));
    await metaCache.put(VERSION_KEY, new Response(v));

    const keep = new Set([shellName(v), pagesName(v), MEDIA_CACHE, META_CACHE]);
    for (const name of await caches.keys()) {
      if (name.startsWith("emmaus-") && !keep.has(name)) await caches.delete(name);
    }
    await updateMeta((m) => {
      if (changed.size) {
        for (const [slug, entry] of Object.entries(m.books || {})) {
          const b = manifest.books[slug];
          if (b && b.art.concat(b.audio).some((u) => changed.has(u))) entry.status = "partial";
        }
      }
      if (previous !== v) {
        for (const entry of Object.values(m.books || {})) delete entry.version;
        if (m.plan) m.plan.version = null;
      }
      return m;
    });
    await self.clients.claim();
    const clients = await self.clients.matchAll({ includeUncontrolled: true });
    for (const c of clients) c.postMessage({ type: "emmaus-offline-activated", version: v });
  })());
});

function isEsv(url) {
  if (url.pathname.startsWith("/api/esv")) return true;
  if (url.pathname.startsWith("/api/passage")) {
    const t = (url.searchParams.get("translation") || "").trim().toLowerCase();
    return !["bsb", "kjv", "web", "asv"].includes(t);
  }
  return false;
}

function chapterRoute(pathname) {
  const m = /^\/(book|read)\/([a-z0-9-]+)\/(\d+)\/?$/.exec(pathname);
  if (!m) return null;
  return { slug: m[2] === "psalm" ? "psalms" : m[2], chapter: Number(m[3]) };
}

async function coreMatch(u) {
  const v = await version();
  const shell = await caches.open(shellName(v));
  return (await shell.match(u)) || (await (await caches.open(MEDIA_CACHE)).match(u));
}

async function offlineDocument(url) {
  if (chapterRoute(url.pathname)) {
    const r = await coreMatch("/offline/read.html");
    if (r) return r;
  }
  const scene = /^\/scene\/([^/]+)\/?$/.exec(url.pathname);
  if (scene) {
    const manifest = await booksManifest();
    let id = scene[1];
    try { id = decodeURIComponent(id); } catch (e) {}
    if (manifest.scenes && manifest.scenes[id]) {
      const r = await coreMatch("/offline/read.html");
      if (r) return r;
    }
  }
  const r = await coreMatch("/offline/unavailable.html");
  if (r) return r;
  return new Response("<!doctype html><title>Offline</title><p>You are offline and this page is not saved.</p>", { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function rangeFromCache(request, cached) {
  const range = request.headers.get("range");
  if (!range || cached.status !== 200) return cached;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return cached;
  const buf = await cached.arrayBuffer();
  const size = buf.byteLength;
  let start = m[1] === "" ? null : Number(m[1]);
  let end = m[2] === "" ? null : Number(m[2]);
  if (start === null) { start = Math.max(0, size - (end || 0)); end = size - 1; }
  if (end === null || end >= size) end = size - 1;
  if (start >= size) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  const headers = new Headers(cached.headers);
  headers.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  headers.set("Content-Length", String(end - start + 1));
  headers.set("Accept-Ranges", "bytes");
  return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers });
}

function phoneVariant(pathname) {
  if (!pathname.startsWith("/art/") || !pathname.endsWith(".webp") || pathname.endsWith("-phone.webp")) return null;
  return pathname.replace(/\.webp$/, "-phone.webp");
}

let scripturePromise = null;
async function offlinePassage(url) {
  const ref = url.searchParams.get("ref") || "";
  const translation = (url.searchParams.get("translation") || "").trim().toLowerCase();
  if (translation !== "bsb") return null;
  const m = /^(.+?)\s+(\d+)(?::(\d+))?(?:\s*[-–]\s*(?:(\d+):)?(\d+))?$/.exec(ref.trim());
  if (!m) return null;
  try {
    if (!scripturePromise) scripturePromise = coreMatch("/offline/scripture.json").then((r) => r ? r.json() : null);
    const data = await scripturePromise;
    if (!data) { scripturePromise = null; return null; }
    let slug = m[1].toLowerCase().replace(/\s+/g, "-");
    if (slug === "psalm") slug = "psalms";
    const b = data.books.find((x) => x.slug === slug);
    if (!b) return null;
    const startC = Number(m[2]), startV = Number(m[3] || 1);
    const endC = m[4] ? Number(m[4]) : startC;
    const verses = [];
    for (let c = startC; c <= endC; c++) {
      const ch = b.chapters[c - 1] || [];
      const from = c === startC ? startV : 1;
      const to = c === endC && m[5] ? Number(m[5]) : ch.length;
      for (let n = from; n <= to && n <= ch.length; n++) verses.push({ number: n, text: ch[n - 1] });
    }
    if (!verses.length) return null;
    return new Response(JSON.stringify({
      provider: { id: "bsb", name: "Berean Standard Bible", attribution: "Berean Standard Bible (BSB) — public domain. BereanBible.com" },
      verseCount: verses.length, reference: ref, stub: false, verses,
      audio: { url: null, comingSoon: true }
    }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    scripturePromise = null;
    return null;
  }
}

const CACHEABLE_API = ["/api/passage", "/api/speech/manifest", "/api/bible-progress", "/api/chapter-context", "/api/topics"];
function cacheableApi(url) {
  return CACHEABLE_API.some((p) => url.pathname === p || url.pathname.startsWith(p + "/"));
}

async function responseBytes(r) {
  const len = Number(r.headers.get("x-emmaus-bytes")) || 0;
  if (len) return len;
  return (await r.clone().blob()).size;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isEsv(url)) return;
  if (url.pathname === "/sw.js" || url.pathname === PRECACHE_URL) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const v = await version();
      try {
        const r = await fetch(request);
        // A release can change while an old worker is still active. Refresh the worker in the background.
        if (r.ok && !r.redirected) {
          const copy = r.clone();
          const meta = await readMeta();
          if (!meta.paused) event.waitUntil(caches.open(pagesName(v)).then((c) => c.put(url.pathname, copy)).catch(() => {}));
        }
        return r;
      } catch (e) {
        const pages = await caches.open(pagesName(v));
        const hit = (await pages.match(url.pathname)) || (await (await caches.open(shellName(v))).match(url.pathname));
        if (hit) return hit;
        return offlineDocument(url);
      }
    })());
    return;
  }

  // Next.js client navigation payloads. If none is saved, the router falls back to the saved HTML page.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch (e) {
        return Response.error();
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const v = await version();
      const shell = await caches.open(shellName(v));
      // Vercel appends ?dpl=<deployment> to static files; precache stores them by path.
      const hit = (await shell.match(url.pathname)) || (await shell.match(request));
      if (hit) return hit;
      try {
        const r = await fetch(request);
        if (r.ok) event.waitUntil(shell.put(url.pathname, r.clone()).catch(() => {}));
        return r;
      } catch (e) {
        return Response.error();
      }
    })());
    return;
  }

  if (isCore(url.pathname)) {
    event.respondWith((async () => {
      const hit = await coreMatch(url.pathname);
      if (hit) return hit;
      try {
        const r = await fetch(request);
        if (r.ok) {
          const v = await version();
          event.waitUntil(caches.open(shellName(v)).then((c) => c.put(url.pathname, r.clone())).catch(() => {}));
        }
        return r;
      } catch (e) {
        return Response.error();
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/audio/")) {
    event.respondWith((async () => {
      const media = await caches.open(MEDIA_CACHE);
      const hit = await media.match(url.pathname);
      if (hit) return rangeFromCache(request, hit);
      try {
        return await fetch(request);
      } catch (e) {
        return new Response(null, { status: 504 });
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/art/")) {
    event.respondWith((async () => {
      const media = await caches.open(MEDIA_CACHE);
      const phone = phoneVariant(url.pathname);
      const hit = await media.match(url.pathname);
      if (hit) return hit;
      try {
        return await fetch(request);
      } catch (e) {
        const fallback = phone && (await media.match(phone));
        if (fallback) return fallback;
        return new Response(null, { status: 504 });
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/api/") && cacheableApi(url)) {
    event.respondWith((async () => {
      const v = await version();
      const pages = await caches.open(pagesName(v));
      const key = url.pathname + url.search;
      try {
        const r = await fetch(request);
        if (r.ok) {
          const copy = r.clone();
          event.waitUntil((async () => {
            if (url.pathname === "/api/passage") {
              const body = await copy.clone().json();
              if (!body.provider || !["bsb", "kjv", "web", "asv"].includes(body.provider.id)) return;
            }
            await pages.put(key, copy);
          })().catch(() => {}));
        }
        return r;
      } catch (e) {
        const hit = await pages.match(key);
        if (hit) return hit;
        if (url.pathname === "/api/passage") {
          const passage = await offlinePassage(url);
          if (passage) return passage;
        }
        return new Response(JSON.stringify({ error: "offline", message: "You are offline and this has not been saved yet." }), { status: 503, headers: { "Content-Type": "application/json" } });
      }
    })());
    return;
  }
});

// ---------- Saving books ----------

async function mediaAllowed(hint) {
  const meta = await readMeta();
  if (meta.meteredOptIn) return true;
  const c = hint || (self.navigator && self.navigator.connection) || {};
  if (c.saveData || /(^|-)2g$/.test(c.effectiveType || "") || c.type === "cellular") return false;
  return true;
}

async function fetchInto(cache, url) {
  if (await cache.match(url)) return true;
  try {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok || r.redirected) return false;
    await cache.put(url, r);
    return true;
  } catch (e) {
    return false;
  }
}

async function storeMedia(media, url) {
  if (await media.match(url)) return true;
  try {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok || r.redirected) return false;
    const blob = await r.blob();
    const headers = new Headers(r.headers);
    headers.delete("content-encoding");
    headers.set("x-emmaus-bytes", String(blob.size));
    await media.put(url, new Response(blob, { status: 200, statusText: "OK", headers }));
    return true;
  } catch (e) {
    return false;
  }
}

async function mediaUsage() {
  const media = await caches.open(MEDIA_CACHE);
  const sizes = new Map();
  for (const req of await media.keys()) {
    const p = new URL(req.url).pathname;
    const r = await media.match(req);
    if (r) sizes.set(p, await responseBytes(r));
  }
  return sizes;
}

// Cache media sizes in memory to avoid rereading audio while checking the budget.
let sizeIndex = null;

async function indexSizes() {
  if (!sizeIndex) sizeIndex = await mediaUsage();
  return sizeIndex;
}

async function budgetBytes(meta, used) {
  if (testBudget !== null && isLocal()) return testBudget;
  let budget = meta.heavy ? BUDGET_HEAVY : BUDGET_NORMAL;
  try {
    if (self.navigator && navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est && est.quota) {
        const free = Math.max(0, est.quota - (est.usage || 0));
        const available = Math.floor((used || 0) + free * 0.25);
        budget = Math.min(budget, available, Math.floor(est.quota * 0.5));
      }
    }
  } catch (e) {}
  return budget;
}

let evictionQueue = Promise.resolve();
function evict(incoming, extraProtected) {
  const run = evictionQueue.then(() => doEvict(incoming || 0, extraProtected || []));
  evictionQueue = run.catch(() => {});
  return run;
}

async function doEvict(incoming, extraProtected) {
  const manifest = await booksManifest();
  const media = await caches.open(MEDIA_CACHE);
  const meta = await readMeta();
  const index = await indexSizes();
  let used = 0;
  for (const n of index.values()) used += n;
  const budget = await budgetBytes(meta, used);
  if (used + incoming <= budget) return true;

  const heavy = meta.heavyAhead || {};
  const protectedSet = new Set([...(meta.planMedia || []), ...(heavy.media || []), ...extraProtected]);
  const candidates = Object.entries(meta.books || {})
    .filter(([slug]) => slug !== meta.current)
    .sort((a, b) => (a[1].lastUsed || 0) - (b[1].lastUsed || 0));

  const pages = await caches.open(pagesName(await version()));
  for (const [slug, entry] of candidates) {
    if (used + incoming <= budget) break;
    const book = manifest.books[slug];
    if (!book) continue;
    // A more recent book may share a file with this one.
    const shared = new Set(protectedSet);
    for (const [other, oe] of candidates) {
      if (other !== slug && oe.status !== "removed" && (oe.lastUsed || 0) > (entry.lastUsed || 0)) {
        const ob = manifest.books[other];
        if (ob) ob.art.concat(ob.audio).forEach((u) => shared.add(u));
      }
    }
    if (meta.current && manifest.books[meta.current]) {
      const cb = manifest.books[meta.current];
      if (meta.books[meta.current] && meta.books[meta.current].status !== "removed") cb.art.concat(cb.audio).forEach((u) => shared.add(u));
    }
    let removed = false;
    for (const u of book.art.concat(book.audio)) {
      if (shared.has(u) || !index.has(u)) continue;
      await media.delete(u);
      used -= index.get(u) || 0;
      index.delete(u);
      removed = true;
    }
    if (removed || entry.status !== "removed") {
      const keepPages = new Set([...(meta.planPages || []), ...(heavy.pages || [])]);
      for (const u of book.pages.concat(book.scenes)) {
        if (!keepPages.has(u)) await pages.delete(u);
      }
      await updateMeta((m) => {
        if (m.books[slug]) { m.books[slug].status = "removed"; m.books[slug].bytes = 0; }
        return m;
      });
    }
  }
  return used + incoming <= budget;
}

async function saveMedia(urls, hint, protect) {
  const media = await caches.open(MEDIA_CACHE);
  const index = await indexSizes();
  let ok = true;
  const manifest = await booksManifest();
  const gen = generation;
  for (const u of urls) {
    if (gen !== generation) return false;
    if (index.has(u)) continue;
    if (!(await mediaAllowed(hint))) { ok = false; break; }
    const sizes = manifest.sizes || {};
    const expected = sizes[u] || 0;
    const room = await evict(expected, protect || []);
    if (!room) { ok = false; continue; }
    if (await storeMedia(media, u)) {
      const r = await media.match(u);
      index.set(u, r ? await responseBytes(r) : expected);
    } else ok = false;
  }
  return ok;
}

async function savePages(urls) {
  const pages = await caches.open(pagesName(await version()));
  const gen = generation;
  let ok = true;
  await pool([...new Set(urls)], 4, async (u) => {
    if (gen !== generation) { ok = false; return; }
    if (!(await fetchInto(pages, u))) ok = false;
  });
  return ok;
}

let generation = 0;
let jobs = Promise.resolve();
const queued = new Set();
function enqueue(key, fn) {
  // Serialize downloads so books do not compete for storage or evict each other mid-save.
  const gen = generation;
  const run = jobs.then(async () => {
    queued.delete(key);
    if (gen !== generation) return;
    await fn();
  });
  jobs = run.catch(async () => { await notify().catch(() => {}); });
  return run;
}

async function saveBook(slug, hint) {
  const manifest = await booksManifest();
  const book = manifest.books[slug];
  if (!book) return;
  const gen = generation;
  const v = await version();
  let meta = await updateMeta((m) => {
    m.books = m.books || {};
    const prev = m.books[slug] || {};
    m.paused = false;
    m.books[slug] = { ...prev, name: book.name, lastUsed: Date.now(), status: prev.status === "saved" ? "saved" : "saving" };
    m.current = slug;
    return m;
  });
  const allowMedia = await mediaAllowed(hint);
  if (meta.books[slug].status === "saved" && meta.books[slug].version === v) {
    await notify();
    return;
  }
  const pagesDone = await savePages(book.pages.concat(book.scenes));
  if (gen !== generation) return;
  let mediaDone = true;
  if (allowMedia) mediaDone = await saveMedia(book.art.concat(book.audio), hint);
  else mediaDone = book.art.length + book.audio.length === 0;
  if (gen !== generation) return;
  const index = await indexSizes();
  let bytes = 0;
  for (const u of book.art.concat(book.audio)) bytes += index.get(u) || 0;
  await updateMeta((m) => {
    const entry = m.books[slug] || {};
    m.books[slug] = { ...entry, bytes, status: pagesDone && mediaDone ? "saved" : allowMedia ? "partial" : "text", art: book.art.length, audio: book.audio.length, savedAt: Date.now(), version: v };
    return m;
  });
  await evict(0);
  await notify();
}

function selection(manifest, chapters) {
  const out = { pages: [], media: [] };
  const pages = new Set(), media = new Set();
  for (const item of chapters || []) {
    const b = manifest.books[item.slug];
    if (!b) continue;
    const c = b.byChapter && b.byChapter[item.chapter];
    if (!c) continue;
    c.pages.concat(c.scenes).forEach((u) => pages.add(u));
    if (item.sceneId) {
      pages.add("/scene/" + item.sceneId);
    }
    c.art.concat(c.audio).forEach((u) => media.add(u));
  }
  out.pages = [...pages];
  out.media = [...media];
  return out;
}

async function cleanupUnused() {
  const manifest = await booksManifest();
  const meta = await readMeta();
  const keep = new Set([...(meta.planMedia || []), ...((meta.heavyAhead && meta.heavyAhead.media) || [])]);
  const keepPages = new Set([...(meta.planPages || []), ...((meta.heavyAhead && meta.heavyAhead.pages) || [])]);
  for (const [slug, e] of Object.entries(meta.books || {})) {
    if (e.status === "removed") continue;
    const b = manifest.books[slug];
    if (!b) continue;
    b.art.concat(b.audio).forEach((u) => keep.add(u));
    b.pages.concat(b.scenes).forEach((u) => keepPages.add(u));
  }
  const media = await caches.open(MEDIA_CACHE);
  const index = await indexSizes();
  for (const u of [...index.keys()]) {
    if (!keep.has(u)) {
      await media.delete(u);
      index.delete(u);
    }
  }
  return keepPages;
}

async function savePlan(payload, hint) {
  const manifest = await booksManifest();
  const v = await version();
  const chapters = payload.chapters || [];
  const selected = selection(manifest, chapters);
  const slugs = [...new Set(chapters.map((c) => c.slug))].filter((s) => manifest.books[s]);
  const signature = JSON.stringify(chapters);
  let meta = await readMeta();
  if (meta.paused) return;
  const allowed = await mediaAllowed(hint);
  if (meta.plan && meta.plan.signature === signature && meta.plan.version === v && (meta.plan.complete || !allowed)) return;
  await updateMeta((m) => {
    m.planBooks = slugs;
    m.planPages = selected.pages;
    m.planMedia = selected.media;
    m.plan = { signature, version: v, complete: false, days: payload.days || 0, chapters: chapters.length };
    return m;
  });
  await cleanupUnused();
  const gen = generation;
  const pagesDone = await savePages(selected.pages);
  if (gen !== generation) return;
  const mediaDone = allowed ? await saveMedia(selected.media, hint) : selected.media.length === 0;
  if (gen !== generation) return;
  await updateMeta((m) => {
    m.plan = { ...(m.plan || {}), complete: pagesDone && mediaDone, savedAt: Date.now() };
    return m;
  });
  await notify();
}

// Heavy readers also get the start of the next book, even without a reading plan.
async function saveHeavyAhead(slug, hint) {
  let meta = await readMeta();
  if (!meta.heavy || meta.paused) return;
  const manifest = await booksManifest();
  const order = manifest.order || Object.keys(manifest.books);
  const i = order.indexOf(slug);
  if (i < 0) return;
  const chapters = [];
  let current = manifest.books[slug];
  const start = Math.min(current.chapters, Math.max(1, Number(meta.heavyChapter || 1)));
  for (let c = start; c <= Math.min(current.chapters, start + 2); c++) chapters.push({ slug, chapter: c });
  if (i + 1 < order.length) {
    const next = order[i + 1];
    for (let c = 1; c <= Math.min(3, manifest.books[next].chapters); c++) chapters.push({ slug: next, chapter: c });
  }
  const selected = selection(manifest, chapters);
  if (i + 1 < order.length) selected.pages.unshift("/book/" + order[i + 1]);
  const v = await version();
  const signature = JSON.stringify(chapters);
  const allowed = await mediaAllowed(hint);
  if (meta.heavyAhead && meta.heavyAhead.signature === signature && meta.heavyAhead.version === v && (meta.heavyAhead.complete || !allowed)) return;
  await updateMeta((m) => {
    m.heavyAhead = { signature, version: v, pages: selected.pages, media: selected.media, complete: false, nextBook: i + 1 < order.length ? order[i + 1] : null };
    return m;
  });
  await cleanupUnused();
  const gen = generation;
  const p = await savePages(selected.pages);
  if (gen !== generation) return;
  const md = allowed ? await saveMedia(selected.media, hint) : selected.media.length === 0;
  if (gen !== generation) return;
  await updateMeta((m) => { if (m.heavyAhead) m.heavyAhead.complete = p && md; return m; });
  await notify();
}

async function refreshSaved() {
  const manifest = await booksManifest();
  const meta = await readMeta();
  if (meta.paused) return;
  const v = await version();
  // Only refresh in the background on unrestricted connections; otherwise text remains available offline.
  if (!(await mediaAllowed(null))) return;
  for (const [slug, entry] of Object.entries(meta.books || {})) {
    if (entry.status === "removed" || entry.version === v) continue;
    const b = manifest.books[slug];
    if (!b) continue;
    const ok = await savePages(b.pages.concat(b.scenes));
    if (ok && entry.status === "saved") {
      await updateMeta((m) => { if (m.books[slug]) m.books[slug].version = v; return m; });
    }
  }
}

async function notify() {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const c of clients) c.postMessage({ type: "emmaus-offline-changed" });
}

async function status() {
  const meta = await readMeta();
  let estimate = null;
  try { if (navigator.storage && navigator.storage.estimate) estimate = await navigator.storage.estimate(); } catch (e) {}
  let persisted = null;
  try { if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted(); } catch (e) {}
  const index = await indexSizes();
  let mediaBytes = 0;
  for (const n of index.values()) mediaBytes += n;
  const manifest = await booksManifest();
  const names = {};
  for (const s of meta.planBooks || []) if (manifest.books[s]) names[s] = manifest.books[s].name;
  return { ...meta, estimate, persisted, version: await version(), mediaBytes, budget: await budgetBytes(meta, mediaBytes), bookNames: names };
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  const reply = (msg) => { if (event.ports && event.ports[0]) event.ports[0].postMessage(msg); };
  const hint = data.connection || null;
  if (data.type === "SAVE_BOOK") {
    const key = "book:" + data.slug;
    if (queued.has(key)) return;
    queued.add(key);
    event.waitUntil(enqueue(key, () => saveBook(data.slug, hint)));
  } else if (data.type === "PLAN_AHEAD") {
    const key = "plan:" + JSON.stringify(data.chapters || []);
    if (queued.has(key)) return;
    queued.add(key);
    event.waitUntil(enqueue(key, () => savePlan(data, hint)));
  } else if (data.type === "HEAVY_AHEAD") {
    event.waitUntil(enqueue("heavy:" + data.slug, async () => {
      await updateMeta((m) => { m.heavyChapter = data.chapter || 1; return m; });
      await saveHeavyAhead(data.slug, hint);
    }));
  } else if (data.type === "REFRESH") {
    if (queued.has("refresh")) return;
    queued.add("refresh");
    event.waitUntil(enqueue("refresh", refreshSaved));
  } else if (data.type === "VIEW") {
    event.waitUntil(updateMeta((m) => { m.views = (m.views || 0) + 1; if (m.views >= HEAVY_VIEWS) m.heavy = true; return m; }));
  } else if (data.type === "STATUS") {
    event.waitUntil(status().then(reply));
  } else if (data.type === "SET_METERED_OPT_IN") {
    event.waitUntil(updateMeta((m) => {
      m.meteredOptIn = !!data.value;
      if (m.meteredOptIn) {
        m.paused = false;
        if (m.plan) m.plan.complete = false;
      }
      return m;
    }).then(async (m) => {
      reply(await status());
      await notify();
      return m;
    }));
  } else if (data.type === "REMOVE_DOWNLOADS") {
    generation++;
    sizeIndex = null;
    event.waitUntil((async () => {
      await jobs.catch(() => {});
      await caches.delete(MEDIA_CACHE);
      sizeIndex = new Map();
      const v = await version();
      await caches.delete(pagesName(v));
      await updateMeta((m) => {
        m.books = {}; m.planBooks = []; m.planPages = []; m.planMedia = [];
        m.plan = {}; m.heavyAhead = null; m.current = null; m.paused = true;
        return m;
      });
      await notify();
      reply(await status());
    })());
  } else if (data.type === "TEST_BUDGET" && isLocal()) {
    testBudget = data.bytes;
    event.waitUntil(evict(0).then(status).then(reply));
  } else if (data.type === "PERSIST_ASKED") {
    event.waitUntil(updateMeta((m) => { m.persistedAsked = true; return m; }));
  }
});
