"use client";

import Link from "next/link";
import { openBrowseScenesList } from "@/components/BrowseAllScenes";

/**
 * A quiet row of places to go from Home. Plain chips, each at least 44px tall, none of them
 * competing with the one rust Continue button. "Browse scenes" opens the collapsed scene list below.
 */
export function HomeQuickLinks() {
  return (
    <nav className="home-quick-links" aria-label="Explore" data-testid="home-quick-links">
      <ul>
        <li>
          <Link href="/timeline" data-testid="home-timeline-link">
            Bible timeline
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
          {/* Always shown, including on a fresh device with nothing read yet. */}
          <Link href="/progress" data-testid="home-link-progress">
            Progress
          </Link>
        </li>
      </ul>
    </nav>
  );
}
