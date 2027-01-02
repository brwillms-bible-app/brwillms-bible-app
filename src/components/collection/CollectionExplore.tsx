"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { resolveReturnOrigin } from "@/lib/returnOrigin";
import { useEffect, useMemo, useRef, useState } from "react";
import { ImageLightbox } from "@/components/ImageLightbox";
import { AlbumMapPopup } from "@/components/collection/AlbumMapPopup";
import { CardSilhouette } from "@/components/collection/CardFrontArt";
import { albumProfileHref } from "@/lib/personLinks";
import "@/app/person-links.css";
import { BibleTimelineView } from "@/components/timeline/BibleTimelineView";
import { CollectionFamilyTree } from "@/components/collection/CollectionFamilyTree";
import { ExpandMark } from "@/components/ExpandMark";
import {
  ALBUM_EXPLORE_VIEWS,
  albumGenealogyScenes,
  albumMapCount,
  albumMapsByBook,
  albumPortraitCards,
  albumPortraitsByBook,
  type AlbumExploreView,
  type AlbumMapEntry,
} from "@/lib/albumMedia";
import {
  cardFrontVisual,
  cardState,
  sceneForCard,
  unlockTarget,
  type CollectionCard,
} from "@/lib/cards";

export type ExploreView = "home" | AlbumExploreView;

function PortraitTile({
  card,
  bookName,
  completedSceneIds,
  onOpen,
}: {
  card: CollectionCard;
  bookName: string;
  completedSceneIds: readonly string[];
  onOpen: (src: string, alt: string) => void;
}) {
  const state = cardState(card, completedSceneIds);
  const visual = cardFrontVisual(card);
  const scene = sceneForCard(card);
  const target = unlockTarget(card);
  const unlocked = state === "unlocked" && visual.kind === "photo";

  return (
    <li className="album-portrait-tile" data-testid={`album-portrait-${card.id}`}>
      {unlocked ? (
        <button
          type="button"
          className="album-portrait-open"
          onClick={() => onOpen(visual.src, `${card.title} portrait`)}
          aria-label={`View ${card.title} portrait`}
        >
          <span className="album-portrait-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={visual.src} srcSet={artSrcSet(visual.src)} sizes="240px" alt="" loading="lazy" decoding="async" style={{ objectPosition: visual.objectPosition }} />
          </span>
        </button>
      ) : (
        <span className="album-portrait-frame is-locked">
          <CardSilhouette />
        </span>
      )}
      <p className="album-portrait-caption">{card.title}</p>
      <p className="album-portrait-meta">
        {bookName ? <span>{bookName}</span> : null}
        {unlocked ? (
          scene?.status === "built" ? (
            <Link href={`/scene/${scene.id}`} className="hub-link">
              {scene.title}
            </Link>
          ) : null
        ) : target.kind === "coming-soon" ? (
          <span>Coming soon</span>
        ) : (
          <span>Unlock in {target.label}</span>
        )}
      </p>
      {albumProfileHref(card) ? (
        <Link
          href={albumProfileHref(card)!}
          className="person-profile-link"
          aria-label={`View ${card.title} profile`}
          data-testid={`album-portrait-profile-${card.id}`}
        >
          View profile
        </Link>
      ) : null}
    </li>
  );
}

/** Find a map by its list id or its map id (deep links may use either). */
export function findAlbumMap(books: ReturnType<typeof albumMapsByBook>, key: string | null | undefined): AlbumMapEntry | undefined {
  if (!key) return undefined;
  const all = books.flatMap((book) => book.maps);
  const direct = all.find((item) => item.id === key) ?? all.find((item) => item.mapId === key);
  if (direct) return direct;
  // Jump search links use "<bookSlug>/<mapId>".
  const slash = key.indexOf("/");
  if (slash > 0) {
    const slug = key.slice(0, slash);
    const mapId = key.slice(slash + 1);
    return all.find((item) => item.bookSlug === slug && item.mapId === mapId);
  }
  return undefined;
}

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

