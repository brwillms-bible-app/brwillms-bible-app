/**
 * App-wide return origin (?from=) for Emmaus back-navigation (Barry's back-navigation rule, Dec 20, 2026).
 *
 * Every internal page a reader navigates into shows a prominent Back button at the top that returns to the
 * exact previous page and context. Links that cross pages carry where they came from as ?from=<origin>:
 *
 *   home                 Home (/)
 *   album                My Album (/collection)
 *   album:<tab>          a My Album tab (cards, favorites, family-tree, explore)
 *   timeline             Timeline (/timeline)
 *   timeline:<book>      a book's place on the Timeline: its hub Timeline group (/book/<book>#timeline).
 *                        (The standalone /timeline?book=<book> page was retired; old links redirect there.)
 *   plans                Reading plans (/plans)
 *   plan:<id>            a reading plan (/plans/<id>)
 *   maps                 Maps (/maps)
 *   quizzes              Quizzes (/quizzes)
 *   trivia:<book>        a book quiz (/trivia/<book>)
 *   progress             Progress (/progress)
 *   copyright            Copyright & Terms (/copyright)
 *   meet-jesus           Meet Jesus (/meet-jesus)
 *   on-your-mind         What's on your mind today? (/on-your-mind)
 *   topic:<slug>         a Subject Guide page (/topics/<slug>)
 *   commandments         The Ten Commandments (/ten-commandments)
 *   book:<slug>          a book page (/book/<slug>)
 *   chapter:<slug>:<n>   a chapter reader (/book/<slug>/<n> or /read/<slug>/<n>)
 *   scene:<id>           a scene page (/scene/<id>); scene:<id>:who lands on Explore this scene -> Who
 *   person:<slug>:<id>   a character profile (/person/<slug>/<id>); the profile's own ?from= rides as ?via=
 *
 * Labels are plain ("Back to The Empty Tomb"): never a cryptic suffix such as "· Who".
 * Anything unknown, malformed, or pointing at a page that does not exist resolves to undefined, and the
 * page falls back to its natural parent (book page, book hub, People section, Home).
 */
import { findBookScene, getRawBookIndex, listBookSlugs } from "@/lib/books";
import { getScene } from "@/lib/content";
import { displayBookName, getReadingPlan } from "@/lib/readingPlans/catalog";
import { bundledBookBySlug } from "@/lib/scripture/bsbGenesis";
import { hasBookPage } from "@/lib/plainReading";
import { peopleBackHref } from "@/lib/personHrefs";
import { ALBUM_TABS, FROM_PARAM, MAX_TRAIL, SLUG, TRAIL_SEP, VIA_PARAM, addParams, honoursFrom, withFrom } from "@/lib/returnOriginPath";

export { FROM_PARAM, VIA_PARAM, TRAIL_SEP, addParams, withFrom, joinTrail, originForLocation, honoursFrom } from "@/lib/returnOriginPath";


export interface BackTarget {
  href: string;
  /** Plain destination name, e.g. "The Empty Tomb". The button shows "← Back to <label>". */
  label: string;
  origin: string;
}

const PERSON_ID = /^[A-Za-z0-9_-]{1,80}$/;

function firstValue(value: string | string[] | undefined | null): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" ? v.trim() || undefined : undefined;
}

function bookName(slug: string): string | undefined {
  const raw = getRawBookIndex(slug);
  if (raw) return displayBookName(raw.name);
  const bundled = bundledBookBySlug(slug);
  return bundled ? displayBookName(bundled.name) : undefined;
}

function sceneTitle(sceneId: string): string | undefined {
  for (const slug of listBookSlugs()) {
    const entry = getRawBookIndex(slug)?.scenes.find((s) => s.id === sceneId);
    if (entry) return entry.title;
  }
  return getScene(sceneId)?.title;
}

