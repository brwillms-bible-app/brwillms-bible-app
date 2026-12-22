"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { HomeContinueCard, useContinueChoice } from "@/components/ContinueCard";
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
import { HomeCommandCenter } from "@/components/HomeCommandCenter";
import { HomeQuickLinks } from "@/components/HomeQuickLinks";
import { HomeFirstVisitHero } from "@/components/HomeFirstVisitHero";
import { HomePaintingStrip } from "@/components/HomePaintingStrip";
import { useFirstVisit } from "@/components/HomeQuickLinks";
import { useMeetJesusHome } from "@/components/useMeetJesusHome";
import {
  type ActiveBook,
  FALLBACK_FIRST_SCENE,
  readActiveBook,
  resolveActiveBook,
} from "@/lib/activeBook";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgressStore";
import { LAST_SCENE_EVENT } from "@/lib/continueProgress";
import { FOCUS_BOOK_EVENT, RECENT_BOOKS_EVENT, type FocusBookDetail } from "@/lib/recentBooks";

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
  const readHrefRaw = readableTextHref(book.slug, 1);
  const readHref = readHrefRaw ? withReadFrom(readHrefRaw, "home") : readHrefRaw;
  const continueChoice = useContinueChoice(book.firstScene ?? FALLBACK_FIRST_SCENE);
  const topState = homeTopState({ planActive, choiceKind: continueChoice.kind });
  const firstVisit = useFirstVisit();
  const meetJesusDone = useMeetJesusHome().allDone;
  const showFirstVisitChoice = choosing && continueChoice.kind === "start" && !firstVisit;

  const dailySlot = (
    <>
      <ContinueListeningBar />
      {planActive ? (
        <div className="home-continue" data-testid="home-today">
          <TodayReadingCard />
        </div>
      ) : continueChoice.kind === "start" ? (
        <div className="b3-home-start-box" data-testid="home-hero">
          <p className="b3-home-lead">
            Open any chapter in the Study Dashboard—read Scripture beside live paintings, interactive maps,
            people, historical witnesses, and quick quizzes.
          </p>
          <div className="b3-home-cta-row">
            {meetJesusDone ? null : (
              <Link href="/meet-jesus" className="b3-btn-primary">
                Meet Jesus
              </Link>
            )}
            <Link href="/plans" className="b3-btn-secondary">
              Start a Reading Plan
            </Link>
          </div>
        </div>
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
            className="b3-btn-primary"
            data-testid="home-start-the-story"
          >
            {book.hasScenes || book.hasChapterReader ? book.ctaLabel : `Begin with ${book.name}`}
          </Link>
        </div>
      ) : null}
      {showFirstVisitChoice ? <FirstVisitChoice /> : null}
      <div className="b3-home-votd-wrap">
        <HomeVerseCard />
      </div>
    </>
  );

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
        {/* Phone & narrow screens (< 1200px): the calm production Home (Barry, Dec 21, 2026). */}
        <div className="home-phone-prod" data-testid="home-phone-prod">
          <HomeFirstVisitHero />
          <HomePaintingStrip />
          <ContinueListeningBar />
          {planActive ? (
            <div className="home-continue" data-testid="home-today">
              <TodayReadingCard />
            </div>
          ) : continueChoice.kind === "start" ? (
            // Brand-new visitor (Barry, Dec 19, 2026): no Genesis "Start here" card, so Meet Jesus and the
            // Painted scenes own the first screen.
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
        </div>
        {/* Wide & ultra-wide (>= 1200px): the live Home Command Center. */}
        <div className="home-wide-dash" data-testid="home-wide-dash">
          <HomeCommandCenter book={book} dailySlot={dailySlot} />
        </div>
        <HomeDashboard />
      </div>
      {children}
    </div>
  );
}
