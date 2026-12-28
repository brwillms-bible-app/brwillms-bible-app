"use client";

import { ExpandMark } from "@/components/ExpandMark";
import { isGodOrLordPerson } from "@/lib/divinePeople";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  cardFrontVisual,
  cardState,
  albumCardCounts,
  groupCardsByBook,
  preferCollectionBook,
  sceneForCard,
  scenesForBook,
  unlockSceneIdFor,
  visibleCardsForBook,
  type CollectionCard,
} from "@/lib/cards";
import { useCollectionProgress } from "./useCollectionProgress";
import type { BookSceneEntry } from "@/lib/books";
import { TradingCard } from "./TradingCard";
import { albumProfileHref } from "@/lib/personLinks";
import "@/app/person-links.css";
import { groupForBookPicker } from "@/lib/bookSections";
import {
  ALBUM_TYPE_CHIPS,
  INITIAL_SHELF_STATE,
  collapseAllShelves,
  defaultOpenShelfSlug,
  expandAllShelves,
  filterCardsByAlbumType,
  isShelfOpen,
  shelfCounts,
  shelfCountText,
  shelfStateForPickedBook,
  toggleShelf,
  type AlbumTypeFilter,
} from "@/lib/albumShelves";
import { UnlockReveal } from "./UnlockReveal";
import { CommandmentsShelf, COMMANDMENTS_SHELF_SLUG } from "@/components/commandments/CommandmentsShelf";
import { ImageLightbox } from "@/components/ImageLightbox";
import { cardsForUnlockRevealDemo } from "@/lib/unlockReveal";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FavoriteVerses } from "@/components/collection/FavoriteVerses";
import { CollectionFamilyTree } from "@/components/collection/CollectionFamilyTree";
import { CollectionExplore, type ExploreView } from "@/components/collection/CollectionExplore";
import { MyReflections } from "./MyReflections";
import { readAllReflections } from "@/lib/reflectionStorage";
import { type SavedReflection } from "@/lib/reflections";
import { readActiveBook } from "@/lib/activeBook";
import { bookSlug, localDateStamp, readReadingPlan, resolveTodayReading } from "@/lib/readingPlans";

type CollectionSection = "cards" | "favorites" | "family-tree" | "explore";

function sectionFromSearch(raw: string | null): CollectionSection {
  if (raw === "favorites" || raw === "family-tree" || raw === "explore") return raw;
  return "cards";
}

function exploreViewFromSearch(raw: string | null): ExploreView {
  if (raw === "maps" || raw === "timeline" || raw === "portraits" || raw === "genealogy") return raw;
  return "home";
}


function sceneMeta(card: CollectionCard) {
  const scene = sceneForCard(card);
  return {
    title: scene?.title ?? card.passageRef,
    href: scene?.status === "built" ? `/scene/${scene.id}` : undefined,
  };
}

