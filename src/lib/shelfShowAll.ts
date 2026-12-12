/**
 * Ultra-wide open shelves (layout B): remember whether a shelf was left expanded, per shelf and per book, for this browser session.
 * Storage can be unavailable (private mode, blocked storage); then the shelf just starts collapsed.
 */
export type ShelfKind = "scenes" | "people";

export function shelfShowAllKey(shelf: ShelfKind, slug: string): string {
  return `emmaus:shelf-show-all:${shelf}:${slug}`;
}

type Store = Pick<Storage, "getItem" | "setItem">;

function sessionStore(): Store | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readShelfShowAll(shelf: ShelfKind, slug: string, store: Store | null = sessionStore()): boolean {
  try {
    return store?.getItem(shelfShowAllKey(shelf, slug)) === "1";
  } catch {
    return false;
  }
}

export function writeShelfShowAll(shelf: ShelfKind, slug: string, showAll: boolean, store: Store | null = sessionStore()): void {
  try {
    store?.setItem(shelfShowAllKey(shelf, slug), showAll ? "1" : "0");
  } catch {
    /* ignore */
  }
}
