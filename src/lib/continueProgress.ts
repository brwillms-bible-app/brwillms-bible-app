import { findBookScene, getBookIndex, scenesInStoryOrder } from "@/lib/books";
import { readCollectionProgress } from "@/lib/collectionProgressStore";
import { V1_SCENE_IDS } from "@/lib/v1Scope";
import { chapterHrefForScene, chapterResumeHref, launchSceneTable } from "@/lib/resumeChapter";
import {
  activePlanFromState,
  hasChosenReadingPath,
  localDateStamp,
  readReadingPlan,
  resolveDayHref,
  resolveTodayReading,
} from "@/lib/readingPlans";

export const LAST_SCENE_STORAGE_KEY = "pba.lastScene.v1";
export const LAST_SCENE_EVENT = "pba:last-scene";

/** How long a return counts as the same visit and should reopen the exact verse. */
export const RESUME_WINDOW_MS = 4 * 60 * 60 * 1000;

export const START_SCENE_ID = "creation-light";
export const START_SCENE_SHORT = "Day One";
export const START_SCENE_BLURB =
  "God speaks, and light shines into the darkness. The story of the world begins here.";

export interface LastScene {
  sceneId: string;
  at: number;
  verse?: number;
  href?: string;
}

export interface SceneSummary {
  id: string;
  title: string;
  image: string;
  passage: string;
}

export type ContinueKind = "start" | "continue" | "up-next" | "finished";

export interface ContinueChoice {
  kind: ContinueKind;
  sceneId: string | null;
  title: string | null;
  image: string | null;
  passage: string | null;
  earnedCount: number;
  total: number;
  earnedSceneIds: string[];
  /** Scene the Continue card points at (also the Next ribbon), or null when finished. */
  nextSceneId: string | null;
  verse?: number;
  href?: string;
}

export function v1SceneSummaries(): SceneSummary[] {
  const book = getBookIndex("genesis");
  const scenes = book ? scenesInStoryOrder(book) : [];
  const byId = new Map(scenes.map((scene) => [scene.id, scene]));
  return V1_SCENE_IDS.map((id) => {
    const scene = byId.get(id);
    return {
      id,
      title: scene?.title ?? id,
      image: scene?.thumbnail ?? "",
      passage: scene?.reference ?? "",
    };
  });
}

export function sceneSummaryForId(id: string): SceneSummary | null {
  if (!id) return null;
  const v1 = v1SceneSummaries().find((scene) => scene.id === id);
  if (v1) return v1;
  const found = findBookScene(id);
  if (!found) return null;
  return {
    id,
    title: found.entry.title,
    image: found.entry.thumbnail ?? "",
    passage: found.entry.reference ?? "",
  };
}

export function earnedV1SceneIds(completedSceneIds: readonly string[]): string[] {
  const allowed = new Set<string>(V1_SCENE_IDS);
  const earned: string[] = [];
  const seen = new Set<string>();
  for (const id of completedSceneIds) {
    if (!allowed.has(id) || seen.has(id)) continue;
    seen.add(id);
    earned.push(id);
  }
  return earned;
}

export function nextUnearnedV1SceneId(earnedSceneIds: readonly string[]): string | undefined {
  const have = new Set(earnedSceneIds);
  return V1_SCENE_IDS.find((id) => !have.has(id));
}

export function normalizeVerse(raw: unknown): number | undefined {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1) return undefined;
  return raw;
}

/** Only in-app scene or chapter paths, optionally with a #vN hash. */
export function isResumeHref(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//") || href.includes("\\")) return false;
  const path = href.split("#")[0].split("?")[0];
  return (
    /^\/scene\/[A-Za-z0-9-]+$/.test(path) ||
    /^\/book\/[A-Za-z0-9_-]+\/\d+$/.test(path) ||
    /^\/read\/[A-Za-z0-9_-]+\/\d+$/.test(path)
  );
}

export function continueHref(sceneId: string | null | undefined, verse?: number | null, href?: string | null): string {
  if (href && isResumeHref(href)) return href;
  if (!sceneId) return "/";
  const n = normalizeVerse(verse ?? undefined);
  return n ? `/scene/${sceneId}#v${n}` : `/scene/${sceneId}`;
}

