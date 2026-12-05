"use client";

import { useEffect } from "react";
import { bookSlugForSceneId } from "@/lib/activeBook";
import { readLastScene, writeLastPosition } from "@/lib/continueProgress";
import { carriedVerseForScene } from "@/lib/speech/listenRecovery";
import { chapterHrefForScene } from "@/lib/resumeChapter";
import { recordRecentBook } from "@/lib/recentBooks";
import { containerScrollTopFor, pickVisibleVerse } from "@/lib/speech/readerScroll";
import { scrollParentOf } from "@/lib/speech/readAlongFollow";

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
  if (!(el instanceof HTMLElement)) return;
  // Fixed-viewport chapter reader: the text scrolls inside .reader-scroll and the window must not move
  // (scrollIntoView would also nudge the page on iOS). Place the verse inside that container instead.
  const parent = scrollParentOf(el);
  if (parent !== "window" && parent.classList.contains("reader-scroll")) {
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const top = containerScrollTopFor({
      containerTop: parent.getBoundingClientRect().top,
      containerScrollTop: parent.scrollTop,
      elementTop: el.getBoundingClientRect().top,
      margin,
      max: parent.scrollHeight - parent.clientHeight,
    });
    parent.scrollTo({ top, behavior: "auto" });
    return;
  }
  el.scrollIntoView({ block: "start", behavior: "auto" });
}

function visibleOrActiveVerse(): number | undefined {
  const playing = document.querySelector("[data-testid='synced-passage']");
  const active = playing ? Number(playing.getAttribute("data-active-verse")) : NaN;
  if (Number.isInteger(active) && active > 0) return active;

  const nodes = Array.from(document.querySelectorAll<HTMLElement>("li[data-verse], li[id^='v']"));
  if (nodes.length === 0) return undefined;
  // The box the reader is looking through: the reader's own scroll container (fixed-viewport chapter
  // reader or a scene page's inner scroller), otherwise the window.
  const scroller = scrollParentOf(nodes[0]);
  const box =
    scroller === "window"
      ? { top: 0, bottom: window.innerHeight }
      : { top: scroller.getBoundingClientRect().top, bottom: scroller.getBoundingClientRect().bottom };
  const rows = nodes.map((node) => {
    const raw = node.getAttribute("data-verse") || (node.id.startsWith("v") ? node.id.slice(1) : "");
    const rect = node.getBoundingClientRect();
    return { verse: Number(raw), top: rect.top, bottom: rect.bottom };
  });
  return pickVisibleVerse(rows, box);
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

    // Opening a scene from the chapter reader (the "View the scene" chip) must not forget the verse the reader was
    // on: carry it when it lies inside this scene, instead of resetting to the scene's first verse.
    let carriedVerse: number | undefined;
    if (sceneId && !hrefProp && verseFromHash() === undefined) {
      const prev = readLastScene();
      carriedVerse = carriedVerseForScene({
        previousHref: prev?.href,
        previousVerse: prev?.verse,
        previousAt: prev?.at,
        sceneChapterHref: chapterHrefForScene(sceneId),
        verseInsideScene: (v) => chapterHrefForScene(sceneId, v)?.endsWith(`#v${v}`) === true,
        now: Date.now(),
      });
    }
    const initialVerse = verseFromHash() ?? carriedVerse;
    if (sceneId) writeLastPosition({ sceneId, verse: initialVerse });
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
    const port = document.querySelector(".reader-scroll") ?? document.querySelector(".speech-verses");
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
