import { displayBookName, getReadingPlan } from "@/lib/readingPlans/catalog";

/**
 * Where the second chapter reader (/read/<slug>/<chapter>) was opened from.
 * Links that open /read carry it explicitly as ?from=<origin>:
 *   from=plan:<planId>  a reading plan page (/plans/<planId>)
 *   from=album          My Album (/collection)
 *   from=home           Home (/)
 *   from=timeline       Bible timeline (/timeline)
 * With no (or an unknown) origin the reader goes back to the book's page.
 */
export type ReadOrigin = "album" | "home" | "timeline";

export interface ReadBackTarget {
  href: string;
  label: string;
  origin: "plan" | ReadOrigin | "book";
}

export const READ_FROM_PARAM = "from";

export function planFromValue(planId: string): string {
  return `plan:${planId}`;
}

/** Add (or replace) ?from= on a /read href; any other href is returned unchanged. */
export function withReadFrom(href: string, from: string): string {
  if (!/^\/read\//.test(href)) return href;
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
): ReadBackTarget {
  const value = firstValue(from)?.trim();
  const bookTarget: ReadBackTarget = {
    href: `/book/${book.slug}`,
    label: displayBookName(book.name),
    origin: "book",
  };
  if (!value) return bookTarget;
  if (value.startsWith("plan:")) {
    const plan = getReadingPlan(value.slice("plan:".length));
    return plan ? { href: `/plans/${plan.id}`, label: plan.title, origin: "plan" } : bookTarget;
  }
  switch (value) {
    case "album":
      return { href: "/collection", label: "My Album", origin: "album" };
    case "home":
      return { href: "/", label: "Home", origin: "home" };
    case "timeline":
      return { href: "/timeline", label: "Bible timeline", origin: "timeline" };
    default:
      return bookTarget;
  }
}

/** The ?from= suffix to append to a Previous/Next /read link, keeping a known origin across chapters. */
export function readFromSuffix(from: string | string[] | undefined): string {
  const value = firstValue(from)?.trim();
  if (!value) return "";
  if (readBackTarget(value, { slug: "x", name: "x" }).origin === "book") return "";
  return `?${new URLSearchParams({ [READ_FROM_PARAM]: value }).toString()}`;
}