function topicTitle(slug: string): string {
  const words = slug.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function chapterExists(slug: string, n: number): boolean {
  const bundled = bundledBookBySlug(slug);
  return Boolean(bundled && n >= 1 && n <= bundled.lastChapter);
}

function chapterHref(slug: string, n: number): string {
  return hasBookPage(slug) ? `/book/${slug}/${n}` : `/read/${slug}/${n}`;
}

function personExists(slug: string, id: string): boolean {
  return Boolean(getRawBookIndex(slug)?.cast.some((p) => p.id === id));
}

function personName(slug: string, id: string): string | undefined {
  return getRawBookIndex(slug)?.cast.find((p) => p.id === id)?.name;
}


function splitTrail(via: string | undefined): { head?: string; rest?: string } {
  if (!via) return {};
  const parts = via.split(TRAIL_SEP).filter(Boolean).slice(0, MAX_TRAIL);
  if (!parts.length) return {};
  // Keep only the leading run of valid origins in the rest of the trail.
  const restParts: string[] = [];
  for (const p of parts.slice(1)) {
    if (!resolveOriginBase(p)) break;
    restParts.push(p);
  }
  return { head: parts[0], rest: restParts.length ? restParts.join(TRAIL_SEP) : undefined };
}

/**
 * Resolve a ?from= value to a Back target. Returns undefined for missing, unknown, or invalid origins
 * so the caller can use its own fallback.
 */
export function resolveReturnOrigin(
  from: string | string[] | undefined | null,
  via?: string | string[] | undefined | null,
): BackTarget | undefined {
  const target = resolveOriginBase(from, via);
  if (!target) return undefined;
  const value = firstValue(from)!;
  const viaValue = firstValue(via);
  // ?via= is the origin page's own ?from=. Carry it back so the previous page still knows where IT came from
  // (Album -> Quizzes -> quiz: quiz Back -> /quizzes?from=album -> Back to My Album).
  if (!viaValue || viaValue === value || viaValue.length > 200) return target;
  const { head, rest } = splitTrail(viaValue);
  if (!head || head === value) return target;
  if (target.origin === "person") {
    // person targets fold the head into ?from=; keep the rest of the trail as ?via=.
    if (!rest || !target.href.includes(`${FROM_PARAM}=`)) return target;
    return { ...target, href: addParams(target.href, { [VIA_PARAM]: rest }) };
  }
  const [pathAndQuery] = splitHash(target.href);
  if (new URLSearchParams(pathAndQuery.split("?")[1] ?? "").has(FROM_PARAM)) return target;
  if (!honoursFrom(pathAndQuery) || !resolveOriginBase(head)) return target;
  return { ...target, href: addParams(target.href, { [FROM_PARAM]: head, [VIA_PARAM]: rest }) };
}

function splitHash(href: string): [string, string] {
  const i = href.indexOf("#");
  return i < 0 ? [href, ""] : [href.slice(0, i), href.slice(i)];
}

function resolveOriginBase(
  from: string | string[] | undefined | null,
  via?: string | string[] | undefined | null,
): BackTarget | undefined {
  const value = firstValue(from);
  if (!value || value.length > 200) return undefined;
  const viaValue = firstValue(via);

  switch (value) {
    // Older Home links carry the raw path ?from=%2F ("/") instead of "home" (H2).
    case "/":
    case "home":
      return { href: "/", label: "Home", origin: "home" };
    case "album":
      return { href: "/collection", label: "My Album", origin: "album" };
    case "timeline":
      return { href: "/timeline", label: "Timeline", origin: "timeline" };
    case "plans":
      return { href: "/plans", label: "Reading plans", origin: "plans" };
    case "maps":
      return { href: "/maps", label: "Maps", origin: "maps" };
    case "quizzes":
      return { href: "/quizzes", label: "Quizzes", origin: "quizzes" };
    case "progress":
      return { href: "/progress", label: "Progress", origin: "progress" };
    case "copyright":
      return { href: "/copyright", label: "Copyright & Terms", origin: "copyright" };
    case "meet-jesus":
      return { href: "/meet-jesus", label: "Meet Jesus", origin: "meet-jesus" };
    case "on-your-mind":
      return { href: "/on-your-mind", label: "What's on your mind today?", origin: "on-your-mind" };
    case "topics":
      return { href: "/topics", label: "Subject guide", origin: "topics" };
    case "commandments":
      return { href: "/ten-commandments", label: "The Ten Commandments", origin: "commandments" };
  }

  const colon = value.indexOf(":");
  if (colon < 0) return undefined;
  const kind = value.slice(0, colon);
  const rest = value.slice(colon + 1);

  if (kind === "album" && ALBUM_TABS.has(rest)) {
    return { href: `/collection?tab=${rest}`, label: "My Album", origin: "album" };
  }
  if (kind === "timeline" && SLUG.test(rest) && getRawBookIndex(rest)) {
    const name = bookName(rest) ?? rest;
    return { href: `/book/${rest}#timeline`, label: `${name} timeline`, origin: "timeline" };
  }
  if (kind === "plan") {
    const plan = SLUG.test(rest) ? getReadingPlan(rest) : undefined;
    return plan ? { href: `/plans/${plan.id}`, label: plan.title, origin: "plan" } : undefined;
  }
  if (kind === "trivia" && SLUG.test(rest) && getRawBookIndex(rest)) {
    return { href: `/trivia/${rest}`, label: `${bookName(rest) ?? rest} quiz`, origin: "trivia" };
  }
  if (kind === "topic" && SLUG.test(rest)) {
    return { href: `/topics/${rest}`, label: topicTitle(rest), origin: "topic" };
  }
  if (kind === "book" && rest.endsWith(":deeper")) {
    const slug = rest.slice(0, -":deeper".length);
    if (SLUG.test(slug) && hasBookPage(slug)) {
      return { href: "/book/" + slug + "#deeper", label: bookName(slug) ?? slug, origin: "book" };
    }
    return undefined;
  }
  if (kind === "book" && SLUG.test(rest) && hasBookPage(rest)) {
    return { href: `/book/${rest}`, label: bookName(rest) ?? rest, origin: "book" };
  }
  if (kind === "chapter") {
    const [slug, nRaw, extra] = rest.split(":");
    const n = Number(nRaw);
    if (extra !== undefined || !slug || !SLUG.test(slug) || !Number.isInteger(n) || !chapterExists(slug, n)) return undefined;
    return { href: chapterHref(slug, n), label: `${bookName(slug) ?? slug} ${n}`, origin: "chapter" };
  }
  if (kind === "scene") {
    const [sceneId, anchor, extra] = rest.split(":");
    if (extra !== undefined || !sceneId || !SLUG.test(sceneId)) return undefined;
    if (anchor !== undefined && anchor !== "who") return undefined;
    const title = sceneTitle(sceneId) ?? (findBookScene(sceneId) ? sceneId : undefined);
    if (!title) return undefined;
    return { href: `/scene/${sceneId}${anchor === "who" ? "#recap-who" : ""}`, label: title, origin: "scene" };
  }
  if (kind === "person") {
    const [slug, id, extra] = rest.split(":");
    if (extra !== undefined || !slug || !id || !SLUG.test(slug) || !PERSON_ID.test(id) || !personExists(slug, id)) return undefined;
    const viaHead = splitTrail(viaValue).head;
    const safeVia = viaHead && viaHead !== value && !viaHead.startsWith("person:") ? viaHead : undefined;
    const viaOk = safeVia && resolveReturnOrigin(safeVia) ? safeVia : undefined;
    return {
      href: withFrom(`/person/${slug}/${id}`, viaOk),
      label: personName(slug, id) ?? "profile",
      origin: "person",
    };
  }
  return undefined;
}


/** Fallback Back target for a book-owned page: its book page, or Home when the book has no page. */
export function bookFallback(slug: string, name?: string): BackTarget {
  if (hasBookPage(slug)) return { href: `/book/${slug}`, label: bookName(slug) ?? displayBookName(name ?? slug), origin: "book" };
  return { href: "/", label: "Home", origin: "home" };
}

export function homeFallback(): BackTarget {
  return { href: "/", label: "Home", origin: "home" };
}

export function peopleFallback(slug: string, name: string): BackTarget {
  return { href: peopleBackHref(slug), label: `People in ${displayBookName(name)}`, origin: "people" };
}

/** Page-level Back target: the ?from= origin when valid, else the fallback. Never points back at the page itself. */
export function pageBackTarget(
  query: { from?: string | string[]; via?: string | string[] } | undefined,
  fallback: BackTarget,
  selfPath?: string,
): BackTarget {
  const target = resolveReturnOrigin(query?.from, query?.via);
  if (!target) return fallback;
  if (selfPath && target.href.split(/[?#]/)[0] === selfPath) return fallback;
  return target;
}
