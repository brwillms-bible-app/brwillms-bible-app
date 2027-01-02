"use client";

import { ExpandMark } from "@/components/ExpandMark";
import { isGodOrLordPerson } from "@/lib/divinePeople";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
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
  type ShelfOpenState,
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
import { FAMILY_PEOPLE } from "@/lib/familyTree";
import { TenCommandmentsSet } from "@/components/commandments/TenCommandmentsSet";
import { PageBack } from "@/components/PageBack";
import { CollectionHero } from "@/components/collection/CollectionHero";
import "@/app/album-workspace.css";
import { CollectionExplore, type ExploreView } from "@/components/collection/CollectionExplore";
import { MyReflections } from "./MyReflections";
import { readAllReflections } from "@/lib/reflectionStorage";
import { type SavedReflection } from "@/lib/reflections";
import { readActiveBook } from "@/lib/activeBook";
import { bookSlug, localDateStamp, readReadingPlan, resolveTodayReading } from "@/lib/readingPlans";

type CollectionSection = "cards" | "favorites" | "explore";

function sectionFromSearch(raw: string | null): CollectionSection {
  if (raw === "favorites" || raw === "explore") return raw;
  // The Family Tree tab was removed (Jan 2, 2027): old links land on Explore > Genealogy.
  if (raw === "family-tree") return "explore";
  return "cards";
}

