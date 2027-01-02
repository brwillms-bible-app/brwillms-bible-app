"use client";

import Link from "next/link";
import { useRef } from "react";
import { AlbumMapPopup } from "@/components/collection/AlbumMapPopup";
import { resolveReturnOrigin } from "@/lib/returnOrigin";
import { useEffect, useMemo, useState } from "react";
import { MapPanel } from "@/components/MapPanel";
import { ExpandMark } from "@/components/ExpandMark";
import { NationsMap } from "@/components/scene/NationsMap";
import { albumMapsByBook, type AlbumMapEntry } from "@/lib/albumMedia";
import { bookNumberForSlug } from "@/lib/bookSections";
import { maps } from "@/lib/content";

/** Find a map by its list id or its map id (deep links may use either, or "<bookSlug>/<mapId>"). */
export function findStandaloneMap(
  books: ReturnType<typeof albumMapsByBook>,
  key: string | null | undefined,
): AlbumMapEntry | undefined {
  if (!key) return undefined;
  const all = books.flatMap((book) => book.maps);
  const direct = all.find((item) => item.id === key) ?? all.find((item) => item.mapId === key);
  if (direct) return direct;
  const slash = key.indexOf("/");
  if (slash > 0) {
    const slug = key.slice(0, slash);
    const mapId = key.slice(slash + 1);
    return all.find((item) => item.bookSlug === slug && item.mapId === mapId);
  }
  return undefined;
}

function mapKeyFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search).get("map");
  if (q) return q;
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash) return null;
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
}

function pickDefaultMap(books: ReturnType<typeof albumMapsByBook>): AlbumMapEntry | undefined {
  const genesis = books.find((b) => b.slug === "genesis")?.maps[0];
  if (genesis) return genesis;
  const acts = books.find((b) => b.slug === "acts")?.maps[0];
  if (acts) return acts;
  return books[0]?.maps[0];
}

type MapFilter = "all" | "ot" | "nt" | "journeys";

