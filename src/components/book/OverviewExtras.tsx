"use client";

import { ExpandMark } from "@/components/ExpandMark";
import { Suspense, useMemo } from "react";
import { CastList } from "./CastList";
import { JourneyOverviewMap } from "./JourneyOverviewMap";
import { DiscussionPrompts } from "./DiscussionPrompts";
import { useCollectionProgress } from "@/components/collection/useCollectionProgress";
import { visibleCardsForBook, collectionCounts, scenesForBook } from "@/lib/cards";
import type { BookIndex } from "@/lib/books";
import type { MapInfo, MapRoute } from "@/lib/content";
import type { BookSceneEntry } from "@/lib/books";

function ProgressRing({ earned, total }: { earned: number; total: number }) {
  const size = 64;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = total ? Math.min(1, earned / total) : 0;
  return (
    <svg
      className="hub-progress-ring"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#e6d5b0"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#2f6f6a"
        strokeWidth={stroke}
        strokeDasharray={`${circ} ${circ}`}
        strokeDashoffset={circ * (1 - pct)}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="54%"
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="13"
        fontWeight="800"
        fill="currentColor"
      >
        {earned}/{total}
      </text>
    </svg>
  );
}

function CardsSummary({ bookId }: { bookId: string }) {
  const { completedSceneIds, ready } = useCollectionProgress(bookId);
  const counts = useMemo(() => {
    const cards = visibleCardsForBook(bookId);
    const scenes = scenesForBook(bookId);
    return collectionCounts(cards, completedSceneIds, scenes);
  }, [completedSceneIds, bookId]);
  if (!ready) return <p className="muted">Loading cards…</p>;
  return (
    <span className="overview-tile-head">
      <ProgressRing earned={counts.earned} total={counts.total} />
      <span>
        <strong>Cards</strong>
        <span className="muted">
          {" "}
          {counts.earned} of {counts.total} in your collection
          {counts.comingSoon > 0 ? ` · ${counts.comingSoon} coming soon` : ""}
        </span>
      </span>
    </span>
  );
}

export function OverviewExtras({
  book,
  map,
  mapId,
  overviewMaps,
  routes,
  scenes,
  onHighlightScenes,
}: {
  book: BookIndex;
  map?: MapInfo;
  mapId?: string;
  overviewMaps?: { id: string; map: MapInfo }[];
  routes: { id: string; route: MapRoute; scene?: BookSceneEntry }[];
  scenes: BookSceneEntry[];
  onHighlightScenes?: (ids: string[]) => void;
}) {
  const routeSummary =
    routes[0]?.route.stops.map((s) => s.name).join(" → ") ?? map?.title ?? "Journey map";

  return (
    <div className="overview-extras" data-testid="overview-extras">
      <details id="hub-cast" className="overview-accordion" data-testid="overview-tile-cards">
        <summary>
          <Suspense fallback={<span className="overview-tile-head"><strong>Cards</strong></span>}>
            <CardsSummary bookId={book.slug} />
          </Suspense>
          <ExpandMark />
        </summary>
        <CastList bookId={book.slug} people={book.cast} scenes={scenes} onHighlightScenes={onHighlightScenes} embedded />
      </details>

      {map ? (
        <details id="hub-map" className="overview-accordion" data-testid="overview-tile-map">
          <summary>
            <span className="overview-tile-head">
              <span className="overview-map-thumb" aria-hidden="true">
                <svg viewBox="0 0 64 40" width="72" height="44">
                  <rect width="64" height="40" rx="6" fill="#e6d5b0" />
                  <path
                    d="M8 28 C18 10, 28 32, 40 16 S56 10, 58 22"
                    fill="none"
                    stroke="#a5502e"
                    strokeWidth="2.5"
                    strokeDasharray="3 3"
                    strokeLinecap="round"
                  />
                  <circle cx="10" cy="26" r="3" fill="#2f6f6a" />
                  <circle cx="56" cy="20" r="3" fill="#c9a24a" />
                </svg>
              </span>
              <span>
                <strong>Map</strong>
                <span className="muted"> {routeSummary}</span>
              </span>
            </span>
            <ExpandMark />
          </summary>
          <JourneyOverviewMap book={book} map={map} mapId={mapId} overviewMaps={overviewMaps} routes={routes} scenes={scenes} embedded />
        </details>
      ) : null}

      {book.discussions.length > 0 ? (
        <details id="hub-discuss" className="overview-accordion" data-testid="overview-tile-notes">
          <summary>
            <span className="overview-tile-head">
              <strong>Go Deeper</strong>
              <span className="muted"> Tap to open</span>
            </span>
            <ExpandMark />
          </summary>
          <DiscussionPrompts
            prompts={book.discussions}
            scenes={scenes}
            objectives={book.intro.objectives}
            bookName={book.name}
            embedded
          />
        </details>
      ) : (
        <div id="hub-discuss" className="overview-accordion overview-notes-empty" data-testid="overview-tile-notes">
          <DiscussionPrompts
            prompts={book.discussions}
            scenes={scenes}
            objectives={book.intro.objectives}
            bookName={book.name}
            embedded
          />
        </div>
      )}
    </div>
  );
}
