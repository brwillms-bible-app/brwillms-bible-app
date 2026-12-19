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
import { BrowseAllScenes } from "@/components/BrowseAllScenes";
import { HomeFirstVisitHero } from "@/components/HomeFirstVisitHero";
import { HomePaintingStrip } from "@/components/HomePaintingStrip";
import { useFirstVisit } from "@/components/HomeQuickLinks";
import {
  type ActiveBook,
  FALLBACK_FIRST_SCENE,
  bookNameForSlug,
  readActiveBook,
  resolveActiveBook,
} from "@/lib/activeBook";
import { formalBookTitle, type CarouselLabelStyle } from "@/lib/carouselLabel";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgressStore";
import { LAST_SCENE_EVENT } from "@/lib/continueProgress";
import {
  FOCUS_BOOK_EVENT,
  RECENT_BOOKS_EVENT,
  focusBook,
  previousRecentBooks,
  readRecentBooks,
  type FocusBookDetail,
  type RecentBook,
} from "@/lib/recentBooks";

function CarouselBookLabel({
  book,
  style,
}: {
  book: ActiveBook;
  style: CarouselLabelStyle;
}) {
  const sceneCount = book.slides.length;
  if (style === "b") {
    return (
      <div className="carousel-book-label carousel-book-label-b" data-testid="carousel-book-label" data-label-style="b">
        <span className="carousel-book-label-name">{book.name}</span>
        {sceneCount > 0 ? (
          <span className="carousel-book-label-count">
            {sceneCount} {sceneCount === 1 ? "scene" : "scenes"}
          </span>
        ) : null}
      </div>
    );
  }
  if (style === "c") {
    return (
      <div className="carousel-book-label carousel-book-label-c" data-testid="carousel-book-label" data-label-style="c">
        <p className="carousel-book-label-title">{formalBookTitle(book.name)}</p>
      </div>
    );
  }
  return (
    <p className="carousel-book-label carousel-book-label-a" data-testid="carousel-book-label" data-label-style="a">
      Now reading · {book.name}
    </p>
  );
}

function RecentBooksNav({
  currentSlug,
  recent,
}: {
  currentSlug: string;
  recent: RecentBook[];
}) {
  const previous = previousRecentBooks(recent, currentSlug);
  if (previous.length === 0) return null;

  if (previous.length === 1) {
    const prior = previous[0];
    const name = bookNameForSlug(prior.id);
    return (
      <div className="recent-books" data-testid="recent-books" data-recent-mode="back">
        <button
          type="button"
          className="recent-books-back"
          onClick={() => focusBook(prior.id)}
          data-testid="recent-books-back"
        >
          ← {name}
        </button>
      </div>
    );
  }

  return (
    <div className="recent-books" data-testid="recent-books" data-recent-mode="chips">
      <p id="recent-books-label" className="recent-books-label">
        Recent books
      </p>
      <ul className="recent-books-row" aria-labelledby="recent-books-label">
        {previous.map((item) => {
          const name = bookNameForSlug(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                className="recent-books-chip"
                onClick={() => focusBook(item.id)}
                data-testid={`recent-book-${item.id}`}
              >
                {name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The home page's focused story block: the book the reader is on, the Start/Continue
 * action, the dashboard, and that book's scene carousel. New visitors see Genesis.
 */
export function HomeStoryFocus({
  labelStyle = "a",
  children,
}: {
  labelStyle?: CarouselLabelStyle;
  children?: ReactNode;
}) {
  const [book, setBook] = useState<ActiveBook>(() => resolveActiveBook({}));
  const [focusedBookId, setFocusedBookId] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentBook[]>([]);

  useEffect(() => {
    const sync = () => {
      setRecent(readRecentBooks());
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
      setRecent(readRecentBooks());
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
      <BrowseAllScenes>
      <div className="home-catalog" data-testid="home-catalog">
        <section
          className={labelStyle === "c" ? "home-genesis home-genesis-integrated" : "home-genesis"}
          aria-labelledby={planActive || book.firstScene ? undefined : "home-active-book-heading"}
        >
          <CarouselBookLabel book={book} style={labelStyle} />
          <RecentBooksNav currentSlug={book.slug} recent={recent} />
          {book.hasScenes ? null : book.hasChapterReader ? (
            <p className="home-book-coming" data-testid="home-book-chapters">
              {book.name} can be read by chapter. Listen appears on a chapter only after it has been
              recorded
              {book.slug === "luke" ? " (Luke 1–12 in this preview; 13–24 have the text)" : ""}.
            </p>
          ) : (
            <p className="home-book-coming" data-testid="home-book-coming">
              Scenes for {book.name} are coming.
              {readHref ? (
                <>
                  {" "}
                  You can{" "}
                  <Link href={readHref} data-testid="home-book-read">
                    read the text today
                  </Link>
                  .
                </>
              ) : (
                " Scenes coming."
              )}
            </p>
          )}
        </section>
        {children}
      </div>
      </BrowseAllScenes>
    </div>
  );
}