/**
 * Where a RESUME lands (Option B): the chapter reader at the verse where the reader stopped,
 * never the scene page. A saved scene (or an older /scene/... position) is mapped to its chapter.
 * A scene that cannot be mapped keeps its own href so a resume never dead-ends.
 * Starting a scene (Start here, Up next) still uses continueHref.
 */
export function resumeTargetHref(sceneId: string | null | undefined, verse?: number | null, href?: string | null): string {
  if (href && isResumeHref(href)) return chapterResumeHref(href, verse);
  if (!sceneId) return "/";
  return chapterHrefForScene(sceneId, verse) ?? continueHref(sceneId, verse);
}

export function resumeHref(last: LastScene): string | null {
  if (last.href && isResumeHref(last.href)) return chapterResumeHref(last.href, last.verse);
  if (last.sceneId) return resumeTargetHref(last.sceneId, last.verse);
  return null;
}

export function parseLastScene(raw: unknown): LastScene | null {
  if (!raw || typeof raw !== "object") return null;
  const sceneIdRaw = (raw as { sceneId?: unknown }).sceneId;
  const at = (raw as { at?: unknown }).at;
  const hrefRaw = (raw as { href?: unknown }).href;
  const href = typeof hrefRaw === "string" && isResumeHref(hrefRaw) ? hrefRaw : undefined;
  const sceneId = typeof sceneIdRaw === "string" ? sceneIdRaw : "";
  if (!sceneId && !href) return null;
  const when = typeof at === "number" && Number.isFinite(at) ? at : 0;
  const verse = normalizeVerse((raw as { verse?: unknown }).verse);
  const value: LastScene = { sceneId, at: when };
  if (verse) value.verse = verse;
  if (href) value.href = href;
  return value;
}

export function readLastScene(): LastScene | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_SCENE_STORAGE_KEY);
    if (!raw) return null;
    return parseLastScene(JSON.parse(raw));
  } catch {
    return null;
  }
}

function sameReadingTarget(prev: LastScene, sceneId?: string, href?: string): boolean {
  if (sceneId && prev.sceneId === sceneId) return true;
  if (href && prev.href) {
    return prev.href.split("#")[0] === href.split("#")[0];
  }
  return false;
}

export function writeLastPosition(input: {
  sceneId?: string;
  href?: string;
  verse?: number;
  at?: number;
}): LastScene | null {
  if (typeof window === "undefined") return null;
  const prev = readLastScene();
  const sceneId = input.sceneId?.trim() || "";
  const requestedHref = input.href && isResumeHref(input.href) ? input.href : undefined;
  const verse =
    normalizeVerse(input.verse) ?? (prev && sameReadingTarget(prev, sceneId || undefined, requestedHref) ? prev.verse : undefined);
  const href = requestedHref ?? (sceneId ? resumeTargetHref(sceneId, verse, prev && sameReadingTarget(prev, sceneId) ? prev.href : undefined) : undefined);
  if (!sceneId && !href) return null;
  const value: LastScene = { sceneId, at: input.at ?? Date.now() };
  if (verse) value.verse = verse;
  if (href) value.href = href;
  try {
    window.localStorage.setItem(LAST_SCENE_STORAGE_KEY, JSON.stringify(value));
    window.dispatchEvent(new Event(LAST_SCENE_EVENT));
  } catch {
    /* Private mode or a full store should not break the scene page. */
  }
  return value;
}

export function writeLastScene(sceneId: string, at: number = Date.now()): LastScene | null {
  if (!sceneId) return null;
  return writeLastPosition({ sceneId, at });
}

export function clearLastScene(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LAST_SCENE_STORAGE_KEY);
    window.dispatchEvent(new Event(LAST_SCENE_EVENT));
  } catch {
    /* Private mode or a full store should not break the page. */
  }
}

export function isFreshResume(at: number, now: number = Date.now()): boolean {
  return Number.isFinite(at) && at > 0 && now - at >= 0 && now - at < RESUME_WINDOW_MS;
}

