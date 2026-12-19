import { getBookIndex } from "@/lib/books";
import { BOOKS } from "@/lib/bible/books";

/** Home synopsis slugs that differ from the official BSB /read slug. */
const READ_SLUG_OVERRIDES: Record<string, string> = { "song-of-songs": "song-of-solomon" };

/**
 * Where a book name in the Home "at a glance" lists goes: the book hub for a book
 * with a hub page, otherwise that book's first chapter in the plain BSB reader.
 * Never a dead end.
 */
export function homeBookLinkHref(slug: string): string | undefined {
  if (getBookIndex(slug)) return `/book/${slug}`;
  const readSlug = READ_SLUG_OVERRIDES[slug] ?? slug;
  const official = BOOKS.find(
    (entry) =>
      entry.name.toLowerCase().replace(/\s+/g, "-") === readSlug ||
      entry.aliases.includes(readSlug),
  );
  if (!official) return undefined;
  return `/read/${official.name.toLowerCase().replace(/\s+/g, "-")}/1`;
}
