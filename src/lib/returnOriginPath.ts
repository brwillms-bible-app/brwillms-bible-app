/**
 * Client-safe return-origin helpers (no book/scene JSON), so layout client components such as the
 * Jump search and the ReturnOriginKeeper do not pull book data into the shared layout bundle.
 * Re-exported from @/lib/returnOrigin.
 */

export const FROM_PARAM = "from";
export const VIA_PARAM = "via";

export const SLUG = /^[a-z0-9-]{1,80}$/;
export const ALBUM_TABS = new Set(["cards", "favorites", "family-tree", "explore"]);

/** Add query params to an internal href, keeping any #hash at the end. */
export function addParams(href: string, params: Record<string, string | undefined>): string {
  if (!href.startsWith("/")) return href;
  const hashAt = href.indexOf("#");
  const hash = hashAt >= 0 ? href.slice(hashAt) : "";
  const base = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const qAt = base.indexOf("?");
  const path = qAt >= 0 ? base.slice(0, qAt) : base;
  const search = new URLSearchParams(qAt >= 0 ? base.slice(qAt + 1) : "");
  for (const [k, v] of Object.entries(params)) {
    if (v) search.set(k, v);
  }
  const qs = search.toString();
  return `${path}${qs ? `?${qs}` : ""}${hash}`;
}

/** A link that remembers where it was opened from. */
export function withFrom(href: string, from: string | undefined, via?: string): string {
  if (!from) return href;
  return addParams(href, { [FROM_PARAM]: from, [VIA_PARAM]: via });
}

export const TRAIL_SEP = "~";
export const MAX_TRAIL = 6;

/**
 * ?via= carries the reader's trail: the origin page's own ?from=, optionally followed by "~" and the
 * rest of the trail, so Back, Back, Back retraces every step (Album -> Quizzes -> quiz -> chapter ...).
 */
export function joinTrail(from: string | null | undefined, via: string | null | undefined): string | undefined {
  if (!from) return undefined;
  const parts = [from, ...(via ? via.split(TRAIL_SEP) : [])].filter(Boolean);
  return parts.slice(0, MAX_TRAIL).join(TRAIL_SEP);
}

/** The origin token for the page currently being viewed, so its outbound links can carry it. */
export function originForLocation(pathname: string, search?: string | null): string | undefined {
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const params = new URLSearchParams((search ?? "").replace(/^\?/, ""));
  if (path === "/") return "home";
  if (path === "/collection") {
    const tab = params.get("tab");
    return tab && ALBUM_TABS.has(tab) ? `album:${tab}` : "album";
  }
  if (path === "/timeline") {
    const book = params.get("book");
    return book && SLUG.test(book) ? `timeline:${book}` : "timeline";
  }
  if (path === "/plans") return "plans";
  let m = /^\/plans\/([^/]+)$/.exec(path);
  if (m) return `plan:${m[1]}`;
  if (path === "/maps") return "maps";
  if (path === "/quizzes") return "quizzes";
  m = /^\/trivia\/([^/]+)$/.exec(path);
  if (m) return `trivia:${m[1]}`;
  if (path === "/progress") return "progress";
  if (path === "/copyright") return "copyright";
  if (path === "/meet-jesus") return "meet-jesus";
  if (path === "/on-your-mind") return "on-your-mind";
  if (path === "/topics") return "topics";
  m = /^\/topics\/([^/]+)$/.exec(path);
  if (m) return `topic:${m[1]}`;
  if (path === "/ten-commandments") return "commandments";
  m = /^\/book\/([^/]+)$/.exec(path);
  if (m) return `book:${m[1]}`;
  m = /^\/(?:book|read)\/([^/]+)\/(\d+)$/.exec(path);
  if (m) return `chapter:${m[1]}:${m[2]}`;
  m = /^\/scene\/([^/]+)$/.exec(path);
  if (m) return `scene:${decodeURIComponent(m[1])}`;
  m = /^\/person\/([^/]+)\/([^/]+)$/.exec(path);
  if (m) return `person:${m[1]}:${m[2]}`;
  return undefined;
}

/** Paths whose Back button honours ?from=. Other internal links are left alone. */
export function honoursFrom(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  const path = href.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (path === "/") return false;
  return (
    /^\/(?:collection|timeline|plans|maps|quizzes|progress|copyright|meet-jesus|on-your-mind|ten-commandments|topics)$/.test(path) ||
    /^\/(?:plans|trivia|topics|book|scene)\/[^/]+$/.test(path) ||
    /^\/(?:book|read)\/[^/]+\/\d+$/.test(path) ||
    /^\/person\/[^/]+\/[^/]+$/.test(path)
  );
}
