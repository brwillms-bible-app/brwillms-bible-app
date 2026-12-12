import Link from "next/link";
import "./status-pages.css";

/** Neutral 404 for every missing page: unknown addresses, books, chapters, scenes, people, plans and quizzes. */
export default function NotFound() {
  return (
    <div className="card prose status-page" data-testid="not-found-page">
      <span className="status-page-rule" aria-hidden="true" />
      <h1>Page not found</h1>
      <p>We couldn&rsquo;t find that page. It may have moved, or the link may be mistyped.</p>
      <div className="status-page-actions hub-hero-actions">
        <Link href="/" className="hub-btn primary" data-testid="not-found-home">
          Home
        </Link>
        {/* Home lists every book; #browse-scenes opens that catalog (BrowseAllScenes). */}
        <Link href="/#browse-scenes" className="hub-btn secondary" data-testid="not-found-books">
          Books
        </Link>
      </div>
    </div>
  );
}
