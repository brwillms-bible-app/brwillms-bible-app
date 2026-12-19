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

export { SWITCHER_TESTAMENTS, groupsForTestament, testamentOfSlug, slugForBookName, switcherHref, recentSwitcherBooks, bookSwitcherLabel } from "@/lib/bookSwitcherHelpers";
export type { Testament, SwitcherBook, SwitcherGroup } from "@/lib/bookSwitcherHelpers";

import type { SwitcherGroup } from "@/lib/bookSwitcherHelpers";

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
