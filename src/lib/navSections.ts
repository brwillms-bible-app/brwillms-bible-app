export const MAIN_NAV = [
  { id: "scenes", href: "/", label: "Home" },
  { id: "collection", href: "/collection", label: "My Album" },
] as const;

export type MainNavId = (typeof MAIN_NAV)[number]["id"];

/**
 * Route-to-section map for the top bar (audit findings 7 and 8, Dec 12, 2026).
 *
 * The header has two tabs, Home and My Album, plus Settings. The old Continue tab was removed:
 * "Continue" now means only the resume button ("Continue <Book> <n>"), which lives on Home and
 * the book hubs. So every reading page belongs to Home, the browse-and-read section.
 *
 * | Section  | Routes |
 * |----------|--------|
 * | Home     | / |
 * | Home     | /book/<book>, /book/<book>/<chapter>   (book hubs and chapter readers) |
 * | Home     | /read/<book>/<chapter>                  (plain-text readers) |
 * | Home     | /scene/<id>                             (scene pages) |
 * | Home     | /ten-commandments                       (part of reading Exodus) |
 * | Home     | /person/<book>/<id>                     (people met while reading) |
 * | Home     | /trivia/<book>                          (book quizzes) |
 * | Home     | /timeline (with or without ?book=...), /plans, /plans/<id>, /progress, /quizzes |
 * | My Album | /collection (any ?tab=) |
 * | none     | /copyright and any other utility or unknown page (404, APIs) |
 *
 * Matching ignores the query string, the hash and a trailing slash. A prefix only matches whole
 * segments, so /bookstore is not a book page. Active state is route-based only, never scroll-driven.
 */
const HOME_PREFIXES = [
  "/book",
  "/read",
  "/scene",
  "/ten-commandments",
  "/person",
  "/trivia",
  "/timeline",
  "/plans",
  "/progress",
  "/quizzes",
] as const;

function isUnder(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(prefix + "/");
}

export function navSectionForPath(pathname: string | null | undefined): MainNavId | null {
  const path = (pathname ?? "").split("?")[0].split("#")[0];
  const clean = path.endsWith("/") && path !== "/" ? path.slice(0, -1) : path || "/";
  if (clean === "/") return "scenes";
  if (isUnder(clean, "/collection")) return "collection";
  if (HOME_PREFIXES.some((prefix) => isUnder(clean, prefix))) return "scenes";
  return null;
}
