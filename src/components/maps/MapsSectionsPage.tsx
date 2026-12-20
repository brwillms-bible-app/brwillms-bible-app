"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlbumMapPopup } from "@/components/collection/AlbumMapPopup";
import { findAlbumMap } from "@/components/collection/CollectionExplore";
import { albumMapsByBook, type AlbumMapEntry } from "@/lib/albumMedia";
import {
  DEFAULT_EXPANDED_BOOK,
  countVisibleMaps,
  filterMapsSections,
  mapsByBibleSection,
} from "@/lib/mapsSections";

function mapKeyFromLocation(): string | null {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("map");
  if (q) return q;
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash) return null;
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
}

function mapCountLabel(n: number): string {
  return `${n} ${n === 1 ? "map" : "maps"}`;
}

/**
 * Standalone /maps page: Bible sections (like the book list) with expandable book rows,
 * Genesis open by default, subtle "Maps coming soon" placeholders, and a search bar.
 * Each map card still opens that single map in the GB-360 popup.
 */
export function MapsSectionsPage() {
  const books = useMemo(() => albumMapsByBook(), []);
  const sections = useMemo(() => mapsByBibleSection(books), [books]);
  const booksWithMaps = useMemo(
    () => sections.flatMap((s) => s.books).filter((b) => b.maps.length > 0).map((b) => b.slug),
    [sections],
  );
  const totalMaps = useMemo(() => books.reduce((n, b) => n + b.maps.length, 0), [books]);

  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([DEFAULT_EXPANDED_BOOK]));
  const searching = query.trim().length > 0;
  const filtered = useMemo(() => filterMapsSections(sections, query), [sections, query]);
  const visibleCount = useMemo(() => countVisibleMaps(filtered), [filtered]);

  // Popup state (same behavior as the shared Maps list: ?map=<id> / #<id> deep links, history back on close).
  const [openId, setOpenId] = useState<string | null>(null);
  const pushedRef = useRef(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const open = findAlbumMap(books, openId);

  useEffect(() => {
    const sync = () => {
      const found = findAlbumMap(books, mapKeyFromLocation());
      setOpenId(found ? found.id : null);
      if (found) setExpanded((prev) => (prev.has(found.bookSlug) ? prev : new Set(prev).add(found.bookSlug)));
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, [books]);

  const openMap = (item: AlbumMapEntry, button: HTMLButtonElement) => {
    openerRef.current = button;
    setOpenId(item.id);
    const url = new URL(window.location.href);
    url.searchParams.set("map", item.id);
    url.hash = "";
    window.history.pushState({ albumMapPopup: true }, "", url);
    pushedRef.current = true;
  };

  const closeMap = () => {
    setOpenId(null);
    if (pushedRef.current) {
      pushedRef.current = false;
      window.history.back();
    } else {
      const url = new URL(window.location.href);
      url.searchParams.delete("map");
      url.hash = "";
      window.history.replaceState(window.history.state, "", url);
    }
    const opener = openerRef.current;
    if (opener && document.contains(opener)) window.setTimeout(() => opener.focus({ preventScroll: true }), 0);
  };

  const toggleBook = (slug: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });

  const allExpanded = booksWithMaps.length > 0 && booksWithMaps.every((slug) => expanded.has(slug));

  let lastTestament = "";

  return (
    <div className="album-maps album-maps-standalone maps-sections" data-testid="album-explore-maps">
      <h1 className="album-explore-heading" id="album-maps-heading">
        Maps
      </h1>
      <p className="muted">
        Every book map and journey route, arranged like the Bible book list. Open a book to see its maps, then tap a map to view it.
      </p>

      <div className="maps-sections-toolbar">
        <label className="maps-sections-search">
          <span className="sr-only">Search maps by map name, book, or place</span>
          <svg className="maps-sections-search-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search maps, books, or places (e.g. Galilee)"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="maps-search"
          />
          {query ? (
            <button type="button" className="maps-sections-search-clear" onClick={() => setQuery("")} aria-label="Clear search" data-testid="maps-search-clear">
              <span aria-hidden="true">×</span>
            </button>
          ) : null}
        </label>
        <div className="maps-sections-actions">
          <p className="maps-sections-summary muted" aria-live="polite" data-testid="maps-search-summary">
            {searching
              ? `${visibleCount} ${visibleCount === 1 ? "map" : "maps"} match “${query.trim()}”`
              : `${totalMaps} maps · ${booksWithMaps.length} books`}
          </p>
          {!searching ? (
            <button
              type="button"
              className="maps-sections-expand-all"
              onClick={() => setExpanded(allExpanded ? new Set() : new Set(booksWithMaps))}
              data-testid="maps-expand-all"
            >
              {allExpanded ? "Collapse all" : "Expand all"}
            </button>
          ) : null}
        </div>
      </div>

      {searching && filtered.length === 0 ? (
        <p className="maps-sections-empty muted" data-testid="maps-search-empty">
          No maps match “{query.trim()}”. Try a place like Galilee, Sinai, or Egypt, or a book name.
        </p>
      ) : null}

      <div className="maps-sections-list" data-testid="maps-sections-list">
        {filtered.map((section) => {
          const showTestament = section.testament !== lastTestament;
          lastTestament = section.testament;
          const withMaps = section.books.filter((b) => b.visibleMaps.length > 0);
          const comingSoon = section.books.filter((b) => b.maps.length === 0 && b.comingSoonMatch);
          return (
            <div key={section.id} className="maps-testament-block">
              {showTestament ? (
                <h2 className="maps-testament-heading" data-testid={`maps-testament-${section.testament === "Old Testament" ? "ot" : "nt"}`}>
                  {section.testament}
                </h2>
              ) : null}
              <section
                className={`maps-section${section.mapCount === 0 ? " is-coming-soon" : ""}`}
                aria-labelledby={`maps-section-${section.id}`}
                data-testid={`maps-section-${section.id}`}
                data-map-count={section.mapCount}
              >
                <h3 className="maps-section-heading" id={`maps-section-${section.id}`}>
                  <span>{section.section}</span>
                  <span className="maps-section-count">
                    {section.mapCount > 0 ? mapCountLabel(section.mapCount) : "Maps coming soon"}
                  </span>
                </h3>
                {withMaps.length > 0 ? (
                  <ul className="maps-book-rows">
                    {withMaps.map((book) => {
                      const isOpen = searching || expanded.has(book.slug);
                      const panelId = `maps-book-panel-${book.slug}`;
                      return (
                        <li key={book.slug} className={`maps-book${isOpen ? " is-open" : ""}`} data-testid={`maps-book-${book.slug}`}>
                          <button
                            type="button"
                            className="maps-book-toggle"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => {
                              if (!searching) toggleBook(book.slug);
                            }}
                            data-testid={`maps-book-toggle-${book.slug}`}
                          >
                            <span className="maps-book-name">{book.name}</span>
                            <span className="maps-book-count">
                              {searching && book.visibleMaps.length !== book.maps.length
                                ? `${book.visibleMaps.length} of ${mapCountLabel(book.maps.length)}`
                                : mapCountLabel(book.maps.length)}
                            </span>
                            <span className="maps-book-chevron" aria-hidden="true">
                              ▾
                            </span>
                          </button>
                          {isOpen ? (
                            <ul className="maps-book-panel" id={panelId} data-testid={panelId}>
                              {book.visibleMaps.map((item) => (
                                <li key={item.id} id={item.id}>
                                  <button
                                    type="button"
                                    className={`album-map-item${open?.id === item.id ? " is-active" : ""}`}
                                    aria-haspopup="dialog"
                                    aria-expanded={open?.id === item.id}
                                    data-testid={`album-map-pick-${item.id}`}
                                    onClick={(e) => openMap(item, e.currentTarget)}
                                  >
                                    <strong>{item.title}</strong>
                                    {item.blurb ? <span className="muted">{item.blurb}</span> : null}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {comingSoon.length > 0 ? (
                  <p className="maps-coming-soon" data-testid={`maps-coming-soon-${section.id}`}>
                    {withMaps.length > 0 || section.mapCount > 0 ? <span className="maps-coming-soon-label">Maps coming soon: </span> : null}
                    {comingSoon.map((b, i) => (
                      <span key={b.slug} className="maps-coming-soon-book" data-testid={`maps-coming-soon-book-${b.slug}`}>
                        {b.name}
                        {i < comingSoon.length - 1 ? <span aria-hidden="true"> · </span> : null}
                      </span>
                    ))}
                  </p>
                ) : null}
              </section>
            </div>
          );
        })}
      </div>
      {books.length === 0 ? <p className="muted">No maps are available yet.</p> : null}
      {open ? <AlbumMapPopup entry={open} onClose={closeMap} /> : null}
    </div>
  );
}
