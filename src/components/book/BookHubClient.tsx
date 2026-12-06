"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { BookIndex } from "@/lib/books";
import type { MapInfo, MapRoute } from "@/lib/content";
import { SceneGrid } from "./SceneGrid";
import { CastList } from "./CastList";
import { JourneyOverviewMap } from "./JourneyOverviewMap";
import { DiscussionPrompts } from "./DiscussionPrompts";
import { HUB_SECTIONS, HubStickyNav, jumpToHubSection, type HubViewMode } from "./HubStickyNav";
import { OverviewExtras } from "./OverviewExtras";
import { ContinueCard } from "@/components/ContinueCard";
import { SceneProgressBar } from "@/components/SceneProgressBar";
import { scenesInStoryOrder } from "@/lib/books";
import { v1SceneSummaries, START_SCENE_ID } from "@/lib/continueProgress";
import { scopeLabelForBook } from "@/lib/v1Scope";
import { ChapterIndex } from "./ChapterIndex";


export function BookHubClient({
  book,
  map,
  mapId,
  overviewMaps,
  routes,
}: {
  book: BookIndex;
  map?: MapInfo;
  mapId?: string;
  overviewMaps?: { id: string; map: MapInfo }[];
  routes: { id: string; route: MapRoute }[];
}) {
  const scenes = useMemo(() => scenesInStoryOrder(book), [book]);
  const [highlighted, setHighlighted] = useState<string[]>([]);
  const [mode, setMode] = useState<HubViewMode>("overview");

  useEffect(() => {
    document.querySelector(".book-hub")?.setAttribute("data-hub-mode", mode);
  }, [mode]);

  // Coming back from the book timeline lands on /book/<slug>#hub-map: open that section (it is a closed
  // accordion in Overview) instead of leaving the reader at the top of the page.
  useEffect(() => {
    const open = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (HUB_SECTIONS.some((s) => s.id === id)) jumpToHubSection(id, { instant: true });
    };
    const t = window.setTimeout(open, 0);
    window.addEventListener("hashchange", open);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("hashchange", open);
    };
  }, []);


  const routesWithScenes = routes.map((r) => ({
    ...r,
    scene: scenes.find((s) => s.mapRouteId === r.id),
  }));

  const compact = mode === "overview";
  const isGenesis = book.slug === "genesis";
  const label = scopeLabelForBook(book.slug);
  const fallback =
    v1SceneSummaries().find((scene) => scene.id === (book.featuredSceneId ?? START_SCENE_ID)) ??
    v1SceneSummaries()[0];

  return (
    <>
      {/* Continue card and progress bar track the Genesis journey; other books use the home CTA. */}
      {isGenesis && fallback && <ContinueCard fallback={fallback} />}
      {isGenesis ? <SceneProgressBar /> : null}
      <div className="hub-sticky-stack">
        <HubStickyNav mode={mode} onModeChange={setMode} />
      </div>
      {book.slug === "luke" ? <ChapterIndex bookSlug={book.slug} bookName={book.name} lastChapter={24} listenThrough={12} /> : null}
      <p className="hub-bible-timeline-link">
        <Link href="/timeline" className="hub-link" data-testid="whole-bible-timeline-link">
          Whole Bible timeline
        </Link>
      </p>
      <SceneGrid scenes={scenes} highlightedIds={highlighted} compact={compact} bookSlug={book.slug} label={label} />
      {compact ? (
        <OverviewExtras
          book={book}
          map={map}
          mapId={mapId}
          overviewMaps={overviewMaps}
          routes={routesWithScenes}
          scenes={scenes}
          onHighlightScenes={(ids) => setHighlighted(ids)}
        />
      ) : (
        <>
          <CastList
            bookId={book.slug}
            people={book.cast}
            scenes={scenes}
            onHighlightScenes={(ids) => setHighlighted(ids)}
          />
          {map && <JourneyOverviewMap book={book} map={map} mapId={mapId} overviewMaps={overviewMaps} routes={routesWithScenes} scenes={scenes} />}
          <DiscussionPrompts prompts={book.discussions} scenes={scenes} objectives={book.intro.objectives} bookName={book.name} />
        </>
      )}
    </>
  );
}
