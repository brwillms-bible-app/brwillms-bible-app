"use client";

import { useEffect } from "react";
import { bookSlugForSceneId } from "@/lib/activeBook";
import { writeLastPosition, writeLastScene } from "@/lib/continueProgress";
import { chapterHrefForScene } from "@/lib/resumeChapter";
import { recordRecentBook } from "@/lib/recentBooks";

function verseFromHash(): number | undefined {
  const match = /^#v(\d+)$/.exec(window.location.hash);
  if (!match) return undefined;
  const verse = Number(match[1]);
  return Number.isInteger(verse) && verse > 0 ? verse : undefined;
}

function scrollToHashVerse() {
  const match = /^#v(\d+)$/.exec(window.location.hash);
  if (!match) return;
  const verse = match[1];
  const el = document.getElementById(`v${verse}`) ?? document.querySelector(`[data-verse="${verse}"]`);
  if (el instanceof HTMLElement) el.scrollIntoView({ block: "start", behavior: "auto" });
}

function visibleOrActiveVerse(): number | undefined {
  const playing = document.querySelector("[data-testid='synced-passage']");
  const active = playing ? Number(playing.getAttribute("data-active-verse")) : NaN;
  if (Number.isInteger(active) && active > 0) return active;

  const nodes = Array.from(document.querySelectorAll<HTMLElement>("li[data-verse], li[id^='v']"));
  if (nodes.length === 0) return undefined;
  const root = nodes[0].closest(".speech-verses");
  const rootBox = root instanceof HTMLElement ? root.getBoundingClientRect() : { top: 0, height: window.innerHeight };
  const target = rootBox.top + Math.min(120, Math.max(32, rootBox.height * 0.2));
  let best: { verse: number; dist: number } | undefined;
  for (const node of nodes) {
    const raw = node.getAttribute("data-verse") || (node.id.startsWith("v") ? node.id.slice(1) : "");
    const verse = Number(raw);
    if (!Number.isInteger(verse) || verse < 1) continue;
    const box = node.getBoundingClientRect();
    if (box.bottom < rootBox.top || box.top > (root instanceof HTMLElement ? rootBox.top + rootBox.height : window.innerHeight)) {
      continue;
    }
    const dist = Math.abs(box.top - target);
    if (!best || dist < best.dist) best = { verse, dist };
  }
  return best?.verse;
}

/** Records the open scene or chapter, and the verse in view, in pba.lastScene.v1 so home and relaunch can Continue there. */
export function RecordLastScene({
  sceneId,
  bookSlug,
  chapter,
  href: hrefProp,
}: {
  sceneId?: string;
  bookSlug?: string;
  chapter?: number;
  href?: string;
}) {
  useEffect(() => {
    const href =
      hrefProp ??
      (sceneId ? `/scene/${sceneId}` : bookSlug && chapter ? `/book/${bookSlug}/${chapter}` : undefined);
    if (!href && !sceneId) return;

    const persist = (verse?: number) => {
      // Resume is chapter-first: a scene the reader is in is saved as its chapter at the verse
      // (the scene id stays for progress and the Continue card), never as the scene page itself.
      const chapter = sceneId && !hrefProp ? chapterHrefForScene(sceneId, verse) : null;
      writeLastPosition({
        sceneId,
        href: chapter ?? (verse ? `${href}#v${verse}` : href),
        verse,
      });
    };

    const initialVerse = verseFromHash();
    if (sceneId) writeLastScene(sceneId);
    persist(initialVerse);
    const bookId = sceneId ? bookSlugForSceneId(sceneId) : bookSlug;
    if (bookId) recordRecentBook(bookId);

    let allowHashScroll = true;
    const scrollHash = () => {
      if (allowHashScroll) scrollToHashVerse();
    };
    scrollHash();
    const later = [0, 200, 800].map((ms) => window.setTimeout(scrollHash, ms));
    const stopHash = window.setTimeout(() => {
      allowHashScroll = false;
    }, 1600);

    let lastVerse = initialVerse;
    let timer: number | undefined;
    const syncVerse = () => {
      const verse = visibleOrActiveVerse() ?? lastVerse;
      if (!verse || verse === lastVerse) return;
      lastVerse = verse;
      persist(verse);
    };
    const onScrollOrChange = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(syncVerse, 400);
    };

    const observer = new IntersectionObserver(onScrollOrChange, { threshold: [0, 0.25, 0.5, 1] });
    const observed = new Set<Element>();
    const watchVerses = () => {
      const nodes = document.querySelectorAll("li[data-verse], li[id^='v']");
      let added = false;
      nodes.forEach((node) => {
        if (observed.has(node)) return;
        observed.add(node);
        observer.observe(node);
        added = true;
      });
      if (added) scrollHash();
    };
    watchVerses();
    const mutation = new MutationObserver((records) => {
      if (records.some((record) => record.type === "childList" && record.addedNodes.length)) watchVerses();
      onScrollOrChange();
    });
    mutation.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-active-verse"],
    });
    window.addEventListener("scroll", onScrollOrChange, { passive: true });
    window.addEventListener("hashchange", scrollToHashVerse);
    const port = document.querySelector(".speech-verses");
    port?.addEventListener("scroll", onScrollOrChange, { passive: true });

    return () => {
      later.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(stopHash);
      if (timer) window.clearTimeout(timer);
      observer.disconnect();
      mutation.disconnect();
      window.removeEventListener("scroll", onScrollOrChange);
      window.removeEventListener("hashchange", scrollToHashVerse);
      port?.removeEventListener("scroll", onScrollOrChange);
    };
  }, [sceneId, bookSlug, chapter]);
  return null;
}