function Shelf({
  title,
  headingId,
  cards,
  completedSceneIds,
  scenes,
  open,
  onToggle,
  onOpen,
  onComingSoon,
  resetNonce = 0,
}: {
  title: string;
  headingId: string;
  cards: CollectionCard[];
  completedSceneIds: readonly string[];
  scenes: BookSceneEntry[];
  open: boolean;
  onToggle: () => void;
  onOpen: (card: CollectionCard) => void;
  onComingSoon: () => void;
  resetNonce?: number;
}) {
  if (cards.length === 0) return null;
  const counts = shelfCounts(cards, completedSceneIds, scenes);
  const panelId = `${headingId}-panel`;
  return (
    <section
      className={`collection-shelf${open ? " is-open" : " is-collapsed"}`}
      aria-labelledby={headingId}
      data-testid={headingId}
      data-open={open ? "true" : "false"}
    >
      <h2 id={headingId}>
        <button
          type="button"
          className="collection-shelf-toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          data-testid={`${headingId}-toggle`}
        >
          <span className="collection-shelf-label">
            <span className="collection-shelf-name">{title}</span>
            <span className="collection-shelf-count" data-testid={`${headingId}-count`}>
              {" · "}
              {shelfCountText(counts)}
            </span>
          </span>
          <ExpandMark expanded={open} />
        </button>
      </h2>
      <div id={panelId} className="collection-shelf-panel" role="region" aria-labelledby={headingId} hidden={!open}>
        {open ? (
          <ul className="collection-grid">
            {cards.map((card) => {
              const state = cardState(card, completedSceneIds);
              const meta = sceneMeta(card);
              return (
                <li key={card.id}>
                  <TradingCard
                    card={card}
                    state={state}
                    sceneTitle={meta.title}
                    sceneHref={meta.href}
                    resetNonce={resetNonce}
                    onActivate={() => {
                      if (state === "unlocked") onOpen(card);
                    }}
                    onComingSoon={onComingSoon}
                  />
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export function CollectionClient({ bookId = "all" }: { bookId?: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const section = sectionFromSearch(searchParams.get("tab"));
  const exploreView = exploreViewFromSearch(searchParams.get("view"));
  const { completedSceneIds, ready, reset, recordCompletedScenes, showDevTools, revealDemo } = useCollectionProgress(bookId);
  const cards = useMemo(() => visibleCardsForBook(bookId).filter((card) => !isGodOrLordPerson(card.characterId ?? card.id, card.title)), [bookId]);
  const scenes = useMemo(() => scenesForBook(bookId), [bookId]);
  const [preferredBook, setPreferredBook] = useState<string | undefined>(undefined);
  const bookGroups = useMemo(() => preferCollectionBook(groupCardsByBook(cards), preferredBook), [cards, preferredBook]);
  const [selected, setSelected] = useState<CollectionCard | null>(null);
  const [faceResetNonce, setFaceResetNonce] = useState(0);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const [typeFilter, setTypeFilter] = useState<AlbumTypeFilter>("all");
  const [bookFilter, setBookFilter] = useState<string>("");
  const [shelfState, setShelfState] = useState(INITIAL_SHELF_STATE);
  const [comingSoon, setComingSoon] = useState(false);
  const [demoReveal, setDemoReveal] = useState(false);
  const [reflections, setReflections] = useState<SavedReflection[]>([]);
  const demoCards = useMemo(() => cardsForUnlockRevealDemo(bookId), [bookId]);

  useEffect(() => {
    if (!revealDemo.active) return;
    const sceneIds = [...new Set(demoCards.map((card) => unlockSceneIdFor(card)).filter((id): id is string => Boolean(id)))];
    if (sceneIds.length > 0) recordCompletedScenes(sceneIds);
    setDemoReveal(true);
  }, [revealDemo.active, demoCards, recordCompletedScenes]);

  useEffect(() => {
    setReflections(readAllReflections());
  }, []);

  useEffect(() => {
    const state = readReadingPlan();
    const today = resolveTodayReading(state, localDateStamp());
    const book = today.day?.passages[0]?.book;
    setPreferredBook(book ? bookSlug(book) : readActiveBook().slug);
  }, []);

  useEffect(() => {
    const cardId = searchParams.get("card");
    if (!cardId || !ready) return;
    const match = cards.find((card) => card.id === cardId);
    if (match && cardState(match, completedSceneIds) === "unlocked") setSelected(match);
  }, [searchParams, ready, cards, completedSceneIds]);

  useEffect(() => {
    if (!comingSoon) return;
    const t = window.setTimeout(() => setComingSoon(false), 4000);
    return () => window.clearTimeout(t);
  }, [comingSoon]);

  const closeDetail = () => {
    setSelected(null);
    setFaceResetNonce((n) => n + 1);
  };

  useEffect(() => {
    if (!selected || lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSelected(null);
      setFaceResetNonce((n) => n + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, lightbox]);

  const setSection = (next: CollectionSection) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "cards") params.delete("tab");
    else params.set("tab", next);
    if (next !== "explore") params.delete("view");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const setExploreView = (next: ExploreView) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "explore");
    if (next === "home") params.delete("view");
    else params.set("view", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  if (!ready) {
    return <p className="muted">Loading your album…</p>;
  }

  const visibleBookGroups = (bookFilter ? bookGroups.filter((group) => group.slug === bookFilter) : bookGroups)
    .map((group) => ({ ...group, cards: filterCardsByAlbumType(group.cards, typeFilter) }))
    .filter((group) => group.cards.length > 0);
  // The current book is already first in bookGroups (preferCollectionBook), so the first shelf shown is the one that starts open.
  const defaultShelf = defaultOpenShelfSlug(visibleBookGroups.map((group) => group.slug));
  const counts = albumCardCounts(completedSceneIds);

  const selectedMeta = selected ? sceneMeta(selected) : null;
  const selectedState = selected ? cardState(selected, completedSceneIds) : "locked";

  return (
    <div className="collection-page" data-testid="collection-page">
      {section === "cards" ? (
      <p className="collection-count" data-testid="collection-count" aria-live="polite" aria-atomic="true">
        {counts.earned} / {counts.total}
        <span className="muted">
          {" "}
          in your album
          {counts.comingSoon > 0 ? ` · ${counts.comingSoon} coming soon` : ""}
        </span>
      </p>
      ) : null}

      <div className="collection-sections" data-testid="collection-sections" role="tablist" aria-label="Album sections">
        {([
          { id: "cards", label: "Cards" },
          { id: "favorites", label: "Favorite verses" },
          { id: "family-tree", label: "Family Tree" },
          { id: "explore", label: "Explore" },
        ] as const).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={section === item.id}
            id={`collection-tab-${item.id}`}
            aria-controls={`collection-panel-${item.id}`}
            className={`chip${section === item.id ? " active" : ""}`}
            onClick={() => setSection(item.id)}
            data-testid={`collection-tab-${item.id}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === "cards" ? (
      <div role="tabpanel" id="collection-panel-cards" aria-labelledby="collection-tab-cards" data-testid="collection-panel-cards">
      <div className="collection-filters" data-testid="collection-filters">
        <div className="collection-filter-buttons" role="radiogroup" aria-label="Show cards">
          {ALBUM_TYPE_CHIPS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={typeFilter === item.id}
              className={`chip${typeFilter === item.id ? " active" : ""}`}
              onClick={() => setTypeFilter(item.id)}
              data-testid={`collection-filter-${item.id}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="collection-book-picker">
          <span>Book</span>
          <select
            value={bookFilter}
            onChange={(e) => {
              setBookFilter(e.target.value);
              setShelfState(shelfStateForPickedBook(e.target.value));
            }}
            data-testid="collection-book-picker"
          >
            <option value="">Choose a book…</option>
            {groupForBookPicker(bookGroups).map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.items.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="collection-shelf-actions" role="group" aria-label="Open or close every book">
          <button
            type="button"
            className="chip"
            onClick={() => setShelfState(expandAllShelves())}
            data-testid="collection-expand-all"
          >
            Expand all
          </button>
          <button
            type="button"
            className="chip"
            onClick={() => setShelfState(collapseAllShelves())}
            data-testid="collection-collapse-all"
          >
            Collapse all
          </button>
        </div>
      </div>

      {visibleBookGroups.length === 0 ? (
        <p className="muted" data-testid="collection-no-shelves">
          No cards of this kind yet.
        </p>
      ) : null}

      {visibleBookGroups.map((group) => (
        <Fragment key={group.slug}>
          <Shelf
            title={group.label}
            headingId={`collection-book-${group.slug}`}
            cards={group.cards}
            completedSceneIds={completedSceneIds}
            scenes={scenes}
            open={isShelfOpen(shelfState, group.slug, defaultShelf)}
            onToggle={() => setShelfState((prev) => toggleShelf(prev, group.slug, defaultShelf))}
            onOpen={setSelected}
            onComingSoon={() => setComingSoon(true)}
            resetNonce={faceResetNonce}
          />
          {/* The Ten Commandments set sits right after Exodus, the book it opens in. */}
          {group.slug === "exodus" && typeFilter === "all" ? (
            <CommandmentsShelf
              open={isShelfOpen(shelfState, COMMANDMENTS_SHELF_SLUG, defaultShelf)}
              onToggle={() => setShelfState((prev) => toggleShelf(prev, COMMANDMENTS_SHELF_SLUG, defaultShelf))}
            />
          ) : null}
        </Fragment>
      ))}

      {showDevTools && (
        <p className="collection-dev">
          <button type="button" className="hub-btn secondary" onClick={reset} data-testid="reset-progress">
            Reset preview collection
          </button>
          <span className="fineprint"> Preview control only.</span>
        </p>
      )}

      </div>
      ) : null}

      {section === "favorites" ? (
        <div role="tabpanel" id="collection-panel-favorites" aria-labelledby="collection-tab-favorites" data-testid="collection-panel-favorites">
          <FavoriteVerses />
        </div>
      ) : null}

      {section === "family-tree" ? (
        <div role="tabpanel" id="collection-panel-family-tree" aria-labelledby="collection-tab-family-tree" data-testid="collection-panel-family-tree">
          <CollectionFamilyTree completedSceneIds={completedSceneIds} />
        </div>
      ) : null}

      {section === "explore" ? (
        <div role="tabpanel" id="collection-panel-explore" aria-labelledby="collection-tab-explore">
          <CollectionExplore
            view={exploreView}
            completedSceneIds={completedSceneIds}
            onViewChange={setExploreView}
            onOpenFamilyTree={() => setSection("family-tree")}
          />
        </div>
      ) : null}

      <MyReflections items={reflections} />

      {comingSoon ? (
        <div className="collection-toast" role="status" data-testid="coming-soon-toast">
          Coming soon. This card does not have a scene or chapter to unlock yet.
          <button type="button" className="collection-toast-close" onClick={() => setComingSoon(false)} aria-label="Dismiss">
            Close
          </button>
        </div>
      ) : null}

      {demoReveal && demoCards.length > 0 && (
        <UnlockReveal
          cards={demoCards}
          step={revealDemo.step}
          onClose={() => setDemoReveal(false)}
        />
      )}

      {selected && selectedState === "unlocked" && selectedMeta && (
        <div
          className="card-detail"
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.title} card`}
          data-testid="card-detail"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDetail();
          }}
        >
          <div className="card-detail-panel">
            <TradingCard
              card={selected}
              size="full"
              state="unlocked"
              sceneTitle={selectedMeta.title}
              sceneHref={selectedMeta.href}
              defaultFlipped={false}
            />
            {selectedMeta.href ? (
              <Link href={selectedMeta.href} className="hub-btn primary">
                Open {selectedMeta.title}
              </Link>
            ) : (
              <p className="muted">The scene for this card is coming soon.</p>
            )}
            {albumProfileHref(selected) ? (
              <Link
                href={albumProfileHref(selected)!}
                className="hub-btn secondary"
                data-testid="card-detail-profile"
              >
                View profile
              </Link>
            ) : null}
            {cardFrontVisual(selected).kind === "photo" ? (
              <button
                type="button"
                className="hub-btn secondary"
                data-testid="card-expand-image"
                onClick={() => {
                  const visual = cardFrontVisual(selected);
                  if (visual.kind === "photo") {
                    setLightbox({ src: visual.src, alt: `${selected.title} portrait` });
                  }
                }}
              >
                View image
              </button>
            ) : null}
            <button type="button" className="hub-btn secondary" onClick={closeDetail} data-testid="card-detail-close">
              Close
            </button>
          </div>
        </div>
      )}

      {lightbox ? (
        <ImageLightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />
      ) : null}
    </div>
  );
}
