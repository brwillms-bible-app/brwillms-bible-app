/**
 * Where a person profile (/person/<book>/<person>) was opened from (UX audit finding 19, Dec 12, 2026).
 *
 * The profile's Back button used to always go to the book's People section, even when the reader
 * came from My Album. Links that open a profile can now carry the origin as ?from=<origin>:
 *   from=album          My Album (/collection)
 *   from=scene:<id>     a scene page (/scene/<id>)
 *   from=people         the book's People section (/book/<book>#people)
 *   from=timeline       Timeline (/timeline)
 *   from=home           Home (/)
 * With no (or an unknown) origin, or a scene id that doesn't exist, Back goes to the book's People section.
 *
 * Kept separate from the /read back helper (finding 9) so the two can change independently.
 */
import { getRawBookIndex, listBookSlugs } from "@/lib/books";
import { getScene } from "@/lib/content";
import { displayBookName } from "@/lib/readingPlans/catalog";
import { peopleBackHref } from "@/lib/personHrefs";

export const PERSON_FROM_PARAM = "from";

export interface PersonBackTarget {
  href: string;
  label: string;
  origin: "album" | "scene" | "people" | "timeline" | "home";
}

/** A profile link that remembers where it was opened from. */
export function personHrefFrom(slug: string, personId: string, from: string): string {
  return `/person/${slug}/${personId}?${PERSON_FROM_PARAM}=${encodeURIComponent(from)}`;
}

export function sceneFromValue(sceneId: string): string {
  return `scene:${sceneId}`;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function sceneTitle(sceneId: string): string | undefined {
  for (const slug of listBookSlugs()) {
    const entry = getRawBookIndex(slug)?.scenes.find((s) => s.id === sceneId);
    if (entry) return entry.title;
  }
  return getScene(sceneId)?.title;
}

/** The Back button for /person/<slug>/<id>, from the ?from= query value. */
export function personBackTarget(
  from: string | string[] | undefined,
  book: { slug: string; name: string },
): PersonBackTarget {
  const people: PersonBackTarget = {
    href: peopleBackHref(book.slug),
    label: `People in ${displayBookName(book.name)}`,
    origin: "people",
  };
  const value = firstValue(from)?.trim();
  if (!value) return people;
  if (value.startsWith("scene:")) {
    const [sceneId, anchor] = value.slice("scene:".length).split(":");
    const title = sceneId && /^[a-z0-9-]+$/i.test(sceneId) && (anchor === undefined || anchor === "who") ? sceneTitle(sceneId) : undefined;
    return title ? { href: `/scene/${sceneId}${anchor === "who" ? "#recap-who" : ""}`, label: title, origin: "scene" } : people;
  }
  switch (value) {
    case "album":
      return { href: "/collection", label: "My Album", origin: "album" };
    case "home":
      return { href: "/", label: "Home", origin: "home" };
    case "timeline":
      return { href: "/timeline", label: "Timeline", origin: "timeline" };
    case "people":
    case "book":
      return people;
    default:
      return people;
  }
}
