/**
 * Wide Home reader states for the left-bar dashboard (Barry, Dec 29, 2026).
 * Priority: an active reading plan first; otherwise brand-new readers (never started Meet Jesus)
 * begin with Water into Wine; readers partway through Meet Jesus continue their next story;
 * readers who finished Meet Jesus with no active plan choose Genesis, John, or another plan.
 */
export type HomeReaderState = "new" | "meet-jesus" | "finished" | "plan";

export function homeReaderState(input: {
  planActive: boolean;
  planFinished?: boolean;
  meetJesusStarted: boolean;
  meetJesusAllDone: boolean;
}): HomeReaderState {
  if (input.planActive) return "plan";
  if (input.planFinished || input.meetJesusAllDone) return "finished";
  if (input.meetJesusStarted) return "meet-jesus";
  return "new";
}

/** Routes where the wide left bar collapses to a 56px icon rail. */
export function isCompactRailPath(pathname: string | null | undefined): boolean {
  const path = (pathname ?? "").split("?")[0].split("#")[0];
  return /^\/(book|read)\/[a-z0-9-]+(\/\d+)?\/?$/i.test(path);
}

/** Which left-bar destination is the current page. */
export function leftBarActiveId(pathname: string | null | undefined): string | null {
  const raw = (pathname ?? "").split("?")[0].split("#")[0];
  const path = raw.length > 1 && raw.endsWith("/") ? raw.slice(0, -1) : raw || "/";
  const under = (p: string) => path === p || path.startsWith(p + "/");
  if (path === "/") return "home";
  if (under("/book") || under("/read") || under("/scene") || under("/meet-jesus")) return "books";
  if (under("/plans")) return "plans";
  if (under("/maps")) return "maps";
  if (under("/timeline")) return "timeline";
  if (under("/quizzes") || under("/trivia")) return "quizzes";
  if (under("/topics")) return "topics";
  if (under("/collection")) return "album";
  if (under("/progress")) return "progress";
  return null;
}
