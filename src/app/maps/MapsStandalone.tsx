"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlbumMapPopup } from "@/components/collection/AlbumMapPopup";
import { resolveReturnOrigin } from "@/lib/returnOrigin";
import { albumMapsByBook, type AlbumMapEntry } from "@/lib/albumMedia";

/** Find a map by its list id or its map id (deep links may use either, or "<bookSlug>/<mapId>"). */
export function findStandaloneMap(books: ReturnType<typeof albumMapsByBook>, key: string | null | undefined): AlbumMapEntry | undefined {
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

/** Standalone /maps page: every book map and journey route, each opening in an accessible popup. */
export function MapsStandalone() {
  const books = useMemo(() => albumMapsByBook(), []);
  const [openId, setOpenId] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<string>("all");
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
      {books.length > 1 ? (
        <nav className="list-jump-chips" aria-label="Filter maps by book" data-testid="maps-jump-chips">
          <button
            type="button"
            className={"list-jump-chip" + (activeGroup === "all" ? " is-active" : "")}
            aria-pressed={activeGroup === "all"}
            onClick={() => setActiveGroup("all")}
          >
            All books ({books.length})
          </button>
          {books.map((book) => (
            <button
              key={book.slug}
              type="button"
              className={"list-jump-chip" + (activeGroup === book.slug ? " is-active" : "")}
              aria-pressed={activeGroup === book.slug}
              onClick={() => setActiveGroup(book.slug)}
            >
              {book.name}
            </button>
          ))}
        </nav>
      ) : null}
      <div className="album-maps-layout is-popup-list">
        <ul className="album-map-list">
          {(activeGroup === "all" ? books : books.filter((b) => b.slug === activeGroup)).map((book) => (
            <li key={book.slug} id={"maps-book-" + book.slug} className="album-map-book">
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
