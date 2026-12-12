export const MAIN_NAV = [
  { id: "journey", href: "/book/genesis", label: "Continue" },
  { id: "scenes", href: "/", label: "Home" },
  { id: "collection", href: "/collection", label: "My Album" },
] as const;

export type MainNavId = (typeof MAIN_NAV)[number]["id"];

/**
 * Map the current route to a top-bar section.
 * Home (`/`) is the Home tab. Nested routes stay in their section: /scene/:id → Home,
 * /book/:slug, /book/:slug/:chapter, and /read/:slug/:chapter → Continue, /collection → My Album.
 * Quizzes is a coming-soon page and is left out of the header until it has content.
 * Other pages (copyright, quizzes, 404, APIs) have no active section.
 */
export function navSectionForPath(pathname: string | null | undefined): MainNavId | null {
  const path = (pathname ?? "").split("?")[0].split("#")[0];
  const clean = path.endsWith("/") && path !== "/" ? path.slice(0, -1) : path || "/";
  if (clean === "/") return "scenes";
  if (clean === "/scene" || clean.startsWith("/scene/")) return "scenes";
  if (clean === "/timeline") return "scenes";
  if (clean === "/book" || clean.startsWith("/book/")) return "journey";
  if (clean === "/read" || clean.startsWith("/read/")) return "journey";
  if (clean === "/ten-commandments") return "collection";
  if (clean === "/collection" || clean.startsWith("/collection/")) return "collection";
  return null;
}
