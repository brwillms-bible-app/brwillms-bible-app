/**
 * Types and pure helpers for the header book switcher sheet. Data-free: the group list itself is built on
 * the server (lib/bookSwitcher.ts) and passed down as props.
 */
export type Testament = "Old Testament" | "New Testament";

export interface SwitcherBook {
  slug: string;
  name: string;
  /** True when /book/<slug> opens today. */
  built: boolean;
}

export interface SwitcherGroup {
  testament: Testament;
  section: string;
  /** "Old Testament · Law" (the same label groupForBookPicker uses). */
  label: string;
  books: SwitcherBook[];
}

export const SWITCHER_TESTAMENTS: readonly Testament[] = ["Old Testament", "New Testament"];

/* ---- Pure helpers shared by the client sheet and the tests ---- */

export function groupsForTestament(groups: readonly SwitcherGroup[], testament: Testament): SwitcherGroup[] {
  return groups.filter((g) => g.testament === testament);
}

export function testamentOfSlug(groups: readonly SwitcherGroup[], slug: string | null | undefined): Testament | null {
  if (!slug) return null;
  return groups.find((g) => g.books.some((b) => b.slug === slug))?.testament ?? null;
}

export function slugForBookName(groups: readonly SwitcherGroup[], name: string | null | undefined): string | null {
  if (!name) return null;
  for (const g of groups) {
    const hit = g.books.find((b) => b.name === name);
    if (hit) return hit.slug;
  }
  return null;
}

/** Where a tap on a book goes: its landing page, or nowhere for an unbuilt book. */
export function switcherHref(book: Pick<SwitcherBook, "slug" | "built">): string | null {
  return book.built ? `/book/${book.slug}` : null;
}

/** Recent row: up to `limit` built books other than the current one, newest first. */
export function recentSwitcherBooks(
  groups: readonly SwitcherGroup[],
  recentIds: readonly string[],
  currentSlug: string | null | undefined,
  limit = 3,
): SwitcherBook[] {
  const byId = new Map<string, SwitcherBook>();
  for (const g of groups) for (const b of g.books) byId.set(b.slug, b);
  const out: SwitcherBook[] = [];
  for (const id of recentIds) {
    const book = byId.get(id);
    if (!book || !book.built || id === currentSlug || out.some((o) => o.slug === id)) continue;
    out.push(book);
    if (out.length >= limit) break;
  }
  return out;
}

export function bookSwitcherLabel(currentName: string | null | undefined): string {
  return currentName ? `Books, currently ${currentName}` : "Books";
}