export function isHomePath(pathname: string): boolean {
  const path = pathname.split("?")[0].split("#")[0];
  return path === "/" || path === "";
}

/** Journey book hub (`/book/genesis`), not a chapter (`/book/genesis/12`). */
export function isBookHubPath(pathname: string): boolean {
  const path = (pathname.split("?")[0].split("#")[0] || "").replace(/\/$/, "") || "/";
  return /^\/book\/[A-Za-z0-9_-]+$/.test(path);
}

export function isSameOriginReferrer(referrer: string, origin: string): boolean {
  if (!referrer) return false;
  try {
    return new URL(referrer).origin === origin;
  } catch {
    return false;
  }
}

export type LaunchDecision = { action: "stay" } | { action: "replace"; href: string };

/**
 * Cold launch of the site or home-screen PWA: a short-window return goes
 * straight to the last verse; otherwise home. Same-origin referrers and
 * deep links (scene, chapter, collection, etc.) are left alone.
 */
export function resolveLaunchNavigation(input: {
  pathname: string;
  hash?: string;
  search?: string;
  referrer: string;
  origin: string;
  standalone: boolean;
  last: LastScene | null;
  now?: number;
}): LaunchDecision {
  if (input.search && /(?:^|[?&])review=/.test(input.search)) return { action: "stay" };
  if (isSameOriginReferrer(input.referrer, input.origin)) return { action: "stay" };
  const home = isHomePath(input.pathname);
  const launchPath = home || (input.standalone && isBookHubPath(input.pathname));
  if (!launchPath) return { action: "stay" };

  const now = input.now ?? Date.now();
  const last = input.last;
  if (last && isFreshResume(last.at, now)) {
    const href = resumeHref(last);
    if (!href) return { action: "stay" };
    const current = `${input.pathname.split("?")[0]}${input.hash ?? ""}`;
    if (current === href) return { action: "stay" };
    return { action: "replace", href };
  }
  if (home) return { action: "stay" };
  return { action: "replace", href: "/" };
}

/**
 * Inline boot script: run before paint so a return does not flash the wrong page. A saved scene
 * position is mapped to its chapter (table below), so a short-window return lands in the chapter
 * reader at the verse, never on the scene page. `review=` still bypasses everything.
 * Built on demand (not at import) so client bundles do not pay for the scene table.
 */
export function resumeBootScript(): string {
  return `(function(){try{var W=${RESUME_WINDOW_MS};var K=${JSON.stringify(
    LAST_SCENE_STORAGE_KEY,
  )};var T=${JSON.stringify(launchSceneTable())};var loc=location;if(/[?&]review=/.test(loc.search||""))return;var path=loc.pathname||"/";var ref=document.referrer||"";var origin=loc.origin;var same=false;if(ref){try{same=new URL(ref).origin===origin;}catch(e){}}if(same)return;var home=path==="/"||path==="";var hub=/^\\/book\\/[A-Za-z0-9_-]+\\/?$/.test(path);var standalone=false;try{standalone=window.matchMedia("(display-mode: standalone)").matches||!!window.navigator.standalone;}catch(e){}if(!(home||(standalone&&hub)))return;var last=null;try{var raw=localStorage.getItem(K);last=raw?JSON.parse(raw):null;}catch(e){last=null;}function okHref(h){if(typeof h!=="string"||h.charAt(0)!=="/"||h.indexOf("//")===0||h.indexOf("\\\\")>=0)return false;var p=h.split("#")[0].split("?")[0];return /^\\/scene\\/[A-Za-z0-9-]+$/.test(p)||/^\\/book\\/[A-Za-z0-9_-]+\\/\\d+$/.test(p)||/^\\/read\\/[A-Za-z0-9_-]+\\/\\d+$/.test(p);}function posInt(v){return typeof v==="number"&&v>0&&Math.floor(v)===v;}function chapterOf(id,v){var e=T[id];if(!e)return null;var sc=e[1],sv=e[2],ec=e[3],ev=e[4],ch,vs;if(!posInt(v)){ch=sc;vs=sv;}else if(sc===ec){ch=sc;vs=(v>=sv&&v<=ev)?v:sv;}else if(v>=sv){ch=sc;vs=v;}else if(v<=ev){ch=ec;vs=v;}else{ch=sc;vs=sv;}return (e[0].charAt(0)==="r"?"/read/":"/book/")+e[0].slice(1)+"/"+ch+"#v"+vs;}function target(){if(last&&okHref(last.href)){var m=/^\\/scene\\/([A-Za-z0-9-]+)/.exec(last.href);if(!m)return last.href;var hv=/#v(\\d+)$/.exec(last.href);var c=chapterOf(m[1],posInt(last.verse)?last.verse:(hv?Number(hv[1]):undefined));return c||last.href;}var id=last&&last.sceneId;if(typeof id!=="string"||!id)return null;var v=last.verse;var ch=chapterOf(id,v);if(ch)return ch;if(posInt(v))return "/scene/"+id+"#v"+v;return "/scene/"+id;}if(last&&typeof last==="object"){var at=typeof last.at==="number"&&isFinite(last.at)?last.at:0;var now=Date.now();if(at>0&&now-at>=0&&now-at<W){var t=target();if(!t)return;var cur=path+(loc.hash||"");if(cur!==t)loc.replace(t);return;}}if(!home)loc.replace("/");}catch(e){}})();`;
}

