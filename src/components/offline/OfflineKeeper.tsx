"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { readReadingPlan, resolveTodayReading, READING_PLAN_EVENT } from "@/lib/readingPlans/progress";
import { getReadingDay, bookSlug } from "@/lib/readingPlans/catalog";
import { askOffline, offlineWorker } from "@/components/offline/offlineClient";

type ConnectionHint = { saveData?: boolean; effectiveType?: string; type?: string };

function connectionHint(): ConnectionHint {
  const c = (navigator as Navigator & { connection?: ConnectionHint }).connection;
  return c ? { saveData: !!c.saveData, effectiveType: c.effectiveType, type: c.type } : {};
}

type Manifest = {
  books: Record<string, { name: string }>;
  sceneBook: Record<string, string>;
  scenes?: Record<string, { slug: string; chapter: number }>;
};
let manifestPromise: Promise<Manifest> | null = null;
function manifest() {
  if (!manifestPromise) {
    manifestPromise = fetch("/offline/books.json").then((r) => r.json()).catch((e) => {
      manifestPromise = null;
      throw e;
    });
  }
  return manifestPromise;
}

function locationBook(pathname: string, m: Manifest): { slug: string; chapter?: number } | null {
  let match = /^\/(?:book|read)\/([a-z0-9-]+)(?:\/(\d+))?\/?$/.exec(pathname);
  if (match) return { slug: match[1] === "psalm" ? "psalms" : match[1], chapter: match[2] ? Number(match[2]) : undefined };
  match = /^\/scene\/([^/]+)/.exec(pathname);
  if (match) {
    let id = match[1];
    try { id = decodeURIComponent(id); } catch { /* keep original */ }
    const slug = m.sceneBook[id];
    return slug ? { slug, chapter: m.scenes?.[id]?.chapter } : null;
  }
  return null;
}

async function checkForUpdate() {
  if (!navigator.onLine) {
    const existing = await navigator.serviceWorker.getRegistration("/");
    if (!existing) await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    return;
  }
  try {
    const r = await fetch("/offline/precache.json", { cache: "no-store" });
    if (!r.ok) throw new Error("No offline manifest");
    const pre = (await r.json()) as { version: string };
    const url = "/sw.js?v=" + encodeURIComponent(pre.version);
    const existing = await navigator.serviceWorker.getRegistration("/");
    const current = existing?.active || existing?.installing || existing?.waiting;
    if (existing && current && new URL(current.scriptURL).search === new URL(url, location.origin).search) {
      await existing.update();
    } else {
      await navigator.serviceWorker.register(url, { scope: "/", updateViaCache: "none" });
    }
  } catch {
    const existing = await navigator.serviceWorker.getRegistration("/");
    if (!existing) await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }
}

async function planAhead(sw: ServiceWorker, paused: boolean, heavy: boolean) {
  if (paused) return;
  const state = readReadingPlan();
  const connection = connectionHint();
  if (state.path !== "plan") {
    sw.postMessage({ type: "PLAN_AHEAD", chapters: [], days: 0, connection });
    return;
  }
  const today = resolveTodayReading(state);
  if (!today.plan || !today.dayNumber) {
    sw.postMessage({ type: "PLAN_AHEAD", chapters: [], days: 0, connection });
    return;
  }
  const daysAhead = heavy ? 7 : 3;
  const m = await manifest();
  const chapters: { slug: string; chapter: number; sceneId?: string }[] = [];
  let days = 0;
  for (let d = today.dayNumber; d <= today.dayNumber + daysAhead; d++) {
    const day = getReadingDay(today.plan, d);
    if (!day) break;
    days++;
    for (const p of [...day.passages, ...(day.side ? [day.side] : [])]) {
      const raw = bookSlug(p.book);
      const slug = raw === "psalm" ? "psalms" : raw;
      if (m.books[slug]) chapters.push({ slug, chapter: p.chapter, ...(p.sceneId ? { sceneId: p.sceneId } : {}) });
    }
  }
  sw.postMessage({ type: "PLAN_AHEAD", chapters, days, connection });
}

/** Registers the offline service worker and quietly saves the opened book, plan-ahead days and usage. */
export function OfflineKeeper() {
  const pathname = usePathname();
  const [planChange, setPlanChange] = useState(0);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    void checkForUpdate().catch(() => {});
    const online = () => void checkForUpdate().catch(() => {});
    const visible = () => {
      if (document.visibilityState === "visible") void checkForUpdate().catch(() => {});
    };
    const plan = () => setPlanChange((n) => n + 1);
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener(READING_PLAN_EVENT, plan);
    return () => {
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener(READING_PLAN_EVENT, plan);
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    let cancelled = false;
    const run = async () => {
      try {
        const sw = await offlineWorker();
        if (!sw || cancelled) return;
        sw.postMessage({ type: "VIEW" });
        if (!navigator.onLine) return;
        const m = await manifest();
        const loc = locationBook(pathname || "/", m);
        if (loc && m.books[loc.slug]) {
          sw.postMessage({ type: "SAVE_BOOK", slug: loc.slug, connection: connectionHint() });
        }
        const status = await askOffline<{ heavy?: boolean; paused?: boolean; persistedAsked?: boolean; books?: Record<string, unknown> }>({ type: "STATUS" });
        // Ask once, quietly, after the reader has opened a book.
        if (loc && m.books[loc.slug] && status && !status.persistedAsked) {
          sw.postMessage({ type: "PERSIST_ASKED" });
          try {
            if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
          } catch { /* storage persistence is optional */ }
        }
        sw.postMessage({ type: "REFRESH" });
        const paused = !!status?.paused && !(loc && m.books[loc.slug]);
        await planAhead(sw, paused, !!status?.heavy);
        if (!paused && status?.heavy && loc && m.books[loc.slug]) {
          sw.postMessage({ type: "HEAVY_AHEAD", slug: loc.slug, chapter: loc.chapter || 1, connection: connectionHint() });
        }
      } catch { /* offline saving is best effort */ }
    };
    const timer = window.setTimeout(() => void run(), 800);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pathname, planChange]);

  return null;
}
