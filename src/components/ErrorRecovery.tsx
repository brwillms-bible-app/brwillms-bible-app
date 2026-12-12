"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { backToBookHref } from "@/lib/errorRecovery";
import "@/app/status-pages.css";

/**
 * Shared body of src/app/error.tsx and src/app/global-error.tsx.
 * Three actions: Try again (re-renders the failed segment), Home, and Back to book when the
 * current path belongs to a book. The path is only known in the browser, so Back to book is
 * worked out after mount and stays hidden until then (and when no book can be told).
 */
export function ErrorRecovery({ reset }: { reset: () => void }) {
  const [bookHref, setBookHref] = useState<string | undefined>(undefined);

  useEffect(() => {
    setBookHref(backToBookHref(window.location.pathname));
  }, []);

  return (
    <div className="card prose status-page" data-testid="error-page" role="alert">
      <span className="status-page-rule" aria-hidden="true" />
      <h1>Something went wrong</h1>
      <p>This page didn&rsquo;t load. You can try again, or go back to a safe place.</p>
      <div className="status-page-actions hub-hero-actions">
        <button type="button" className="hub-btn primary" onClick={() => reset()} data-testid="error-try-again">
          Try again
        </button>
        <Link href="/" className="hub-btn secondary" data-testid="error-home">
          Home
        </Link>
        {/* Always rendered so the server HTML is complete; hidden until the path names a book. */}
        <Link
          href={bookHref ?? "/"}
          className="hub-btn secondary"
          data-testid="error-back-to-book"
          hidden={!bookHref}
        >
          Back to book
        </Link>
      </div>
    </div>
  );
}
