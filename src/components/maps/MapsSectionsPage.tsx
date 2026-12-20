"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "@/app/maps/maps-sections.css";
import { AlbumMapPopup } from "@/components/collection/AlbumMapPopup";
import { findAlbumMap } from "@/components/collection/CollectionExplore";
import { albumMapsByBook, type AlbumMapEntry } from "@/lib/albumMedia";
import {
  DEFAULT_EXPANDED_BOOK,
  TESTAMENT_FILTERS,
  countVisibleMaps,
  filterMapsSections,
  firstBookWithMaps,
  mapCountsByTestament,
  mapSearchHintText,
  mapsByBibleSection,
  sectionsForTestament,
  testamentFilterForDeepLink,
  type TestamentFilter,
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
export function MapsSectionsPage({ standalone = true }: { standalone?: boolean } = {}) {
  // Standalone /maps uses an h1; inside My Album → Explore the page already has its own heading level, so use h2.
  const Heading = standalone ? "h1" : "h2";
  const books = useMemo(() => albumMapsByBook(), []);
  const sections = useMemo(() => mapsByBibleSection(books), [books]);

  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([DEFAULT_EXPANDED_BOOK]));
  const [testament, setTestament] = useState<TestamentFilter>("all");
  // "Coming soon" book lists: collapsed by default on phones (CSS), always shown on wider screens.
  const [soonOpen, setSoonOpen] = useState<Set<string>>(() => new Set());
  const testamentCounts = useMemo(() => mapCountsByTestament(sections), [sections]);
  const searching = query.trim().length > 0;
  const searched = useMemo(() => filterMapsSections(sections, query), [sections, query]);
  const filtered = useMemo(() => sectionsForTestament(searched, testament), [searched, testament]);
  const visibleCount = useMemo(() => countVisibleMaps(filtered), [filtered]);
  const searchedCount = useMemo(() => countVisibleMaps(searched), [searched]);
  const otherTestamentCount = searchedCount - visibleCount;
  const shownBooksWithMaps = useMemo(
    () =>
      sectionsForTestament(sections, testament)
        .flatMap((s) => s.books)
        .filter((b) => b.maps.length > 0)
        .map((b) => b.slug),
    [sections, testament],
  );
  const shownMapCount = testamentCounts[testament];

  const chooseTestament = (next: TestamentFilter) => {
    setTestament(next);
    if (next === "all") return;
    // If no book of that testament is open, open its first book with maps (Genesis / Luke)
    // so readers see maps right away instead of only collapsed rows.
    setExpanded((prev) => {
      const anyOpen = sectionsForTestament(sections, next)
        .flatMap((s) => s.books)
        .some((b) => b.maps.length > 0 && prev.has(b.slug));
      if (anyOpen) return prev;
      const first = firstBookWithMaps(sections, next);
      return first ? new Set(prev).add(first) : prev;
    });
  };

  // Popup state (same behavior as the shared Maps list: ?map=<id> / #<id> deep links, history back on close).
  const [openId, setOpenId] = useState<string | null>(null);
  const pushedRef = useRef(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const open = findAlbumMap(books, openId);

  useEffect(() => {
    const sync = () => {
      const found = findAlbumMap(books, mapKeyFromLocation());
      setOpenId(found ? found.id : null);
      if (found) {
        setExpanded((prev) => (prev.has(found.bookSlug) ? prev : new Set(prev).add(found.bookSlug)));
        setTestament((prev) => testamentFilterForDeepLink(sections, prev, found.bookSlug));
      }
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, [books, sections]);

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

  const toggleSoon = (id: string) =>
    setSoonOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allExpanded = shownBooksWithMaps.length > 0 && shownBooksWithMaps.every((slug) => expanded.has(slug));
  const toggleAll = () =>
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const slug of shownBooksWithMaps) {
        if (allExpanded) next.delete(slug);
        else next.add(slug);
      }
      return next;
    });

  let lastTestament = "";

  return (
    <div className="album-maps album-maps-standalone maps-sections" data-testid="album-explore-maps">
      <Heading className="album-explore-heading" id="album-maps-heading">
        Maps
      </Heading>
      <p className="muted">
        Every book map and journey route, arranged like the Bible book list. Open a book to see its maps, then tap a map to view it.
      </p>

      <div className="maps-testament-switch" role="radiogroup" aria-label="Show maps from" data-testid="maps-testament-switch">
        {TESTAMENT_FILTERS.map((option, index) => {
          const selected = testament === option.id;
          const count = testamentCounts[option.id];
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              className={`maps-testament-option${selected ? " is-selected" : ""}`}
              onClick={() => chooseTestament(option.id)}
              onKeyDown={(e) => {
                const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!dir) return;
                e.preventDefault();
                const target = TESTAMENT_FILTERS[(index + dir + TESTAMENT_FILTERS.length) % TESTAMENT_FILTERS.length]!;
                chooseTestament(target.id);
                const group = e.currentTarget.parentElement;
                const buttons = group ? [...group.querySelectorAll<HTMLButtonElement>('[role="radio"]')] : [];
                buttons[TESTAMENT_FILTERS.indexOf(target)]?.focus();
              }}
              data-testid={`maps-testament-filter-${option.id === "all" ? "all" : option.id === "Old Testament" ? "ot" : "nt"}`}
            >
              <span>{option.label}</span>
              <span className="maps-testament-option-count">{count}</span>
              <span className="sr-only"> {count === 1 ? "map" : "maps"}</span>
            </button>
          );
        })}
      </div>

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
              : `${shownMapCount} maps · ${shownBooksWithMaps.length} books`}
          </p>
          {!searching ? (
            <button
              type="button"
              className="maps-sections-expand-all"
              onClick={toggleAll}
              data-testid="maps-expand-all"
            >
              {allExpanded ? "Collapse all" : "Expand all"}
            </button>
          ) : null}
        </div>
      </div>

      {searching && filtered.length === 0 ? (
        <p className="maps-sections-empty muted" data-testid="maps-search-empty">
          No {testament === "all" ? "" : `${testament} `}maps match “{query.trim()}”. Try a place like {mapSearchHintText(testament)}, or a book name.
        </p>
      ) : null}
      {searching && testament !== "all" && otherTestamentCount > 0 ? (
        <p className="maps-other-testament muted" data-testid="maps-other-testament">
          {otherTestamentCount} more {otherTestamentCount === 1 ? "match" : "matches"} in the{" "}
          {testament === "Old Testament" ? "New Testament" : "Old Testament"}.{" "}
          <button type="button" className="maps-show-all" onClick={() => setTestament("all")} data-testid="maps-show-all-testaments">
            Show all testaments
          </button>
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
                {comingSoon.length > 0 ? (() => {
                  const soonListId = `maps-coming-soon-list-${section.id}`;
                  // While searching, matching coming-soon books always show so they surface clearly.
                  const soonIsOpen = searching || soonOpen.has(section.id);
                  const soonCount = `${comingSoon.length} ${comingSoon.length === 1 ? "book" : "books"}`;
                  return (
                    <div
                      className={`maps-coming-soon-group${soonIsOpen ? " is-open" : ""}${searching ? " is-searching" : ""}`}
                      data-testid={`maps-coming-soon-${section.id}`}
                    >
                      <button
                        type="button"
                        className="maps-coming-soon-toggle"
                        aria-expanded={soonIsOpen}
                        aria-controls={soonListId}
                        onClick={() => toggleSoon(section.id)}
                        data-testid={`maps-coming-soon-toggle-${section.id}`}
                      >
                        <span>
                          {withMaps.length > 0 || section.mapCount > 0 ? "Maps coming soon" : "Coming soon"} ({soonCount})
                        </span>
                        <span className="maps-coming-soon-chevron" aria-hidden="true">
                          ▾
                        </span>
                      </button>
                      <p className="maps-coming-soon" id={soonListId} data-testid={soonListId}>
                        {withMaps.length > 0 || section.mapCount > 0 ? <span className="maps-coming-soon-label maps-coming-soon-label-wide">Maps coming soon: </span> : null}
                        {comingSoon.map((b, i) => (
                          <span key={b.slug} className="maps-coming-soon-book" data-testid={`maps-coming-soon-book-${b.slug}`}>
                            {b.name}
                            {i < comingSoon.length - 1 ? <span aria-hidden="true"> · </span> : null}
                          </span>
                        ))}
                      </p>
                    </div>
                  );
                })() : null}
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
