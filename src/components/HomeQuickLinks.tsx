"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgressStore";
import { BookSwitcherTrigger } from "@/components/book/BookSwitcher";

/**
 * Visit #1 (no scenes finished yet): hide the My Album, Quizzes and Progress chips, which only lead to
 * empty rooms. Starts true so the server render and first paint match a fresh visitor.
 */
export function useFirstVisit(): boolean {
  const [firstVisit, setFirstVisit] = useState(true);
  useEffect(() => {
    const sync = () => setFirstVisit(readCollectionProgress().completedSceneIds.length === 0);
    sync();
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return firstVisit;
}

/**
 * A quiet row of places to go from Home. Plain chips, each at least 44px tall, none of them
 * competing with the one rust Continue button. "Browse books" scrolls to the Old and New Testament "at a glance" book lists near the bottom of Home.
 */
export function HomeQuickLinks() {
  const firstVisit = useFirstVisit();
  return (
    <nav className="home-quick-links" aria-label="Explore" data-testid="home-quick-links" data-first-visit={firstVisit ? "true" : "false"}>
      <ul>
        <li>
          <Link href="/timeline" data-testid="home-timeline-link">
            Timeline
          </Link>
        </li>
        <li>
          <BookSwitcherTrigger bookName={null} className="home-quick-books-btn" testId="home-link-choose-book">
            Choose a book
          </BookSwitcherTrigger>
        </li>
        <li>
          <Link href="/maps" data-testid="home-link-maps">
            Maps
          </Link>
        </li>
        <li>
          {/* A native same-page hash link, so the App Router does not swallow the first iPhone tap. */}
          <a href="#books-at-a-glance" data-testid="home-link-browse">
            Browse books
          </a>
        </li>
        <li>
          <Link href="/plans" data-testid="home-link-plans">
            Reading plans
          </Link>
        </li>
        <li>
          {/* "What's on your mind today?" feeling-finder (with the 988/911 crisis handler). */}
          <Link href="/on-your-mind" data-testid="home-link-on-your-mind">
            What&apos;s on your mind?
          </Link>
        </li>
        {firstVisit ? null : (
          <>
            <li>
              <Link href="/collection" data-testid="home-link-album">
                My Album
              </Link>
            </li>
            <li>
              <Link href="/quizzes" data-testid="home-link-quizzes">
                Quizzes
              </Link>
            </li>
            <li>
              <Link href="/progress" data-testid="home-link-progress">
                Progress
              </Link>
            </li>
          </>
        )}
      </ul>
    </nav>
  );
}