function exploreViewFromSearch(raw: string | null): ExploreView {
  if (raw === "maps" || raw === "timeline" || raw === "portraits" || raw === "genealogy") return raw;
  if (raw === "family-tree") return "genealogy";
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
  const rawTab = searchParams.get("tab");
  const exploreView = rawTab === "family-tree" && !searchParams.get("view") ? "genealogy" : exploreViewFromSearch(searchParams.get("view"));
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
  // Phone and tablet: the first book (the reader's current book) starts open so cards show right away.
  const [shelfState, setShelfState] = useState<ShelfOpenState>({ mode: "default", manual: {} });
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

  const [page, setPage] = useState(0);
  const [showCommandments, setShowCommandments] = useState(false);
  const [pageSize, setPageSize] = useState(12);
  const [gridCols, setGridCols] = useState(6);
  const [gridRows, setGridRows] = useState(1);
  const gridRef = useRef<HTMLUListElement | null>(null);

  // Fit as many true 5:7 cards as the main area can hold, so the wide album never scrolls the page.
  useEffect(() => {
    const el = gridRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w < 50 || h < 50) return;
      const gap = 12;
      const ratio = 5 / 7;
      // Cards fill their column at true 5:7, so a row is only added when the cards still fit the height.
      let best = { cols: 1, rows: 1, size: 0 };
      for (let rows = 1; rows <= 4; rows++) {
        const rowH = (h - gap * (rows - 1)) / rows;
        // Keep cards big enough that their names stay readable (at least ~150px wide).
        if (rowH < 215) break;
        const maxCardW = rowH * ratio;
        let cols = Math.max(1, Math.ceil((w + gap) / (maxCardW + gap) - 0.001));
        const maxCols = Math.max(1, Math.floor((w + gap) / (150 + gap)));
        cols = Math.min(cols, maxCols);
        cols = Math.max(cols, Math.min(maxCols, Math.ceil((w + gap) / (300 + gap) - 0.001)));
        const cardW = (w - gap * (cols - 1)) / cols;
        if (cardW * 1.4 > rowH + 1) continue;
        const size = cols * rows;
        if (size > best.size || (size === best.size && rows < best.rows)) best = { cols, rows, size };
      }
      if (best.size === 0) best = { cols: 4, rows: 1, size: 4 };
      setGridCols(best.cols);
      setGridRows(best.rows);
      setPageSize(best.size);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [section, showCommandments, ready]);

  if (!ready) {
    return <p className="muted">Loading your album…</p>;
  }

  const visibleBookGroups = (bookFilter ? bookGroups.filter((group) => group.slug === bookFilter) : bookGroups)
    .map((group) => ({ ...group, cards: filterCardsByAlbumType(group.cards, typeFilter) }))
    .filter((group) => group.cards.length > 0);
  // The current book is already first in bookGroups (preferCollectionBook), so the first shelf shown is the one that starts open.
  const defaultShelf = defaultOpenShelfSlug(visibleBookGroups.map((group) => group.slug));
  const counts = albumCardCounts(completedSceneIds);
  const flatCards = visibleBookGroups.flatMap((group) => group.cards);
  const pageCount = Math.max(1, Math.ceil(flatCards.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageCards = flatCards.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const selectedMeta = selected ? sceneMeta(selected) : null;
  const selectedState = selected ? cardState(selected, completedSceneIds) : "locked";

  return (
    <div className="collection-page album-ws" data-testid="collection-page" data-section={section}>
      <div className="album-head">
        <PageBack selfPath="/collection" />
        <CollectionHero />
      </div>

      <aside className="album-controls" data-testid="album-controls" aria-label="Album controls">
        <div className="album-summary" data-testid="album-summary">
          <p className="collection-count" data-testid="collection-count" aria-live="polite" aria-atomic="true">
            <strong>{counts.earned} / {counts.total}</strong>
            <span className="muted">
              {" "}
              in your album
              {counts.comingSoon > 0 ? " · " + counts.comingSoon + " coming soon" : ""}
            </span>
          </p>
          <span className="album-summary-bar" aria-hidden="true">
            <span style={{ width: (counts.total ? Math.round((counts.earned / counts.total) * 100) : 0) + "%" }} />
          </span>
        </div>

        <p className="album-ctl-label" id="album-sections-label">Sections</p>
        <div className="collection-sections" data-testid="collection-sections" role="tablist" aria-labelledby="album-sections-label">
          {([
            { id: "cards", label: "Cards" },
            { id: "favorites", label: "Favorite verses" },
            { id: "explore", label: "Explore" },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={section === item.id}
              id={"collection-tab-" + item.id}
              aria-controls={"collection-panel-" + item.id}
              className={"chip" + (section === item.id ? " active" : "")}
              onClick={() => setSection(item.id)}
              data-testid={"collection-tab-" + item.id}
            >
              {item.label}
            </button>
          ))}
          <Link href="/quizzes" className="chip album-quizzes-link" data-testid="collection-link-quizzes">
            Quizzes
          </Link>
        </div>

        {section === "cards" ? (
          <div className="collection-filters" data-testid="collection-filters">
            <p className="album-ctl-label" id="album-show-label">Show</p>
            <div className="collection-filter-buttons" role="radiogroup" aria-labelledby="album-show-label">
              {ALBUM_TYPE_CHIPS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={typeFilter === item.id}
                  className={"chip" + (typeFilter === item.id ? " active" : "")}
                  onClick={() => {
                    setTypeFilter(item.id);
                    setPage(0);
                  }}
                  data-testid={"collection-filter-" + item.id}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className="collection-book-picker album-book-phone">
              <span>Book</span>
              <select
                value={bookFilter}
                onChange={(e) => {
                  setBookFilter(e.target.value);
                  setShelfState(shelfStateForPickedBook(e.target.value));
                  setPage(0);
                }}
                data-testid="collection-book-picker"
              >
                <option value="">All books</option>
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
            <div className="collection-shelf-actions album-shelf-actions-phone" role="group" aria-label="Open or close every book">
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
            <div className="album-books-wide" data-testid="album-books-wide">
              <p className="album-ctl-label" id="album-books-label">Book</p>
              <div className="album-book-list" role="group" aria-labelledby="album-books-label">
                <button
                  type="button"
                  className={"album-book-btn" + (bookFilter === "" && !showCommandments ? " active" : "")}
                  aria-pressed={bookFilter === "" && !showCommandments}
                  onClick={() => {
                    setBookFilter("");
                    setShowCommandments(false);
                    setPage(0);
                  }}
                  data-testid="album-book-all"
                >
                  <span>All books</span>
                </button>
                {bookGroups.map((group) => (
                  <Fragment key={group.slug}>
                    <button
                      type="button"
                      className={"album-book-btn" + (bookFilter === group.slug && !showCommandments ? " active" : "")}
                      aria-pressed={bookFilter === group.slug && !showCommandments}
                      onClick={() => {
                        setBookFilter(group.slug);
                        setShowCommandments(false);
                        setPage(0);
                      }}
                      data-testid={"album-book-" + group.slug}
                    >
                      <span>{group.label}</span>
                      <span className="album-book-count">{shelfCountText(shelfCounts(group.cards, completedSceneIds, scenes))}</span>
                    </button>
                    {group.slug === "exodus" && typeFilter === "all" ? (
                      <button
                        type="button"
                        className={"album-book-btn" + (showCommandments ? " active" : "")}
                        aria-pressed={showCommandments}
                        onClick={() => {
                          setShowCommandments(true);
                          setPage(0);
                        }}
                        data-testid="album-book-ten-commandments"
                      >
                        <span>The Ten Commandments</span>
                      </button>
                    ) : null}
                  </Fragment>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </aside>

      <div className="album-main" data-testid="album-main">
      {section === "cards" ? (
      <div role="tabpanel" id="collection-panel-cards" aria-labelledby="collection-tab-cards" data-testid="collection-panel-cards">

      {visibleBookGroups.length === 0 ? (
        <p className="muted" data-testid="collection-no-shelves">
          No cards of this kind yet.
        </p>
      ) : null}

      <div className="album-wide-grid" data-testid="album-wide-grid">
        {showCommandments && typeFilter === "all" ? (
          <div className="album-wide-scroll" data-testid="album-wide-commandments">
            <h2 className="album-main-title">The Ten Commandments</h2>
            <TenCommandmentsSet showPreface={false} />
          </div>
        ) : (
          <>
            <div className="album-main-head">
              <h2 className="album-main-title">
                {bookFilter ? (bookGroups.find((g) => g.slug === bookFilter)?.label ?? "Cards") : "All books"}
              </h2>
              <span className="album-main-count" data-testid="album-main-count">
                {shelfCountText(shelfCounts(flatCards, completedSceneIds, scenes))}
                {" · "}
                {ALBUM_TYPE_CHIPS.find((c) => c.id === typeFilter)?.label}
              </span>
            </div>
            <ul className="collection-grid album-page-grid" ref={gridRef} data-testid="album-page-grid" style={{ ["--album-cols" as string]: gridCols, ["--album-rows" as string]: gridRows } as React.CSSProperties}>
              {pageCards.map((card) => {
                const state = cardState(card, completedSceneIds);
                const meta = sceneMeta(card);
                return (
                  <li key={card.id}>
                    <TradingCard
                      card={card}
                      state={state}
                      sceneTitle={meta.title}
                      sceneHref={meta.href}
                      resetNonce={faceResetNonce}
                      onActivate={() => {
                        if (state === "unlocked") setSelected(card);
                      }}
                      onComingSoon={() => setComingSoon(true)}
                    />
                  </li>
                );
              })}
            </ul>
            <nav className="album-pager" aria-label="Album pages" data-testid="album-pager">
              <button type="button" className="chip album-page-btn" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} data-testid="album-page-prev">
                ← Previous
              </button>
              <span className="album-page-status" aria-live="polite" data-testid="album-page-status">
                Page {safePage + 1} of {pageCount}
              </span>
              <button type="button" className="chip album-page-btn is-next" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)} data-testid="album-page-next">
                Next →
              </button>
            </nav>
          </>
        )}
      </div>

      <div className="album-shelves" data-testid="album-shelves">
      {visibleBookGroups.map((group) => (
        <Fragment key={group.slug}>
          <Shelf
            title={group.label}
            headingId={"collection-book-" + group.slug}
            cards={group.cards}
            completedSceneIds={completedSceneIds}
            scenes={scenes}
            open={isShelfOpen(shelfState, group.slug, defaultShelf)}
            onToggle={() => setShelfState((prev) => toggleShelf(prev, group.slug, defaultShelf))}
            onOpen={setSelected}
            onComingSoon={() => setComingSoon(true)}
            resetNonce={faceResetNonce}
          />
          {group.slug === "exodus" && typeFilter === "all" ? (
            <CommandmentsShelf
              open={isShelfOpen(shelfState, COMMANDMENTS_SHELF_SLUG, defaultShelf)}
              onToggle={() => setShelfState((prev) => toggleShelf(prev, COMMANDMENTS_SHELF_SLUG, defaultShelf))}
            />
          ) : null}
        </Fragment>
      ))}
      </div>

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

      {section === "explore" ? (
        <div role="tabpanel" id="collection-panel-explore" aria-labelledby="collection-tab-explore" data-testid="collection-panel-explore">
          <CollectionExplore
            view={exploreView}
            completedSceneIds={completedSceneIds}
            onViewChange={setExploreView}
            onOpenFamilyTree={() => setExploreView("genealogy")}
          />
        </div>
      ) : null}

      <MyReflections items={reflections} />
      </div>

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
            {FAMILY_PEOPLE.some((person) => person.cardId === selected.id) ? (
              <details className="album-card-family" data-testid="card-detail-family">
                <summary className="album-card-family-toggle">
                  <span>Family tree</span>
                  <ExpandMark />
                </summary>
                <CollectionFamilyTree completedSceneIds={completedSceneIds} />
              </details>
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
