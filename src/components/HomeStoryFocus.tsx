"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { HomeContinueCard, useContinueChoice } from "@/components/ContinueCard";
import { HomeQuickLinks } from "@/components/HomeQuickLinks";
import { HomeVerseCard } from "@/components/HomeVerseCard";
import { homeTopState } from "@/lib/homeContinue";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { FirstVisitChoice } from "@/components/plans/FirstVisitChoice";
import { TodayReadingCard } from "@/components/plans/TodayReadingCard";
import { useReadingPlan } from "@/components/plans/useReadingPlan";
import { bookSlug, displayBookName } from "@/lib/readingPlans";
import { readableTextHref } from "@/lib/plainReading";
import { withReadFrom } from "@/lib/readBack";
import { HomeDashboard } from "@/components/dashboard/HomeDashboard";
import { HomeFirstVisitHero } from "@/components/HomeFirstVisitHero";
import { HomePaintingStrip } from "@/components/HomePaintingStrip";
import { useFirstVisit } from "@/components/HomeQuickLinks";
import {
  type ActiveBook,
  FALLBACK_FIRST_SCENE,
  readActiveBook,
  resolveActiveBook,
} from "@/lib/activeBook";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgressStore";
import { LAST_SCENE_EVENT } from "@/lib/continueProgress";
import { FOCUS_BOOK_EVENT, RECENT_BOOKS_EVENT, type FocusBookDetail } from "@/lib/recentBooks";

/**
 * The home page's focused story block: the hero, painted scenes, the Start/Continue
 * action, quick links, the verse card and the dashboard, then the book lists passed
 * as children. New visitors see Genesis, but no Genesis Start card: Meet Jesus leads the first visit.
 */
export function HomeStoryFocus({ children }: { children?: ReactNode }) {
  const [book, setBook] = useState<ActiveBook>(() => resolveActiveBook({}));
  const [focusedBookId, setFocusedBookId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setBook(readActiveBook(focusedBookId));
    };
    sync();
    window.addEventListener(LAST_SCENE_EVENT, sync);
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener(RECENT_BOOKS_EVENT, sync);
    window.addEventListener("storage", sync);
    const onFocus = (event: Event) => {
      const id = (event as CustomEvent<FocusBookDetail>).detail?.id;
      if (!id) return;
      setFocusedBookId(id);
      setBook(readActiveBook(id));
    };
    window.addEventListener(FOCUS_BOOK_EVENT, onFocus);
    return () => {
      window.removeEventListener(LAST_SCENE_EVENT, sync);
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener(RECENT_BOOKS_EVENT, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener(FOCUS_BOOK_EVENT, onFocus);
    };
  }, [focusedBookId]);

  const { ready: planReady, todayReading } = useReadingPlan();
  const planActive =
    planReady &&
    (todayReading.kind === "today" || todayReading.kind === "keep-reading" || todayReading.kind === "finished");
  const planBook = todayReading.day?.passages[0]?.book;
  const headingName = planActive && planBook ? displayBookName(planBook) : book.name;
  const headingSlug = planActive && planBook ? bookSlug(planBook) : book.slug;
  const choosing = planReady && todayReading.kind === "choose";
  // From Home, a /read chapter goes back to Home (?from=home).
  const readHrefRaw = readableTextHref(book.slug, 1);
  const readHref = readHrefRaw ? withReadFrom(readHrefRaw, "home") : readHrefRaw;
  const continueChoice = useContinueChoice(book.firstScene ?? FALLBACK_FIRST_SCENE);
  const topState = homeTopState({ planActive, choiceKind: continueChoice.kind });
  // The first-visit "how would you like to read?" prompt only appears while there is nothing read yet.
  const firstVisit = useFirstVisit();
  // The reading-plan chooser waits until the visitor has finished at least one scene (/plans stays in the link row and nav).
  const showFirstVisitChoice = choosing && continueChoice.kind === "start" && !firstVisit;

  return (
    <div
      className="home-story-focus"
      data-testid="home-story-focus"
      data-active-book={headingSlug}
      data-plan-active={planActive ? "true" : "false"}
      data-plan-choice={showFirstVisitChoice ? "true" : "false"}
      data-top-state={topState}
    >
      <div className="home-top">
        <HomeFirstVisitHero />
        <HomePaintingStrip />
        <ContinueListeningBar />
        {planActive ? (
          <div className="home-continue" data-testid="home-today">
            <TodayReadingCard />
          </div>
        ) : continueChoice.kind === "start" ? (
          // Brand-new visitor (Barry, Dec 19, 2026): no Genesis "Start here" card, so Meet Jesus and the
          // Painted scenes own the first screen. useContinueChoice starts as "start" on the server and on
          // first paint, so the Start card never flashes in SSR HTML; returning readers get Continue after hydration.
          null
        ) : book.firstScene ? (
          <div className="home-continue" data-testid="home-continue">
            <HomeContinueCard fallback={book.firstScene} />
          </div>
        ) : book.hasScenes || book.hasChapterReader || readHref ? (
          <div className="home-active-head">
            <h2 id="home-active-book-heading" className="home-active-book" data-testid="home-active-book">
              {headingName}
            </h2>
            <Link
              href={book.hasScenes || book.hasChapterReader ? book.ctaHref : readHref!}
              className="hub-btn primary home-start-the-story"
              data-testid="home-start-the-story"
            >
              {book.hasScenes || book.hasChapterReader ? book.ctaLabel : `Begin with ${book.name}`}
            </Link>
          </div>
        ) : null}
        <HomeQuickLinks />
        {showFirstVisitChoice ? <FirstVisitChoice /> : null}
        <HomeVerseCard />
        <HomeDashboard />
      </div>
      {/* Old and New Testament "at a glance" book lists, then the source note. */}
      {children}
    </div>
  );
}
