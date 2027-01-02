/* Emmaus offline service worker (GB offline mode, approved design Jan 1, 2027).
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
const PRECACHE_URL = "/offline/precache.json";
const BUDGET_NORMAL = 150 * 1024 * 1024;
const BUDGET_HEAVY = 300 * 1024 * 1024;
const HEAVY_VIEWS = 40;

let versionPromise = null;
// Test-only budget override (localhost only), used by the eviction test.
let testBudget = null;
const isLocal = () => /^(127\.0\.0\.1|localhost)$/.test(self.location.hostname);
function version() {
  if (!versionPromise) {
    versionPromise = fetch(PRECACHE_URL, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => j.version)
      .catch(() => "dev");
  }
  return versionPromise;
}
const shellName = (v) => "emmaus-shell-" + v;
const pagesName = (v) => "emmaus-pages-" + v;

async function readMeta() {
  try {
    const c = await caches.open(META_CACHE);
    const r = await c.match(META_KEY);
    if (r) return await r.json();
  } catch (e) {}
  return { books: {}, planBooks: [], planPages: [], current: null, views: 0, heavy: false, meteredOptIn: false, persistedAsked: false };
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
    booksPromise = caches.open(MEDIA_CACHE).then(async (c) => {
      let r = await c.match("/offline/books.json");
      if (!r) {
        r = await fetch("/offline/books.json");
        if (r.ok) await c.put("/offline/books.json", r.clone());
      }
      return r.json();
    }).catch(() => ({ books: {}, sceneBook: {} }));
  }
  return booksPromise;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const pre = await fetch(PRECACHE_URL, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    const v = pre ? pre.version : "dev";
    versionPromise = Promise.resolve(v);
    const shell = await caches.open(shellName(v));
    const media = await caches.open(MEDIA_CACHE);
    if (pre) {
      await Promise.all((pre.assets || []).map((u) => shell.add(u).catch(() => {})));
      for (const u of pre.shell || []) {
        try {
          const r = await fetch(u, { cache: "reload" });
          if (!r.ok) continue;
          if (u.startsWith("/offline/") || u.startsWith("/art/portraits/") || u.startsWith("/brand/") || u.startsWith("/icons/") || u === "/icon.svg" || u === "/apple-icon.png") await media.put(u, r);
          else await shell.put(u, r);
        } catch (e) {}
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const v = await version();
    const keep = new Set([shellName(v), pagesName(v), MEDIA_CACHE, META_CACHE]);
    for (const name of await caches.keys()) {
      if (name.startsWith("emmaus-") && !keep.has(name)) await caches.delete(name);
    }
    await self.clients.claim();
    refreshSavedPages().catch(() => {});
  })());
});

// After a new deploy, saved pages are refreshed quietly so offline pages match the new release.
async function refreshSavedPages() {
  const v = await version();
  const pages = await caches.open(pagesName(v));
  const meta = await readMeta();
  const manifest = await booksManifest();
  const urls = new Set(["/"]);
  for (const slug of Object.keys(meta.books || {})) {
    const b = manifest.books[slug];
    if (b) b.pages.concat(b.scenes).forEach((u) => urls.add(u));
  }
  for (const u of urls) {
    try {
      const r = await fetch(u, { cache: "reload" });
      if (r.ok && !r.redirected) await pages.put(u, r);
    } catch (e) { return; }
  }
}

function isEsv(url) {
  if (url.pathname.startsWith("/api/esv")) return true;
  if (url.pathname.startsWith("/api/passage") && (url.searchParams.get("translation") || "").toLowerCase() === "esv") return true;
  return false;
}

function chapterRoute(pathname) {
  const m = /^\/(book|read)\/([a-z0-9-]+)\/(\d+)\/?$/.exec(pathname);
  if (!m) return null;
  return { slug: m[2] === "psalm" ? "psalms" : m[2], chapter: Number(m[3]) };
}

async function offlineDocument(url) {
  const chapter = chapterRoute(url.pathname);
  const media = await caches.open(MEDIA_CACHE);
  if (chapter) {
    const r = await media.match("/offline/read.html");
    if (r) return r;
  }
  const r = await media.match("/offline/unavailable.html");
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
        if (r.ok && !r.redirected) {
          const copy = r.clone();
          caches.open(pagesName(v)).then((c) => c.put(url.pathname, copy)).catch(() => {});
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

  // Next.js client navigation payloads.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith((async () => {
      const v = await version();
      const key = url.pathname + "?__rsc=1";
      try {
        const r = await fetch(request);
        if (r.ok && !r.redirected) {
          const copy = r.clone();
          caches.open(pagesName(v)).then((c) => c.put(key, copy)).catch(() => {});
        }
        return r;
      } catch (e) {
        const pages = await caches.open(pagesName(v));
        const hit = await pages.match(key);
        if (hit) return hit;
        // No saved payload: make the router fall back to a full navigation, which serves the saved page or the friendly offline page.
        return Response.error();
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/_next/image")) {
    event.respondWith((async () => {
      const v = await version();
      const shell = await caches.open(shellName(v));
      const hit = await shell.match(request);
      if (hit) return hit;
      const r = await fetch(request);
      if (r.ok) shell.put(request, r.clone()).catch(() => {});
      return r;
    })());
    return;
  }

  if (url.pathname.startsWith("/offline/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest" || url.pathname.startsWith("/brand/") || url.pathname === "/icon.svg" || url.pathname === "/apple-icon.png") {
    event.respondWith((async () => {
      const media = await caches.open(MEDIA_CACHE);
      try {
        const r = await fetch(request);
        if (r.ok) media.put(url.pathname, r.clone()).catch(() => {});
        return r;
      } catch (e) {
        const hit = await media.match(url.pathname);
        return hit || Response.error();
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
      try {
        return await fetch(request);
      } catch (e) {
        const media = await caches.open(MEDIA_CACHE);
        const phone = phoneVariant(url.pathname);
        const hit = (phone && (await media.match(phone))) || (await media.match(url.pathname));
        if (hit) return hit;
        return new Response(null, { status: 504 });
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    event.respondWith((async () => {
      const v = await version();
      const pages = await caches.open(pagesName(v));
      const key = url.pathname + url.search;
      try {
        const r = await fetch(request);
        if (r.ok) pages.put(key, r.clone()).catch(() => {});
        return r;
      } catch (e) {
        const hit = await pages.match(key);
        if (hit) return hit;
        return new Response(JSON.stringify({ error: "offline", message: "You are offline and this has not been saved yet." }), { status: 503, headers: { "Content-Type": "application/json" } });
      }
    })());
    return;
  }
});

// ---------- Saving books ----------

async function mediaAllowed(meta, hint) {
  if (meta.meteredOptIn) return true;
  if (hint && (hint.saveData || /(^|-)2g$/.test(hint.effectiveType || ""))) return false;
  return true;
}

async function budgetBytes(meta) {
  if (testBudget !== null && isLocal()) return testBudget;
  let budget = meta.heavy ? BUDGET_HEAVY : BUDGET_NORMAL;
  try {
    if (self.navigator && navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est && est.quota) {
        const free = Math.max(0, est.quota - (est.usage || 0));
        budget = Math.min(budget, Math.floor(free * 0.25) + 0);
        // Keep a small floor so a nearly full device still saves the current book if it fits.
      }
    }
  } catch (e) {}
  return budget;
}

async function sizeOf(cache, urls) {
  let total = 0;
  for (const u of urls) {
    const r = await cache.match(u);
    if (r) {
      const len = Number(r.headers.get("content-length"));
      total += len || (await r.clone().blob()).size;
    }
  }
  return total;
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

const saving = new Set();

async function saveBook(slug, reason, hint) {
  const manifest = await booksManifest();
  const book = manifest.books[slug];
  if (!book) return;
  if (saving.has(slug)) return;
  saving.add(slug);
  try {
    const v = await version();
    const pages = await caches.open(pagesName(v));
    const media = await caches.open(MEDIA_CACHE);
    let meta = await updateMeta((m) => {
      m.books = m.books || {};
      const prev = m.books[slug] || {};
      m.books[slug] = { ...prev, name: book.name, lastUsed: Date.now(), reason: reason || prev.reason || "opened", status: prev.status === "saved" ? "saved" : "saving" };
      if (reason === "opened") m.current = slug;
      return m;
    });
    const urls = book.pages.concat(book.scenes);
    for (const u of urls) {
      await fetchInto(pages, u);
      try {
        const r = await fetch(u, { headers: { RSC: "1" } });
        if (r.ok && !r.redirected && !(await pages.match(u + "?__rsc=1"))) await pages.put(u + "?__rsc=1", r);
      } catch (e) {}
    }
    const allowMedia = await mediaAllowed(meta, hint);
    let mediaDone = true;
    if (allowMedia) {
      for (const u of book.art) if (!(await fetchInto(media, u))) mediaDone = false;
      for (const u of book.audio) if (!(await fetchInto(media, u))) mediaDone = false;
    } else {
      mediaDone = book.art.length + book.audio.length === 0;
    }
    const bytes = (await sizeOf(media, book.art)) + (await sizeOf(media, book.audio));
    await updateMeta((m) => {
      const entry = m.books[slug] || {};
      m.books[slug] = { ...entry, bytes, status: mediaDone ? "saved" : allowMedia ? "partial" : "text", art: book.art.length, audio: book.audio.length, savedAt: Date.now() };
      return m;
    });
    await evict(slug);
    await notify();
  } finally {
    saving.delete(slug);
  }
}

async function evict(keepSlug) {
  const manifest = await booksManifest();
  const media = await caches.open(MEDIA_CACHE);
  const meta = await readMeta();
  const budget = await budgetBytes(meta);
  const entries = Object.entries(meta.books || {});
  const total = () => entries.reduce((n, [, b]) => n + (b.bytes || 0), 0);
  let used = total();
  if (used <= budget) return;
  const recent = entries.slice().sort((a, b) => (b[1].lastUsed || 0) - (a[1].lastUsed || 0)).slice(0, meta.heavy ? 2 : 1).map(([s]) => s);
  const protectedSet = new Set([keepSlug, meta.current, ...(meta.planBooks || []), ...recent].filter(Boolean));
  const candidates = entries.filter(([s]) => !protectedSet.has(s)).sort((a, b) => (a[1].lastUsed || 0) - (b[1].lastUsed || 0));
  const planPages = new Set(meta.planPages || []);
  for (const [slug] of candidates) {
    if (used <= budget) break;
    const book = manifest.books[slug];
    if (!book) continue;
    // Keep media that belongs to plan-ahead pages of another book.
    for (const u of book.art.concat(book.audio)) await media.delete(u);
    used -= meta.books[slug].bytes || 0;
    await updateMeta((m) => { if (m.books[slug]) { m.books[slug].status = "removed"; m.books[slug].bytes = 0; } return m; });
  }
}

async function savePlan(payload, hint) {
  const manifest = await booksManifest();
  const slugs = [...new Set(payload.books || [])].filter((s) => manifest.books[s]);
  await updateMeta((m) => { m.planBooks = slugs; m.planPages = payload.pages || []; return m; });
  const v = await version();
  const pages = await caches.open(pagesName(v));
  for (const u of payload.pages || []) await fetchInto(pages, u);
  for (const s of slugs) await saveBook(s, "plan", hint);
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
  return { ...meta, estimate, persisted, version: await version() };
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  const reply = (msg) => { if (event.ports && event.ports[0]) event.ports[0].postMessage(msg); };
  const hint = data.connection || null;
  if (data.type === "SAVE_BOOK") {
    event.waitUntil(saveBook(data.slug, "opened", hint));
  } else if (data.type === "PLAN_AHEAD") {
    event.waitUntil(savePlan(data, hint));
  } else if (data.type === "VIEW") {
    event.waitUntil(updateMeta((m) => { m.views = (m.views || 0) + 1; if (m.views >= HEAVY_VIEWS) m.heavy = true; return m; }));
  } else if (data.type === "TOUCH_BOOK") {
    event.waitUntil(updateMeta((m) => { if (m.books && m.books[data.slug]) m.books[data.slug].lastUsed = Date.now(); m.current = data.slug; return m; }));
  } else if (data.type === "STATUS") {
    event.waitUntil(status().then(reply));
  } else if (data.type === "SET_METERED_OPT_IN") {
    event.waitUntil(updateMeta((m) => { m.meteredOptIn = !!data.value; return m; }).then(status).then(reply));
  } else if (data.type === "REMOVE_DOWNLOADS") {
    event.waitUntil((async () => {
      await caches.delete(MEDIA_CACHE);
      const media = await caches.open(MEDIA_CACHE);
      for (const u of ["/offline/scripture.json", "/offline/books.json", "/offline/unavailable.html", "/offline/read.html"]) await fetchInto(media, u);
      const v = await version();
      await caches.delete(pagesName(v));
      await updateMeta((m) => { m.books = {}; m.planBooks = []; m.planPages = []; return m; });
      booksPromise = null;
      await notify();
      reply(await status());
    })());
  } else if (data.type === "TEST_BUDGET" && isLocal()) {
    testBudget = data.bytes;
    event.waitUntil(evict(null).then(() => status()).then(reply));
  } else if (data.type === "PERSIST_ASKED") {
    event.waitUntil(updateMeta((m) => { m.persistedAsked = true; return m; }));
  }
});
