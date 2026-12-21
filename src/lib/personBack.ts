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
/** Query flag on a profile link opened from a scene's "Explore this scene → Who" list. */
export const WHO_PANEL_PARAM = "panel";
export const WHO_PANEL_VALUE = "who";
/** Anchor id on the scene's Who row in "Explore this scene". */
export const EXPLORE_WHO_ID = "explore-who";

export interface SceneReturnContext {
  /** Scene is inside the guided Meet Jesus rail (?rail=meet-jesus). */
  rail?: boolean;
  /** Scene was reached from a rail scene (?railFrom=<id>). */
  railFrom?: string | null;
}

/**
 * Back to a scene's "Explore this scene → Who" list (Barry, Dec 20, 2026: returning from a character
 * profile landed at the very top of the scene). Keeps the Meet Jesus rail when the reader was on it.
 */
export function sceneWhoReturnHref(sceneId: string, ctx: SceneReturnContext = {}): string {
  const params = new URLSearchParams();
  if (ctx.rail) params.set("rail", "meet-jesus");
  else if (ctx.railFrom && /^[a-z0-9-]+$/i.test(ctx.railFrom)) params.set("railFrom", ctx.railFrom);
  params.set(WHO_PANEL_PARAM, WHO_PANEL_VALUE);
  return `/scene/${sceneId}?${params.toString()}#${EXPLORE_WHO_ID}`;
}

/** Profile link from a scene's Who list: remembers the scene, the Who panel, and the rail. */
export function withWhoReturn(profileHref: string, ctx: SceneReturnContext = {}): string {
  const params = new URLSearchParams();
  params.set(WHO_PANEL_PARAM, WHO_PANEL_VALUE);
  if (ctx.rail) params.set("rail", "meet-jesus");
  else if (ctx.railFrom && /^[a-z0-9-]+$/i.test(ctx.railFrom)) params.set("railFrom", ctx.railFrom);
  return profileHref + (profileHref.includes("?") ? "&" : "?") + params.toString();
}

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
  ret: { panel?: string | string[]; rail?: string | string[]; railFrom?: string | string[] } = {},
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
    const title =
      sceneId && /^[a-z0-9-]+$/i.test(sceneId) && (anchor === undefined || anchor === "who")
        ? sceneTitle(sceneId)
        : undefined;
    if (!title) return people;
    // Opened from the scene's Who list (?panel=who or :who): go back to that Who list, not the top of the scene.
    if (firstValue(ret.panel) === WHO_PANEL_VALUE) {
      const rail = firstValue(ret.rail) === "meet-jesus";
      return {
        href: sceneWhoReturnHref(sceneId, { rail, railFrom: firstValue(ret.railFrom) }),
        label: `Back to ${title}`,
        origin: "scene",
      };
    }
    return { href: `/scene/${sceneId}${anchor === "who" ? "#explore-who" : ""}`, label: title, origin: "scene" };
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
