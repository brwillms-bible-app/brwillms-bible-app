"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { carryReadFrom } from "@/lib/readBack";
import { isNarrationPlaying } from "@/lib/speech/narrationActivity";
import {
  READING_PLAN_EVENT,
  activePlanFromState,
  completedChapterKeys,
  appSlugForPlanBook,
  chapterForwardLabel,
  finishedChapterLabel,
  readTheRestLabel,
  doneWithLabel,
  findDayForLocation,
  firstIncompletePassage,
  isDayComplete,
  keepReadingLabel,
  markPlanDay,
  markPlanPassage,
  nextPlanDay,
  passageKey,
  readReadingPlan,
  resolveChapterPageHref,
  resolveDayHref,
  resolveReadingHref,
  type ReadingDay,
  type ReadingLocation,
  type ReadingPassage,
} from "@/lib/readingPlans";

export const PLAN_PASSAGE_ENDED_EVENT = "pba:plan-passage-ended";

function nearestScroller(el: Element | null): HTMLElement | Window {
  let node = el?.parentElement ?? null;
  while (node) {
    const style = window.getComputedStyle(node);
    const overflow = `${style.overflowY} ${style.overflow}`;
    if (/(auto|scroll)/.test(overflow) && node.scrollHeight > node.clientHeight + 8) {
      return node;
    }
    node = node.parentElement;
  }
  return window;
}

function scrollerAtEnd(scroller: HTMLElement | Window): boolean {
  if (scroller === window) {
    const doc = document.documentElement;
    return window.scrollY + window.innerHeight >= doc.scrollHeight - 8;
  }
  const el = scroller as HTMLElement;
  return el.scrollTop + el.clientHeight >= el.scrollHeight - 8;
}

function locationPassage(day: ReadingDay, location: ReadingLocation): ReadingPassage | undefined {
  if (location.sceneId) {
    return day.passages.find((passage) => passage.sceneId === location.sceneId);
  }
  if (location.book && location.chapter != null) {
    return day.passages.find((passage) => passage.book === location.book && passage.chapter === location.chapter && !passage.sceneId)
      ?? day.passages.find((passage) => passage.book === location.book && passage.chapter === location.chapter);
  }
  return undefined;
}

/**
 * Shown after the last verse of a plan chapter or scene. Prefers an explicit
 * "Done with …" tap. Auto-completes only when audio ends, or when the reader
 * has scrolled to the real end of the passage and the last verse is in view.
 */
