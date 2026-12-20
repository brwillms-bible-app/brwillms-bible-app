"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapPanel } from "@/components/MapPanel";
import { RouteMapCard } from "@/components/RouteMapCard";
import { NationsMap } from "@/components/scene/NationsMap";
import { trapTabKey } from "@/lib/focusTrap";
import type { AlbumMapEntry } from "@/lib/albumMedia";
import { maps, routes } from "@/lib/content";

/**
 * Popup overlay that shows one book map (with its journey routes) right over the Maps list,
 * so readers never lose their place in the list. Closes with the × button, a backdrop tap,
 * or Escape, and hands focus back to the card that opened it.
 */
export function AlbumMapPopup({ entry, onClose }: { entry: AlbumMapEntry; onClose: () => void }) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const closeCb = useRef(onClose);
  closeCb.current = onClose;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const body = document.body;
    const scrollY = window.scrollY;
    const saved = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    };
    // Lock the page behind the popup (position: fixed keeps iOS Safari from scrolling it).
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeCb.current();
        return;
      }
      trapTabKey(e, rootRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      body.style.overflow = saved.overflow;
      body.style.position = saved.position;
      body.style.top = saved.top;
      body.style.width = saved.width;
      window.scrollTo(0, scrollY);
      window.removeEventListener("keydown", onKey);
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, [mounted]);

  if (!mounted) return null;

  const hasMap = entry.mapId === "table-of-nations" || Boolean(maps[entry.mapId]);

  return createPortal(
    <div
      className="album-map-popup"
      data-testid="album-map-popup"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="album-map-popup-panel"
        ref={rootRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="album-map-popup-panel"
        data-map-id={entry.mapId}
      >
        <div className="album-map-popup-head">
          <div className="album-map-popup-titles">
            <p className="album-map-popup-book" data-testid="album-map-popup-book">
              {entry.bookName}
            </p>
            <h2 id={titleId} className="album-map-popup-title">
              {entry.title}
            </h2>
          </div>
          <button
            type="button"
            className="album-map-popup-close"
            ref={closeRef}
            onClick={onClose}
            aria-label="Close map"
            data-testid="album-map-popup-close"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="album-map-popup-body">
          {entry.blurb ? <p className="muted album-map-popup-blurb">{entry.blurb}</p> : null}
          {entry.mapId === "table-of-nations" ? (
            <NationsMap bookSlug={entry.bookSlug} />
          ) : maps[entry.mapId] ? (
            <MapPanel map={maps[entry.mapId]} mapId={entry.mapId} bookSlug={entry.bookSlug} />
          ) : null}
          {entry.routeIds.map((id) => (
            <RouteMapCard key={id} route={routes[id]} journeyRouteId={id} bookSlug={entry.bookSlug} />
          ))}
          {!hasMap && entry.routeIds.length === 0 ? <p className="muted">This map is not available yet.</p> : null}
          <p className="album-map-popup-read">
            <Link
              href={`/book/${entry.bookSlug}#hub-map`}
              className="hub-link"
              data-testid="album-map-open-book"
              onClick={onClose}
            >
              Read in {entry.bookName}
            </Link>
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
