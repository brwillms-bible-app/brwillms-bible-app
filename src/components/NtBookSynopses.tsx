"use client";


import { useState } from "react";
import { NT_BOOKS, NT_SECTIONS } from "@/lib/ntBooks";
import { HomeBookNameLink } from "@/components/HomeBookNameLink";

/** Collapsed New Testament row under the Old Testament overview. Each book name opens its book hub. */

export function NtBookSynopses() {
  const [open, setOpen] = useState(false);
  return (
    <section className="ot-books nt-books" aria-label="New Testament" data-testid="nt-books">
      <button
        type="button"
        className="ot-books-toggle"
        aria-expanded={open}
        aria-controls="nt-books-panel"
        onClick={() => setOpen((v) => !v)}
        data-testid="nt-books-toggle"
      >
        <span className="ot-books-toggle-label">New Testament: the Gospels</span>
        <span className="ot-books-chevron" aria-hidden="true">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open ? (
        <div id="nt-books-panel" className="ot-books-panel" data-testid="nt-books-panel">
          {NT_SECTIONS.map((section) => (
            <div key={section} className="ot-books-group">
              <p className="ot-books-summary">
                <span>{section}</span>
              </p>
              <ul className="ot-books-scroller">
                {NT_BOOKS.filter((b) => b.section === section).map((book) => (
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
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
