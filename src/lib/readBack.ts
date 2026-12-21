import { displayBookName, getReadingPlan } from "@/lib/readingPlans/catalog";
import { resolveReturnOrigin } from "@/lib/returnOrigin";

/**
 * Where the second chapter reader (/read/<slug>/<chapter>) was opened from.
 * Links that open /read carry it explicitly as ?from=<origin>:
 *   from=plan:<planId>  a reading plan page (/plans/<planId>)
 *   from=album          My Album (/collection)
 *   from=home           Home (/)
 *   from=timeline       Timeline (/timeline)
 * With no (or an unknown) origin the reader goes back to the book's page, or to Home for a book that
 * has no book page (only the books with scenes have one).
 *
 * Both chapter readers (/read/<slug>/<n> and /book/<slug>/<n>) are one layout and take ?from=:
 * /read redirects to /book for books that have book data, keeping ?from=.
 */
export type ReadOrigin = "album" | "home" | "timeline";

export interface ReadBackTarget {
  href: string;
  label: string;
  origin: "plan" | ReadOrigin | "book" | string;
}

export const READ_FROM_PARAM = "from";

export function planFromValue(planId: string): string {
  return `plan:${planId}`;
}

/** Chapter reader hrefs: /read/<slug>/<n> and /book/<slug>/<n> (not the /book/<slug> hub, not scenes). */
const CHAPTER_READER_HREF = /^\/(?:read\/[^/?#]+|book\/[^/?#]+)\/\d+(?:[?#]|$)/;

/** Add (or replace) ?from= on a chapter reader href; any other href is returned unchanged. */
export function withReadFrom(href: string, from: string): string {
  if (!CHAPTER_READER_HREF.test(href)) return href;
  const hashAt = href.indexOf("#");
  const hash = hashAt >= 0 ? href.slice(hashAt) : "";
  const base = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const qAt = base.indexOf("?");
  const path = qAt >= 0 ? base.slice(0, qAt) : base;
  const params = new URLSearchParams(qAt >= 0 ? base.slice(qAt + 1) : "");
  params.set(READ_FROM_PARAM, from);
  return `${path}?${params.toString()}${hash}`;
}

/** The ?from= value on the current query string, if any. */
export function readFromInSearch(search: string | null | undefined): string | undefined {
  if (!search) return undefined;
  const value = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get(READ_FROM_PARAM);
  return value || undefined;
}

/** Carry the current page's ?from= onto a /read link (Previous/Next and plan "keep reading"). */
export function carryReadFrom(href: string, search: string | null | undefined): string {
  const from = readFromInSearch(search);
  return from ? withReadFrom(href, from) : href;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** The back button for /read/<slug>/<chapter>, from the ?from= query value. */
export function readBackTarget(
  from: string | string[] | undefined,
  book: { slug: string; name: string },
  hasBookPage = true,
  via?: string | string[] | undefined,
): ReadBackTarget {
  const value = firstValue(from)?.trim();
  // A book without a book page has no /book/<slug> to go back to (it would 404): default to Home.
  const bookTarget: ReadBackTarget = hasBookPage
    ? { href: `/book/${book.slug}`, label: displayBookName(book.name), origin: "book" }
    : { href: "/", label: "Home", origin: "book" };
  if (!value) return bookTarget;
  if (value.startsWith("plan:")) {
    const plan = getReadingPlan(value.slice("plan:".length));
    if (!plan) return bookTarget;
    // ?via= keeps the plan page's own origin so Back again retraces the reader's path.
    const resolved = resolveReturnOrigin(value, via);
    return { href: resolved?.href ?? `/plans/${plan.id}`, label: plan.title, origin: "plan" };
  }
  const legacy = (href: string, label: string, origin: ReadOrigin): ReadBackTarget => {
    const resolved = resolveReturnOrigin(value, via);
    return { href: resolved?.href ?? href, label, origin };
  };
  switch (value) {
    case "album":
      return legacy("/collection", "My Album", "album");
    case "home":
      return legacy("/", "Home", "home");
    case "timeline":
      return legacy("/timeline", "Timeline", "timeline");
    default: {
      // App-wide origins (book, chapter, scene, person, topic, maps…) from the back-navigation audit.
      const resolved = resolveReturnOrigin(value, via);
      if (resolved && resolved.href.split(/[?#]/)[0] !== `/book/${book.slug}` + "") {
        return { href: resolved.href, label: resolved.label, origin: resolved.origin as ReadBackTarget["origin"] };
      }
      return bookTarget;
    }
  }
}

/** The ?from= suffix to append to a Previous/Next /read link, keeping a known origin across chapters. */
export function readFromSuffix(from: string | string[] | undefined): string {
  const value = firstValue(from)?.trim();
  if (!value) return "";
  if (readBackTarget(value, { slug: "x", name: "x" }).origin === "book") return "";
  return `?${new URLSearchParams({ [READ_FROM_PARAM]: value }).toString()}`;
}
