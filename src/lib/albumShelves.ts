import { collectionCounts, type CardType, type CollectionCard } from "@/lib/cards";
import type { BookSceneEntry } from "@/lib/books";

/** Type chips on the My Album Cards tab. The ids stay stable because tests and QA scripts tap them by test id. */
export type AlbumTypeFilter = "all" | "characters" | "places" | "moments" | "promises" | "journeys";

export const ALBUM_TYPE_CHIPS: readonly { id: AlbumTypeFilter; label: string; type: CardType | null }[] = [
  { id: "all", label: "All cards", type: null },
  { id: "characters", label: "Characters", type: "character" },
  { id: "places", label: "Places", type: "place" },
  { id: "moments", label: "Moments", type: "moment" },
  { id: "promises", label: "Promises", type: "promise" },
  { id: "journeys", label: "Journeys", type: "journey" },
];

/** Cards of one type (or every card for "all"). Narrator and God are ordinary character cards, so they follow "Characters". */
export function filterCardsByAlbumType(cards: CollectionCard[], filter: AlbumTypeFilter): CollectionCard[] {
  const chip = ALBUM_TYPE_CHIPS.find((item) => item.id === filter);
  if (!chip || chip.type === null) return cards;
  return cards.filter((card) => card.type === chip.type);
}

/** Earned versus total for one shelf. The total counts every card the shelf is showing, including locked ones. */
export function shelfCounts(
  cards: CollectionCard[],
  completedSceneIds: readonly string[],
  scenes?: BookSceneEntry[],
): { earned: number; total: number } {
  const counts = collectionCounts(cards, completedSceneIds, scenes);
  return { earned: counts.earned, total: cards.length };
}

/** "40 of 91" */
export function shelfCountText(counts: { earned: number; total: number }): string {
  return `${counts.earned} of ${counts.total}`;
}

/** "Genesis 1–50 · 40 of 91" */
export function shelfHeadingText(label: string, counts: { earned: number; total: number }): string {
  return `${label} · ${shelfCountText(counts)}`;
}

/**
 * Which shelves are open.
 *  - "default": only the default shelf (the current book, else the first shelf) is open.
 *  - "all": Expand all. "none": Collapse all, including the current book.
 * `manual` holds shelves the reader opened or closed by hand since the last bulk action.
 */
export type ShelfOpenState = { mode: "default" | "all" | "none"; manual: Record<string, boolean> };

export const INITIAL_SHELF_STATE: ShelfOpenState = { mode: "default", manual: {} };

/** Groups arrive with the current book already moved to the top, so the default shelf is simply the first one shown. */
export function defaultOpenShelfSlug(visibleSlugs: readonly string[]): string | undefined {
  return visibleSlugs[0];
}

export function isShelfOpen(state: ShelfOpenState, slug: string, defaultSlug: string | undefined): boolean {
  const manual = state.manual[slug];
  if (manual !== undefined) return manual;
  if (state.mode === "all") return true;
  if (state.mode === "none") return false;
  return slug === defaultSlug;
}

export function toggleShelf(state: ShelfOpenState, slug: string, defaultSlug: string | undefined): ShelfOpenState {
  return { ...state, manual: { ...state.manual, [slug]: !isShelfOpen(state, slug, defaultSlug) } };
}

export function expandAllShelves(): ShelfOpenState {
  return { mode: "all", manual: {} };
}

export function collapseAllShelves(): ShelfOpenState {
  return { mode: "none", manual: {} };
}

/** Picking a book in the dropdown shows that one shelf, open. */
export function shelfStateForPickedBook(slug: string): ShelfOpenState {
  return slug ? { mode: "default", manual: { [slug]: true } } : INITIAL_SHELF_STATE;
}
