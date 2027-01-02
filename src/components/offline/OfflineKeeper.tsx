"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { readReadingPlan, resolveTodayReading } from "@/lib/readingPlans/progress";
import { getReadingDay } from "@/lib/readingPlans/catalog";
import { bookSlug } from "@/lib/readingPlans/catalog";

type ConnectionHint = { saveData?: boolean; effectiveType?: string };

function connectionHint(): ConnectionHint {
  const c = (navigator as Navigator & { connection?: ConnectionHint }).connection;
  return c ? { saveData: !!c.saveData, effectiveType: c.effectiveType } : {};
}

function send(message: Record<string, unknown>) {
  const sw = navigator.serviceWorker?.controller;
  if (sw) sw.postMessage(message);
}

let manifestPromise: Promise<{ books: Record<string, { name: string; pages: string[]; scenes: string[]; sceneIds: string[] }>; sceneBook: Record<string, string> }> | null = null;
function manifest() {
  if (!manifestPromise) manifestPromise = fetch("/offline/books.json").then((r) => r.json());
  return manifestPromise;
}

function slugForPath(pathname: string, sceneBook: Record<string, string>): string | null {
  let m = /^\/book\/([a-z0-9-]+)(?:\/\d+)?\/?$/.exec(pathname);
  if (m) return m[1];
  m = /^\/read\/([a-z0-9-]+)/.exec(pathname);
  if (m) return m[1];
  m = /^\/scene\/([^/]+)/.exec(pathname);
  if (m) return sceneBook[decodeURIComponent(m[1])] ?? null;
  m = /^\/quizzes?\/([a-z0-9-]+)/.exec(pathname);
  if (m) return m[1];
  return null;
}

async function planAhead() {
  try {
    const state = readReadingPlan();
    if (state.path !== "plan") return;
    const today = resolveTodayReading(state);
    if (!today.plan || !today.dayNumber) return;
    const status = await new Promise<{ heavy?: boolean } | null>((resolve) => {
      const sw = navigator.serviceWorker.controller;
      if (!sw) return resolve(null);
      const ch = new MessageChannel();
      ch.port1.onmessage = (e) => resolve(e.data);
      sw.postMessage({ type: "STATUS" }, [ch.port2]);
      window.setTimeout(() => resolve(null), 3000);
    });
    const heavy = !!status?.heavy;
    const daysAhead = heavy ? 7 : 3;
    const m = await manifest();
    const books = new Set<string>();
    const pages = new Set<string>();
    for (let d = today.dayNumber; d <= today.dayNumber + daysAhead; d++) {
      const day = getReadingDay(today.plan, d);
      if (!day) break;
      const passages = [...day.passages, ...(day.side ? [day.side] : [])];
      for (const p of passages) {
        const slug = bookSlug(p.book) === "psalm" ? "psalms" : bookSlug(p.book);
        const b = m.books[slug];
        if (!b) continue;
        books.add(slug);
        pages.add(`/book/${slug}/${p.chapter}`);
        if (p.sceneId) pages.add(`/scene/${p.sceneId}`);
      }
    }
    send({ type: "PLAN_AHEAD", books: [...books], pages: [...pages], connection: connectionHint() });
  } catch {
    /* Plan prefetch is best effort. */
  }
}

/** Registers the offline service worker and quietly saves the opened book, plan-ahead days and usage. */
export function OfflineKeeper() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    let cancelled = false;
    const run = async () => {
      try {
        await navigator.serviceWorker.ready;
        if (cancelled) return;
        send({ type: "VIEW" });
        const m = await manifest();
        const slug = slugForPath(pathname || "/", m.sceneBook);
        if (slug && m.books[slug]) {
          send({ type: "SAVE_BOOK", slug, connection: connectionHint() });
          // Ask once, politely, after the reader has opened a book.
          try {
            if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
              await navigator.storage.persist();
            }
          } catch {}
        }
        await planAhead();
      } catch {}
    };
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (idle) idle(() => void run(), { timeout: 4000 });
    else window.setTimeout(() => void run(), 1500);
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
