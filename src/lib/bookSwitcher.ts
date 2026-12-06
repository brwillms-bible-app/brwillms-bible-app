/**
 * Data for the quick book switcher (the sheet that opens from the header's book line).
 * One list, built from the app's own registries — nothing is hardcoded a second time:
 *  - order, testament and section come from the canonical 66-book list (bible/books.ts) through
 *    groupForBookPicker (bookSections.ts);
 *  - OT slugs and display names come from the Home synopsis list (otBooks.ts), NT slugs from the book name;
 *  - "built" means the book registry (books.ts) can open /book/<slug> (OT books honor their `enabled` flag).
 * Names only; never Scripture text.
 */
import { BOOKS } from "@/lib/bible/books";
import { getBookIndex, listBookSlugs } from "@/lib/books";
import { groupForBookPicker, sectionForBookNumber } from "@/lib/bookSections";
import { OT_BOOKS } from "@/lib/otBooks";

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

function slugify(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

/** Slugs whose book page opens now (Genesis, John, Luke, and every enabled OT registry book). */
export function builtBookSlugs(): string[] {
  return listBookSlugs().filter((slug) => Boolean(getBookIndex(slug)));
}

/** All 66 books in print order, with the slug the app uses for each. */
export function switcherBookList(): { slug: string; name: string; number: number }[] {
  return BOOKS.map((book) => {
    const ot = book.number <= OT_BOOKS.length ? OT_BOOKS[book.number - 1] : undefined;
    return ot
      ? { slug: ot.slug, name: ot.name, number: book.number }
      : { slug: slugify(book.name), name: book.name, number: book.number };
  });
}

/** The picker's groups ("Old Testament · Law" ... "New Testament · Prophecy"), canonical order. */
export function switcherGroups(built: readonly string[] = builtBookSlugs()): SwitcherGroup[] {
  const open = new Set(built);
  const items = switcherBookList().map((b) => ({ slug: b.slug, name: b.name, built: open.has(b.slug), number: b.number }));
  return groupForBookPicker(items).map((group) => {
    const section = sectionForBookNumber(group.items[0]!.number);
    return {
      testament: section.testament,
      section: section.section,
      label: group.label,
      books: group.items.map(({ slug, name, built: isBuilt }) => ({ slug, name, built: isBuilt })),
    };
  });
}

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
  return currentName ? `Choose a book, currently ${currentName}` : "Choose a book";
}
