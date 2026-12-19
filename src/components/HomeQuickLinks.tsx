"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { openBrowseScenesList } from "@/components/BrowseAllScenes";
import { COLLECTION_PROGRESS_EVENT, readCollectionProgress } from "@/lib/collectionProgressStore";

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
 * competing with the one rust Continue button. "Browse scenes" opens the collapsed scene list below.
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
          {/* A native same-page hash link, so the App Router does not swallow the first iPhone tap. */}
          <a href="#browse-scenes" data-testid="home-link-browse" onClick={() => openBrowseScenesList()}>
            Browse scenes
          </a>
        </li>
        <li>
          <Link href="/plans" data-testid="home-link-plans">
            Reading plans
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