/** Standalone /maps master-detail workspace: searchable book & journey rail + live interactive map on load. */
function MapsWorkspace() {
  const books = useMemo(() => albumMapsByBook(), []);
  const defaultEntry = useMemo(() => pickDefaultMap(books), [books]);
  const [selectedId, setSelectedId] = useState<string | null>(() => defaultEntry?.id ?? null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<MapFilter>("all");
  const [mobileListOpen, setMobileListOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      const found = findStandaloneMap(books, mapKeyFromLocation());
      if (found) setSelectedId(found.id);
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, [books]);

  const active = useMemo(
    () => findStandaloneMap(books, selectedId) ?? defaultEntry,
    [books, selectedId, defaultEntry],
  );

  const activeBook = useMemo(
    () => (active ? books.find((b) => b.slug === active.bookSlug) : undefined),
    [books, active],
  );

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books
      .filter((book) => {
        const num = bookNumberForSlug(book.slug) ?? 1;
        if (filter === "ot" && num > 39) return false;
        if (filter === "nt" && num <= 39) return false;
        return true;
      })
      .map((book) => {
        const matchingMaps = book.maps.filter((m) => {
          if (filter === "journeys") {
            const hay = (m.title + " " + (m.blurb ?? "")).toLowerCase();
            if (!/journey|route|exodus|wilderness|mission|travel|way|path|flight|return|voyage/.test(hay)) {
              return false;
            }
          }
          if (!q) return true;
          const hay = (book.name + " " + m.title + " " + (m.blurb ?? "")).toLowerCase();
          return hay.includes(q);
        });
        return { ...book, maps: matchingMaps };
      })
      .filter((book) => book.maps.length > 0);
  }, [books, query, filter]);

  const totalMapCount = useMemo(() => books.reduce((sum, b) => sum + b.maps.length, 0), [books]);

  const selectMap = (item: AlbumMapEntry) => {
    setSelectedId(item.id);
    setMobileListOpen(false);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1199px)").matches) {
      window.requestAnimationFrame(() => {
        document.querySelector('[data-testid="maps-live-stage"]')?.scrollIntoView({ block: "start" });
      });
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("map", item.id);
      url.hash = "";
      window.history.replaceState(window.history.state, "", url);
    }
  };

  return (
    <div className="ws-shell ws-maps" data-testid="album-explore-maps">
      <header className="ws-header">
        <div>
          <p className="ws-eyebrow">Interactive Atlas</p>
          <h1 className="ws-title" id="album-maps-heading">Maps</h1>
        </div>
        <p className="ws-lede">
          {totalMapCount} maps and journey routes across {books.length} books.
        </p>
      </header>

      <div className="ws-mobile-picker-bar">
        <button
          type="button"
          className="ws-mobile-picker-btn"
          aria-expanded={mobileListOpen}
          onClick={() => setMobileListOpen((v) => !v)}
          data-testid="maps-mobile-picker-toggle"
        >
          <span>
            <strong>{active ? active.bookName : "Choose a map"}</strong>
            {active ? <span className="ws-mobile-picker-sub"> · {active.title}</span> : null}
          </span>
          <span aria-hidden="true">{mobileListOpen ? "Close ▲" : "Switch map ▾"}</span>
        </button>
      </div>

      <div className="ws-grid ws-grid-2col">
        <aside
          className={"ws-rail" + (mobileListOpen ? " is-mobile-open" : "")}
          aria-label="Books and journey maps"
          data-testid="maps-rail"
        >
          <div className="ws-rail-controls">
            <label className="sr-only" htmlFor="maps-rail-search">Search maps and books</label>
            <input
              id="maps-rail-search"
              type="search"
              className="ws-search-input"
              placeholder="Search books or journeys…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              data-testid="maps-search-input"
            />
            <div className="ws-filter-pills" role="group" aria-label="Filter maps" data-testid="maps-jump-chips">
              {(
                [
                  ["all", "All"],
                  ["ot", "Old T."],
                  ["nt", "New T."],
                  ["journeys", "Journeys"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={"ws-filter-pill" + (filter === id ? " is-active" : "")}
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="ws-rail-list" role="region" aria-label="Available maps">
            {filteredBooks.length === 0 ? (
              <p className="ws-empty">No maps match “{query}”.</p>
            ) : (
              ([
                ["ot", "Old Testament", (slug: string) => (bookNumberForSlug(slug) ?? 0) < 40],
                ["nt", "New Testament", (slug: string) => (bookNumberForSlug(slug) ?? 0) >= 40],
              ] as const).map(([tid, label, keep]) => {
                const groupBooks = filteredBooks.filter((book) => keep(book.slug));
                if (groupBooks.length === 0) return null;
                const opened = Boolean(query.trim() || filter !== "all");
                return (
              <details key={tid + (opened ? "-match" : "")} className="ws-rail-group pt-list-group pt-list-testament" id={"maps-testament-" + tid} open={opened ? true : undefined}>
                <summary className="ws-rail-group-title pt-list-summary">
                  <span>{label}</span>
                  <span className="pt-list-summary-end">
                    <span className="ws-rail-count">{groupBooks.length}</span>
                    <ExpandMark />
                  </span>
                </summary>
                <div className="pt-list-nest">
              {groupBooks.map((book) => (
                <details key={book.slug + (query.trim() || filter !== "all" ? "-match" : "")} className="ws-rail-group pt-list-group" id={"maps-book-" + book.slug} open={query.trim() || filter !== "all" ? true : undefined}>
                  <summary className="ws-rail-group-title pt-list-summary">
                    <span>{book.name}</span>
                    <span className="pt-list-summary-end">
                      <span className="ws-rail-count">{book.maps.length}</span>
                      <ExpandMark />
                    </span>
                  </summary>
                  <ul className="ws-rail-items">
                    {book.maps.map((item) => {
                      const isActive = active?.id === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            className={"ws-rail-item" + (isActive ? " is-active" : "")}
                            aria-current={isActive ? "true" : undefined}
                            data-testid={"album-map-pick-" + item.id}
                            onClick={() => selectMap(item)}
                          >
                            <span className="ws-rail-item-title">{item.title}</span>
                            {item.blurb ? <span className="ws-rail-item-sub">{item.blurb}</span> : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              ))}
                </div>
              </details>
                );
              })
            )}
          </div>
        </aside>

        <section className="ws-stage" aria-label="Active map workspace" data-testid="maps-live-stage">
          {active ? (
            <>
              <div className="ws-stage-bar">
                <div className="ws-stage-heading">
                  <span className="ws-badge">{active.bookName}</span>
                  <h2 className="ws-stage-title">{active.title}</h2>
                </div>
                <div className="ws-stage-actions">
                  <Link href={"/book/" + active.bookSlug + "?from=maps"} className="ws-action-link">
                    Read {active.bookName} →
                  </Link>
                </div>
              </div>

              {activeBook && activeBook.maps.length > 1 ? (
                <div className="ws-sibling-tabs" role="tablist" aria-label={"Maps in " + active.bookName}>
                  {activeBook.maps.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={m.id === active.id}
                      className={"ws-sibling-tab" + (m.id === active.id ? " is-active" : "")}
                      onClick={() => selectMap(m)}
                    >
                      {m.title}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="ws-map-host" data-testid="maps-live-panel" data-map-id={active.mapId}>
                {active.mapId === "table-of-nations" ? (
                  <NationsMap key={active.id} bookSlug={active.bookSlug} />
                ) : maps[active.mapId] ? (
                  <MapPanel
                    key={active.id}
                    map={maps[active.mapId]}
                    mapId={active.mapId}
                    bookSlug={active.bookSlug}
                    browseAllPlaces
                  />
                ) : (
                  <p className="ws-empty">This map is being prepared.</p>
                )}
              </div>
            </>
          ) : (
            <p className="ws-empty">No maps are available yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}

/** Standalone /maps page: every book map and journey route, each opening in an accessible popup. */
/** Production /maps list (phone & narrow screens < 1200px): every book map and journey route, each opening in the accessible popup. */
function MapsPhoneList() {
  const books = useMemo(() => albumMapsByBook(), []);
  const [openId, setOpenId] = useState<string | null>(null);
  const pushedRef = useRef(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const open = findStandaloneMap(books, openId);

  useEffect(() => {
    const sync = () => {
      const found = findStandaloneMap(books, mapKeyFromLocation());
      setOpenId(found ? found.id : null);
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
    if (!pushedRef.current && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const from = params.get("from");
      const target = from ? resolveReturnOrigin(from, params.get("via")) : undefined;
      if (target && target.href.split(/[?#]/)[0] !== window.location.pathname) {
        setOpenId(null);
        window.location.assign(target.href);
        return;
      }
    }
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

  return (
    <div className="album-maps album-maps-standalone" data-testid="album-explore-maps">
      <h1 className="album-explore-heading" id="album-maps-heading">
        Maps
      </h1>
      <p className="muted">
        All the book maps and journey routes, collected here so you can browse them apart from reading. Open a map, then jump to its book if you want to read beside it.
      </p>
      <div className="album-maps-layout is-popup-list">
        <ul className="album-map-list">
          {books.map((book) => (
            <li key={book.slug} className="album-map-book">
              <h2 className="album-map-book-title">{book.name}</h2>
              <ul>
                {book.maps.map((item) => (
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
            </li>
          ))}
        </ul>
        {books.length === 0 ? <p className="muted">No maps are available yet.</p> : null}
      </div>
      {open ? <AlbumMapPopup entry={open} onClose={closeMap} /> : null}
    </div>
  );
}

/**
 * /maps: below 1200px the calm production map list (Barry, Dec 21, 2026: only wide and ultra-wide
 * formats change for now); at >= 1200px the live master-detail Maps workspace.
 */
export function MapsStandalone() {
  return (
    <>
      <div className="phone-prod-only maps-phone-prod" data-testid="maps-phone-prod">
        <MapsPhoneList />
      </div>
      <div className="wide-dash-only maps-wide-dash" data-testid="maps-wide-dash">
        <MapsWorkspace />
      </div>
    </>
  );
}