export function PlanReadingEnd(location: ReadingLocation & { chapterHref?: string; sceneEndsChapter?: boolean }) {
  const [day, setDay] = useState<ReadingDay | null>(null);
  const [planId, setPlanId] = useState<string | null>(null);
  const [nextHref, setNextHref] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [buttonLabel, setButtonLabel] = useState("Done");
  const [nextLabel, setNextLabel] = useState("Keep reading");
  const [nextIsChapter, setNextIsChapter] = useState(false);
  const marked = useRef(false);
  const barRef = useRef<HTMLDivElement | null>(null);
  const locationRef = useRef(location);
  locationRef.current = location;

  const sync = () => {
    const state = readReadingPlan();
    const plan = activePlanFromState(state);
    const found = plan ? findDayForLocation(plan, locationRef.current) : undefined;
    const passage = found ? locationPassage(found, locationRef.current) : undefined;
    const chapterDay = Boolean(found && found.passages.every((item) => !item.sceneId));
    // A chapter-a-day item is completed on the chapter page, not on a scene slice.
    if (!plan || !found) {
      setDay(null);
      setPlanId(null);
      setNextHref(null);
      setDone(false);
      marked.current = false;
      return;
    }
    if (chapterDay && locationRef.current.sceneId && location.sceneEndsChapter) {
      setDay(null);
      setPlanId(null);
      setNextHref(null);
      return;
    }
    if (chapterDay && locationRef.current.sceneId) {
      const restHref =
        location.chapterHref ||
        (location.book && location.chapter != null
          ? `/book/${appSlugForPlanBook(location.book)}/${location.chapter}`
          : null);
      setPlanId(plan.id);
      setDay(found);
      setDone(false);
      marked.current = true;
      const book = location.book ?? found.passages[0]?.book;
      const chapter = location.chapter ?? found.passages[0]?.chapter;
      setButtonLabel(
        restHref && book && chapter != null ? readTheRestLabel(book, chapter) : doneWithLabel(found),
      );
      setNextHref(restHref);
      setNextLabel(restHref && book && chapter != null ? readTheRestLabel(book, chapter) : "Keep reading");
      return;
    }
    const isDone = isDayComplete(state, plan.id, found.day);
    const currentDone = passage ? completed(state, plan.id, found, passage) : isDone;
    setPlanId(plan.id);
    setDay(found);
    setDone(currentDone);
    marked.current = currentDone;
    setButtonLabel(found.passages.length > 1 && passage && !isDone ? `Done with ${passage.label}` : doneWithLabel(found));
    const nextPassage = firstIncompletePassage(state, plan, found);
    if (!isDone && nextPassage && passageKey(nextPassage) !== (passage ? passageKey(passage) : "")) {
      if (!nextPassage.sceneId) {
        setNextHref(resolveChapterPageHref(nextPassage).href);
        setNextLabel(chapterForwardLabel(nextPassage.book, nextPassage.chapter));
        setNextIsChapter(true);
      } else {
        setNextHref(resolveReadingHref(nextPassage).href);
        setNextLabel(keepReadingLabel(found));
        setNextIsChapter(false);
      }
    } else {
      const following = nextPlanDay(plan, found);
      const lead = following?.passages[0];
      if (!following || !lead) {
        setNextHref("/plans");
        setNextLabel("Back to reading plans");
        setNextIsChapter(false);
      } else if (!lead.sceneId) {
        setNextHref(resolveChapterPageHref(lead).href);
        setNextLabel(chapterForwardLabel(lead.book, lead.chapter));
        setNextIsChapter(true);
      } else {
        setNextHref(resolveDayHref(following.passages).href);
        setNextLabel(keepReadingLabel(found));
        setNextIsChapter(false);
      }
    }
  };

  const complete = () => {
    const state = readReadingPlan();
    const plan = activePlanFromState(state);
    const found = plan ? findDayForLocation(plan, locationRef.current) : undefined;
    const passage = found ? locationPassage(found, locationRef.current) : undefined;
    if (!plan || !found || marked.current) return;
    const chapterDay = Boolean(found.passages.every((item) => !item.sceneId));
    if (chapterDay && locationRef.current.sceneId) return;
    marked.current = true;
    if (found.passages.length > 1 && passage) {
      markPlanPassage(plan.id, found.day, passageKey(passage), true);
    } else {
      markPlanDay(plan.id, found.day, true);
    }
    setDone(true);
  };

  useEffect(() => {
    sync();
    const onAudioEnded = () => complete();
    window.addEventListener(READING_PLAN_EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener(PLAN_PASSAGE_ENDED_EVENT, onAudioEnded);
    return () => {
      window.removeEventListener(READING_PLAN_EVENT, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener(PLAN_PASSAGE_ENDED_EVENT, onAudioEnded);
    };
  }, [location.sceneId, location.book, location.chapter]);

  useEffect(() => {
    if (!day) return;
    const lastVerse = document.querySelector(
      ".scripture-verses li:last-child, .verses li:last-child, [data-testid='scripture-text'] li:last-child",
    );
    if (!lastVerse) return;
    const scroller = nearestScroller(lastVerse);
    const root = scroller === window ? null : (scroller as HTMLElement);
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.9);
        if (hit && scrollerAtEnd(scroller) && !isNarrationPlaying()) complete();
      },
      { root, threshold: [0.9, 1] },
    );
    observer.observe(lastVerse);
    return () => observer.disconnect();
  }, [day, location.sceneId, location.book, location.chapter]);

  // Wide chapter reader (>= 1200px): line the fixed "Done with …" bar up with the Scripture column
  // so its button sits compactly under the reading column instead of stretching across the screen.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar || !day) return;
    const wide = window.matchMedia("(min-width: 1200px)");
    const place = () => {
      const col = bar.closest(".b3-study-center");
      if (!wide.matches || !col || !bar.closest(".chapter-page")) {
        bar.style.removeProperty("--plan-end-left");
        bar.style.removeProperty("--plan-end-width");
        return;
      }
      const rect = col.getBoundingClientRect();
      bar.style.setProperty("--plan-end-left", `${Math.round(rect.left)}px`);
      bar.style.setProperty("--plan-end-width", `${Math.round(rect.width)}px`);
    };
    place();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    observer?.observe(document.documentElement);
    const col = bar.closest(".b3-study-center");
    if (col) observer?.observe(col);
    window.addEventListener("resize", place);
    wide.addEventListener("change", place);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", place);
      wide.removeEventListener("change", place);
    };
  }, [day, done]);

  if (!day || !planId) return null;

  const chapterDayOnScene = Boolean(day.passages.every((item) => !item.sceneId) && location.sceneId);
  if (chapterDayOnScene && location.sceneEndsChapter) return null;
  const continueChapterHref = chapterDayOnScene ? nextHref : null;
  // Keep the /read reader's origin (?from=) when the plan moves on to another /read chapter.
  const currentSearch = globalThis.location?.search ?? "";
  const carry = (href: string) => carryReadFrom(href, currentSearch);
  const following = nextHref && nextHref !== "/plans" ? nextLabel : "Back to reading plans";

  return (
    <div
      ref={barRef}
      className={`plan-reading-end${location.sceneId ? "" : " is-sticky"}`}
      data-testid="plan-reading-end"
      data-plan-day={day.day}
      data-plan-done={done ? "true" : "false"}
      data-plan-continue-chapter={chapterDayOnScene ? "true" : "false"}
    >
      {chapterDayOnScene && continueChapterHref ? (
        <Link href={carry(continueChapterHref)} className="hub-btn primary" data-testid="plan-continue-chapter">
          {buttonLabel}
        </Link>
      ) : !done ? (
        <button
          type="button"
          className="hub-btn primary"
          data-testid="plan-done-with"
          onClick={complete}
        >
          {buttonLabel}
        </button>
      ) : nextHref && nextHref !== "/plans" ? (
        <div className="plan-chapter-forward">
          {nextIsChapter && location.book && location.chapter != null ? (
            <p className="plan-finished-note" data-testid="finished-chapter">
              {finishedChapterLabel(location.book, location.chapter)}
            </p>
          ) : null}
          <Link href={carry(nextHref)} className="hub-btn primary" data-testid="plan-keep-reading">
            {following}
          </Link>
        </div>
      ) : (
        <Link href="/plans" className="hub-btn primary" data-testid="plan-keep-reading-finished">
          Back to reading plans
        </Link>
      )}
    </div>
  );
}

function completed(
  state: ReturnType<typeof readReadingPlan>,
  planId: string,
  day: ReadingDay,
  passage: ReadingPassage,
): boolean {
  if (isDayComplete(state, planId, day.day)) return true;
  const plan = activePlanFromState(state);
  if (!plan) return false;
  return completedChapterKeys(state, plan).includes(passageKey(passage));
}