/** Chapter number span of a scene reference such as "John 7:53-8:11" or "Genesis 23:1-20". */
export function chapterSpanForReference(reference: string): [number, number] | null {
  const m = reference.match(/(\d+):\d+(?:\s*[-\u2013]\s*(?:(\d+):)?\d+)?/);
  if (!m) return null;
  const start = Number(m[1]);
  const end = m[2] ? Number(m[2]) : start;
  return [start, end];
}

/** Art for a chapter of a book: the first built scene that covers that chapter, from the same book. */
export function chapterArt(slug: string, chapter: number): string | null {
  const book = getBookIndex(slug);
  if (!book) return null;
  for (const scene of scenesInStoryOrder(book)) {
    if (!scene.thumbnail) continue;
    const span = chapterSpanForReference(scene.reference ?? "");
    if (span && chapter >= span[0] && chapter <= span[1]) return scene.thumbnail;
  }
  return null;
}

/** Verse saved in a chapter href's #vN hash, if any. */
function verseFromHrefHash(href: string): number | undefined {
  const m = href.match(/#v(\d+)$/);
  const n = m ? Number(m[1]) : NaN;
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

function chapterLabelFromHref(href: string, verse?: number): { title: string; passage: string | null; image: string | null } | null {
  const match = href.split("#")[0].match(/^\/(?:book|read)\/([A-Za-z0-9_-]+)\/(\d+)$/);
  if (!match) return null;
  const book = getBookIndex(match[1]);
  const name = book?.name ?? match[1].replace(/_/g, " ");
  const chapter = Number(match[2]);
  const title = `${name} ${chapter}`;
  // Never repeat the title as the subtitle; show the verse when we know it (the saved verse, or the #vN in the href).
  // H3 (council review, Dec 21, 2026): phone sometimes saves the chapter with #vN but no verse field; use the hash,
  // and otherwise say nothing rather than borrowing another scene's passage (e.g. "John 1:1-18" under "John 20").
  const v = verse ?? verseFromHrefHash(href);
  const passage = v ? `Verse ${v}` : null;
  return { title, passage, image: chapterArt(match[1], chapter) };
}

export function resolveContinueChoice(input: {
  completedSceneIds?: readonly string[];
  lastSceneId?: string | null;
  last?: LastScene | null;
  scenes?: SceneSummary[];
}): ContinueChoice {
  const scenes = input.scenes ?? v1SceneSummaries();
  const byId = new Map(scenes.map((scene) => [scene.id, scene]));
  const earnedSceneIds = earnedV1SceneIds(input.completedSceneIds ?? []);
  const total = V1_SCENE_IDS.length;
  const earnedCount = earnedSceneIds.length;
  const start = byId.get(START_SCENE_ID) ?? scenes[0];
  const nextInOrder = nextUnearnedV1SceneId(earnedSceneIds);
  const last = input.last ?? (input.lastSceneId ? { sceneId: input.lastSceneId, at: 0 } : null);
  const lastId = last?.sceneId || undefined;
  const lastSummary = lastId ? sceneSummaryForId(lastId) ?? byId.get(lastId) : undefined;
  const pick = (kind: ContinueKind, id: string | null, extra?: Partial<ContinueChoice>): ContinueChoice => {
    const scene = (id ? lastSummary && lastSummary.id === id ? lastSummary : byId.get(id) : undefined) ?? (id ? sceneSummaryForId(id) : null);
    const verse = extra?.verse ?? (id && last && last.sceneId === id ? last.verse : undefined);
    const lastHere = id && last && last.sceneId === id ? last.href : undefined;
    // A resume opens the chapter at the verse; starting a scene (start / up-next) opens the scene.
    const href =
      extra?.href ??
      (id ? (kind === "continue" ? resumeTargetHref(id, verse, lastHere) : continueHref(id, verse, lastHere)) : undefined);
    const chapterLabel =
      kind === "continue" && href && !href.startsWith("/scene/") ? chapterLabelFromHref(href, verse) : null;
    return {
      kind,
      sceneId: scene?.id ?? id,
      title: extra?.title ?? chapterLabel?.title ?? scene?.title ?? null,
      image: extra && "image" in extra ? (extra.image ?? null) : (scene?.image ?? start?.image ?? null),
      // A chapter resume keeps its own line ("Verse N" or none); never fall back to a scene passage from elsewhere.
      passage:
        extra && "passage" in extra
          ? (extra.passage ?? null)
          : chapterLabel
            ? chapterLabel.passage
            : (scene?.passage ?? null),
      earnedCount,
      total,
      earnedSceneIds,
      nextSceneId: kind === "finished" ? null : (scene?.id ?? id),
      verse,
      href,
    };
  };

  if (last && lastId && lastSummary) {
    return pick("continue", lastId);
  }
  if (last?.href && isResumeHref(last.href)) {
    const label = chapterLabelFromHref(last.href, last.verse);
    return pick("continue", lastId ?? null, {
      title: label?.title ?? "Continue reading",
      passage: label ? label.passage : null,
      href: chapterResumeHref(
        last.verse ? (last.href.includes("#") ? last.href : `${last.href.split("?")[0]}#v${last.verse}`) : last.href,
        last.verse,
      ),
      verse: last.verse,
      image: label?.image ?? null,
    });
  }

  if (earnedCount === 0 && !lastId) {
    return pick("start", start?.id ?? START_SCENE_ID);
  }
  if (!nextInOrder) {
    return pick("finished", null);
  }
  return pick("up-next", nextInOrder);
}

/** Read collection + last-scene storage and resolve the continue card. Safe on the server (start fallback). */
export function readContinueChoice(): ContinueChoice {
  if (typeof window === "undefined") {
    return resolveContinueChoice({});
  }
  const last = readLastScene();
  return resolveContinueChoice({
    completedSceneIds: readCollectionProgress().completedSceneIds,
    lastSceneId: last?.sceneId,
    last,
  });
}

/** Continue tab: last scene, chapter, or plan day; Genesis hub only for brand-new readers. */
export function continueTabHref(): string {
  const last = readLastScene();
  const fromLast = last ? resumeHref(last) : null;
  if (fromLast) return fromLast;
  const state = readReadingPlan();
  if (hasChosenReadingPath(state)) {
    const plan = activePlanFromState(state);
    if (plan) {
      const today = resolveTodayReading(state, localDateStamp());
      if (today.day) return resolveDayHref(today.day.passages).href;
    }
  }
  return "/book/genesis";
}

/** True when the reader has a scene or chapter to resume, not a first visit. */
export function hasResumeTarget(): boolean {
  const last = readLastScene();
  return Boolean(last && resumeHref(last));
}

