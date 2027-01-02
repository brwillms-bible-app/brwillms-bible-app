"use client";

import { useState } from "react";

/** Phone and tablet Timeline finder: search eras and books. Jump pills sit beside it in the page. */
export function TimelineListFinder() {
  const [query, setQuery] = useState("");

  const apply = (value: string) => {
    setQuery(value);
    const q = value.trim().toLowerCase();
    const root = document.querySelector(".timeline-phone-prod");
    if (!root) return;
    const eras = [...root.querySelectorAll<HTMLElement>(".bible-era")];
    for (const era of eras) {
      const books = [...era.querySelectorAll<HTMLDetailsElement>("details.bible-era-book")];
      const eraText = (era.querySelector("h2, h3")?.textContent ?? "").toLowerCase();
      let any = !q || eraText.includes(q);
      for (const book of books) {
        const name = (book.querySelector("strong")?.textContent ?? "").toLowerCase();
        const match = !q || eraText.includes(q) || name.includes(q);
        book.hidden = !match;
        if (match && q) {
          book.open = true;
          any = true;
        }
      }
      era.hidden = Boolean(q) && !any;
    }
  };

  return (
    <div className="timeline-list-search">
      <label className="sr-only" htmlFor="timeline-list-search">Search eras and books</label>
      <input
        id="timeline-list-search"
        type="search"
        className="ws-search-input"
        placeholder="Search eras or books…"
        value={query}
        onChange={(e) => apply(e.target.value)}
        data-testid="timeline-list-search"
      />
    </div>
  );
}
