import { bookSlugForSceneId, KNOWN_BOOK_SLUGS } from "@/lib/sceneBookLookup";

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Work out which book an erroring page belongs to, from its path, so the error page can offer
 * "Back to book". Returns the book slug, or undefined when no book can be told from the path.
 *
 *  - /book/<slug>, /book/<slug>/<chapter>
 *  - /read/<slug>/<chapter>
 *  - /trivia/<slug>
 *  - /person/<slug>/<id>
 *  - /scene/<id>: looked up in the compact scene -> book table.
 */
export function bookSlugForErrorPath(pathname: string | null | undefined): string | undefined {
  const path = (pathname ?? "").split("?")[0].split("#")[0];
  const parts = path.split("/").filter(Boolean).map(decodeSegment);
  const [section, key] = parts;
  if (!section || !key) return undefined;
  if (section === "scene") return parts.length === 2 ? bookSlugForSceneId(key) : undefined;
  if (section === "book" || section === "read" || section === "trivia" || section === "person") {
    const slug = key.toLowerCase();
    return KNOWN_BOOK_SLUGS.includes(slug) ? slug : undefined;
  }
  return undefined;
}

/** Where "Back to book" should go for a path, or undefined when the button should be hidden. */
export function backToBookHref(pathname: string | null | undefined): string | undefined {
  const slug = bookSlugForErrorPath(pathname);
  return slug ? `/book/${slug}` : undefined;
}
