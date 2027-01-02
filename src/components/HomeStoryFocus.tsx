"use client";

import Link from "next/link";
import { artSrcSet } from "@/lib/artSrcSet";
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
import { HomeTabletTallFill } from "@/components/HomeTabletTallFill";
import { useFirstVisit } from "@/components/HomeQuickLinks";
import { useMeetJesusHome } from "@/components/useMeetJesusHome";
import { homeStoryTarget } from "@/lib/homeStoryReader";
import { useMeetJesusPlaylist } from "@/components/useMeetJesusPlaylist";
import { MeetJesusContinueCard } from "@/components/MeetJesusContinueCard";
import { WhatsNextCard, useWhatsNext } from "@/components/WhatsNextCard";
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
  // Barry, Dec 21, 2026 (10:28 PM): once the reader is in the Meet Jesus playlist, Home shows no Meet Jesus
  // button or section, only the single Continue card, which goes to their current or next story.
  const playlist = useMeetJesusPlaylist();
  const inPlaylist = playlist.started && !playlist.allDone;
  const whatsNext = useWhatsNext(planActive);
  const showFirstVisitChoice = choosing && continueChoice.kind === "start" && !firstVisit;

  const dailySlot = (
    <>
      <ContinueListeningBar />
      {planActive ? (
        <div className="home-continue" data-testid="home-today">
          <TodayReadingCard />
        </div>
      ) : whatsNext.show ? (
        <WhatsNextCard view={whatsNext} />
      ) : inPlaylist && playlist.currentId && continueChoice.kind === "start" ? (
        <div className="home-continue" data-testid="home-continue">
          <MeetJesusContinueCard sceneId={playlist.currentId} verse={playlist.verse} />
        </div>
      ) : continueChoice.kind === "start" ? (
        <div className="home-continue b3-home-begin" data-testid="home-hero">
          <section className="home-resume" aria-labelledby="home-begin-title">
            <p className="home-resume-eyebrow">Begin here</p>
            <div className="home-resume-place">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="home-resume-thumb" src="/art/john-water-into-wine.webp" srcSet={artSrcSet("/art/john-water-into-wine.webp")} sizes="(max-width: 640px) 100vw, 480px" alt="" loading="eager" decoding="async" />
              <div className="home-resume-text">
                <h2 id="home-begin-title" className="home-resume-title">Water into Wine</h2>
                <p className="home-resume-passage">John 2:1-12</p>
              </div>
            </div>
            <Link href={homeStoryTarget("water-into-wine")?.href ?? "/book/john/2?from=home#v1"} className="hub-btn primary home-resume-btn" data-testid="home-begin-cta">
              Begin
            </Link>
          </section>
          <div className="b3-home-cta-row b3-home-continue-secondary">
            {meetJesusDone || inPlaylist ? null : (
              <Link href={homeStoryTarget("water-into-wine")?.href ?? "/book/john/2?from=home#v1"} className="b3-btn-secondary">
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
          {inPlaylist && playlist.currentId ? (
            <MeetJesusContinueCard sceneId={playlist.currentId} verse={playlist.verse} />
          ) : (
            <HomeContinueCard fallback={book.firstScene} />
          )}
          <div className="b3-home-cta-row b3-home-continue-secondary">
            <Link href={homeStoryTarget("water-into-wine")?.href ?? "/book/john/2?from=home#v1"} className="b3-btn-secondary">
              Meet Jesus
            </Link>
            <Link href="/plans" className="b3-btn-secondary">
              Start a Reading Plan
            </Link>
          </div>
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
          {inPlaylist || planActive ? null : <HomeFirstVisitHero />}
          {inPlaylist || planActive ? null : <HomePaintingStrip />}
          <ContinueListeningBar />
          {planActive ? (
            <div className="home-continue" data-testid="home-today">
              <TodayReadingCard />
            </div>
          ) : whatsNext.show ? (
            <WhatsNextCard view={whatsNext} />
          ) : continueChoice.kind === "start" ? (
            inPlaylist && playlist.currentId ? (
              <div className="home-continue" data-testid="home-continue">
                <MeetJesusContinueCard sceneId={playlist.currentId} verse={playlist.verse} />
              </div>
            ) : (
              // Brand-new visitor (Barry, Dec 19, 2026): no Genesis "Start here" card, so Meet Jesus and the
              // Painted scenes own the first screen.
              null
            )
          ) : book.firstScene ? (
            <div className="home-continue" data-testid="home-continue">
              {inPlaylist && playlist.currentId ? (
                <MeetJesusContinueCard sceneId={playlist.currentId} verse={playlist.verse} />
              ) : (
                <HomeContinueCard fallback={book.firstScene} />
              )}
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
          <HomeTabletTallFill />
        </div>
        {/* Wide & ultra-wide (>= 1200px): the live Home Command Center. */}
        <div className="home-wide-dash" data-testid="home-wide-dash">
          <HomeCommandCenter book={book} dailySlot={dailySlot} progressSlot={<HomeDashboard />} />
        </div>
        <div className="home-progress-phone">
          <HomeDashboard />
        </div>
      </div>
      {children}
    </div>
  );
}
