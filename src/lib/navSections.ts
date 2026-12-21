export const MAIN_NAV = [
  { id: "scenes", href: "/", label: "Home" },
  { id: "collection", href: "/collection", label: "My Album" },
] as const;

export type MainNavId = (typeof MAIN_NAV)[number]["id"];

/**
 * Route-to-section map for the top bar (updated Dec 21, 2026, A7):
 * Only "/" highlights Home, and "/collection" highlights My Album. Secondary pages
 * (/book, /read, /scene, /plans, /quizzes, /timeline, /progress, /maps, /meet-jesus, etc.)
 * do not falsely mark Home as aria-current="page".
 */
function isUnder(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(prefix + "/");
}

export function navSectionForPath(pathname: string | null | undefined): MainNavId | null {
  const path = (pathname ?? "").split("?")[0].split("#")[0];
  const clean = path.endsWith("/") && path !== "/" ? path.slice(0, -1) : path || "/";
  if (clean === "/") return "scenes";
  if (isUnder(clean, "/collection")) return "collection";
  return null;
}
