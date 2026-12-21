"use client";

import { useEffect, useState } from "react";
import { NT_BOOK_COUNT, ntBooksBySection } from "@/lib/ntBooks";
import { HomeBookNameLink } from "@/components/HomeBookNameLink";

/** Collapsed New Testament row under the Old Testament overview. Each book name opens its book hub. */

export function NtBookSynopses() {
  const [open, setOpen] = useState(false);

  // Big-screen dashboard (A4): open all 66 books automatically at >= 1200px so readers see them at a glance.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    if (window.matchMedia("(min-width: 1200px)").matches) {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!open || typeof window === "undefined" || !window.matchMedia) return;
    if (!window.matchMedia("(min-width: 1200px)").matches) return;
    const panel = document.getElementById("nt-books-panel");
    if (!panel) return;
    panel.querySelectorAll<HTMLDetailsElement>("details.ot-books-group").forEach((el) => {
      el.open = true;
    });
  }, [open]);
  const groups = ntBooksBySection();
  return (
    <section className={open ? "ot-books nt-books is-open" : "ot-books nt-books"} aria-label="New Testament" data-testid="nt-books">
      <button
        type="button"
        className="ot-books-toggle"
        aria-expanded={open}
        aria-controls="nt-books-panel"
        onClick={() => setOpen((v) => !v)}
        data-testid="nt-books-toggle"
      >
        <span className="ot-books-toggle-label">New Testament at a glance: {NT_BOOK_COUNT} books</span>
        <span className="ot-books-chevron" aria-hidden="true">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open ? (
        <div id="nt-books-panel" className="ot-books-panel" data-testid="nt-books-panel">
          <div className="ot-books-head">
            <p className="ot-books-lead">
              A short synopsis of each book, from Matthew to Revelation, in our own words (not Scripture
              text).
            </p>
          </div>
          <div className="ot-books-groups">
            {groups.map((group) => (
              <details key={group.section} className="ot-books-group">
                <summary className="ot-books-summary">
                  <span>{group.section}</span>
                  <span className="ot-books-count">{group.books.length} {group.books.length === 1 ? "book" : "books"}</span>
                </summary>
                <ul className="ot-books-scroller">
                  {group.books.map((book) => (
                    <li key={book.slug} className="ot-book" data-testid={`nt-book-${book.slug}`}>
                      <div className="ot-book-top">
                        <h3 className="ot-book-name">
                          <HomeBookNameLink slug={book.slug} name={book.name} testId={`nt-book-focus-${book.slug}`} />
                        </h3>
                      </div>
                      <p className="ot-book-synopsis">{book.synopsis}</p>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