export function AlbumMaps({ standalone = false }: { standalone?: boolean } = {}) {
  const books = useMemo(() => albumMapsByBook(), []);
  const [openId, setOpenId] = useState<string | null>(null);
  const pushedRef = useRef(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const open = findAlbumMap(books, openId);

  // Deep links: /maps?map=<id>, /collection?tab=explore&view=maps&map=<id>, or #<id> opens that map's popup.
  useEffect(() => {
    const sync = () => {
      const found = findAlbumMap(books, mapKeyFromLocation());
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
    // Deep-linked map (?map=) opened from another page (e.g. Jump search) with ?from=: closing returns
    // straight to that page instead of leaving the reader on the Maps list (back-navigation rule).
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

  const Heading = standalone ? "h1" : "h2";

  return (
    <div className={`album-maps${standalone ? " album-maps-standalone" : ""}`} data-testid="album-explore-maps">
      <Heading className="album-explore-heading" id="album-maps-heading">
        Maps
      </Heading>
      <p className="muted">
        All the book maps and journey routes, collected here so you can browse them apart from reading. Open a map, then jump to its book if you want to read beside it.
      </p>
      <div className="album-maps-layout is-popup-list">
        <ul className="album-map-list">
          {books.map((book) => (
            <li key={book.slug} className="album-map-book">
              <h3 className="album-map-book-title">{book.name}</h3>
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

function AlbumPortraits({ completedSceneIds }: { completedSceneIds: readonly string[] }) {
  const groups = useMemo(() => albumPortraitsByBook(), []);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  return (
    <div className="album-portraits" data-testid="album-explore-portraits">
      <h2 className="album-explore-heading" id="album-portraits-heading">
        Portraits
      </h2>
      <p className="muted">
        People of the story. Earned portraits can be opened full size; names and unlock hints sit under the picture, never on it. Locked portraits stay as silhouettes until you read their scene.
      </p>
      {groups.map((group) => (
        <section key={group.slug} className="album-portrait-shelf" aria-labelledby={`album-portraits-${group.slug}`}>
          <h3 id={`album-portraits-${group.slug}`} className="album-map-book-title">
            {group.name}
          </h3>
          <ul className="album-portrait-grid">
            {group.cards.map((card) => (
              <PortraitTile
                key={card.id}
                card={card}
                bookName={group.name}
                completedSceneIds={completedSceneIds}
                onOpen={(src, alt) => setLightbox({ src, alt })}
              />
            ))}
          </ul>
        </section>
      ))}
      {lightbox ? <ImageLightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} /> : null}
    </div>
  );
}

function AlbumGenealogy({ completedSceneIds }: { completedSceneIds: readonly string[] }) {
  const scenes = useMemo(() => albumGenealogyScenes(), []);

  return (
    <div className="album-genealogy" data-testid="album-explore-genealogy">
      <h2 className="album-explore-heading" id="album-genealogy-heading">
        Genealogy
      </h2>
      <p className="muted">
        The family-line paintings from Genesis, shown in full below their titles. The interactive family tree is below, and each family member&apos;s character card shows it too.
      </p>
      <details className="album-genealogy-tree" data-testid="album-genealogy-tree">
        <summary className="album-card-family-toggle" data-testid="album-open-family-tree">
          <span>Family Tree</span>
          <ExpandMark />
        </summary>
        <CollectionFamilyTree completedSceneIds={completedSceneIds} />
      </details>
      <ul className="album-genealogy-list">
        {scenes.map((scene) => (
          <li key={scene.id} className="album-genealogy-item" data-testid={`album-genealogy-${scene.id}`}>
            <h3>{scene.title}</h3>
            <p className="muted">
              {scene.bookName} · {scene.reference}
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={scene.image} srcSet={artSrcSet(scene.image)} sizes="(max-width: 640px) 100vw, 480px" alt={scene.title} className="album-genealogy-art" loading="lazy" decoding="async" />
            <p>
              <Link href={scene.href} className="hub-link">
                Open the {scene.title} scene
              </Link>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ExploreHome({ onOpen }: { onOpen: (view: AlbumExploreView) => void }) {
  const maps = albumMapCount();
  const portraits = albumPortraitCards().length;
  const genealogy = albumGenealogyScenes().length;
  const counts: Record<AlbumExploreView, string> = {
    maps: maps === 1 ? "1 map" : `${maps} maps`,
    timeline: "Whole Bible",
    portraits: portraits === 1 ? "1 portrait" : `${portraits} portraits`,
    genealogy: genealogy === 1 ? "1 painting" : `${genealogy} paintings`,
  };

  return (
    <div className="album-explore-home" data-testid="album-explore-home">
      <h2 className="album-explore-heading">Explore</h2>
      <p className="album-explore-lede muted">
        Maps, the whole-Bible timeline, portraits, and genealogy paintings — here in My Album, apart from the reading itself. Your earned cards stay on the Cards tab.
      </p>
      <div className="album-explore-doors">
        {ALBUM_EXPLORE_VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="album-explore-door"
            data-testid={`album-explore-door-${item.id}`}
            onClick={() => onOpen(item.id)}
          >
            <strong>{item.label}</strong>
            <span className="album-explore-door-count">{counts[item.id]}</span>
            <span className="muted">{item.blurb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function CollectionExplore({
  view,
  completedSceneIds,
  onViewChange,
  onOpenFamilyTree,
}: {
  view: ExploreView;
  completedSceneIds: readonly string[];
  onViewChange: (view: ExploreView) => void;
  onOpenFamilyTree: () => void;
}) {
  return (
    <div className="album-explore" data-testid="collection-panel-explore">
      <div className="album-explore-nav" role="tablist" aria-label="Explore in My Album">
        <button
          type="button"
          role="tab"
          className={`chip${view === "home" ? " active" : ""}`}
          aria-selected={view === "home"}
          data-testid="album-explore-tab-home"
          onClick={() => onViewChange("home")}
        >
          Overview
        </button>
        {ALBUM_EXPLORE_VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            className={`chip${view === item.id ? " active" : ""}`}
            aria-selected={view === item.id}
            data-testid={`album-explore-tab-${item.id}`}
            onClick={() => onViewChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {view === "home" ? <ExploreHome onOpen={onViewChange} /> : null}
      {view === "maps" ? <AlbumMaps /> : null}
      {view === "timeline" ? (
        <div data-testid="album-explore-timeline">
          <BibleTimelineView variant="embedded" />
        </div>
      ) : null}
      {view === "portraits" ? <AlbumPortraits completedSceneIds={completedSceneIds} /> : null}
      {view === "genealogy" ? <AlbumGenealogy completedSceneIds={completedSceneIds} /> : null}
    </div>
  );
}
