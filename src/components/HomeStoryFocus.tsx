"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ContinueCard } from "@/components/ContinueCard";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { FirstVisitChoice } from "@/components/plans/FirstVisitChoice";
import { TodayReadingCard } from "@/components/plans/TodayReadingCard";
import { useReadingPlan } from "@/components/plans/useReadingPlan";
import { bookSlug, displayBookName } from "@/lib/readingPlans";
import { readableTextHref } from "@/lib/plainReading";
import { GenesisCarousel } from "@/components/GenesisCarousel";
import { HomeDashboard } from "@/components/dashboard/HomeDashboard";
import { BrowseAllScenes } from "@/components/BrowseAllScenes";
import {
  type ActiveBook,
  bookNameForSlug,
  readActiveBook,
  resolveActiveBook,
} from "@/lib/activeBook";
import { formalBookTitle, type CarouselLabelStyle } from "@/lib/carouselLabel";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgress";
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
  const journeyHref = book.hasScenes || book.hasChapterReader ? book.hubHref : "/book/genesis";
  const readHref = readableTextHref(book.slug, 1);

  return (
    <div
      className="home-story-focus"
      data-testid="home-story-focus"
      data-active-book={headingSlug}
      data-plan-active={planActive ? "true" : "false"}
      data-plan-choice={choosing ? "true" : "false"}
    >
      <ContinueListeningBar />
      {choosing ? <FirstVisitChoice /> : null}
      {planActive ? <TodayReadingCard /> : null}
      {!choosing && !planActive ? (
        <>
          {book.firstScene ? (
            <div className="home-continue dash-next" data-testid="home-continue">
              <ContinueCard fallback={book.firstScene} />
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
        </>
      ) : null}
      <HomeDashboard planActive={planActive || choosing} journeyHref={journeyHref} />
      <BrowseAllScenes>
      <div className="home-catalog" data-testid="home-catalog">
        <section
          className={labelStyle === "c" ? "home-genesis home-genesis-integrated" : "home-genesis"}
          aria-labelledby={choosing || planActive || book.firstScene ? undefined : "home-active-book-heading"}
        >
          <CarouselBookLabel book={book} style={labelStyle} />
          <RecentBooksNav currentSlug={book.slug} recent={recent} />
          {book.hasScenes ? (
            <GenesisCarousel key={book.slug} slides={book.slides} label={`${book.name} scenes`} />
          ) : book.hasChapterReader ? (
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
