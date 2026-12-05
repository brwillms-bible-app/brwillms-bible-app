import votdPool from "@/data/votd-verses.json";
import { versesForTranslation, type PdTranslationId } from "@/lib/scripture/pdGenesis";
import { BUNDLED_BSB_BOOKS } from "@/lib/scripture/bsbGenesis";
import type { TranslationId } from "@/lib/appSettings";

export const VOTD_STORAGE_KEY = "pba.votd.v1";
export const VOTD_EVENT = "pba:votd";

/** Canonical calendar for the daily pick, so everyone sees the same verse that day. */
export const VOTD_TIME_ZONE = "America/Chicago";

/** First calendar day of the current pool cycle (YYYY-MM-DD in America/Chicago). */
export const VOTD_EPOCH = "2026-01-01";

/**
 * Multiplier coprime to the pool length. Index = (dayNumber * multiplier) mod N
 * visits every verse exactly once before repeating.
 */
export const VOTD_CYCLE_MULTIPLIER = 179;

export const VOTD_SOURCE_URL = (votdPool as { _source: string })._source;

export interface VotdVerse {
  ref: string;
  text: string;
}

interface VotdPoolFile {
  _source: string;
  _note?: string;
  translation: string;
  verses: VotdVerse[];
}

const pool = votdPool as VotdPoolFile;

export const VOTD_POOL: readonly VotdVerse[] = pool.verses;

export const VOTD_REFS: readonly string[] = VOTD_POOL.map((verse) => verse.ref);

export type VotdRef = string;

export interface VotdState {
  /** America/Chicago YYYY-MM-DD of the last day the popup was shown (or dismissed). */
  lastShown: string | null;
}

export interface BundledVerse {
  ref: string;
  text: string;
  translationId: Exclude<TranslationId, "esv">;
}

export interface ParsedVotdRef {
  book: string;
  chapter: number;
  startVerse: number;
  endVerse: number;
}

export interface VotdContextLink {
  href: string;
  inApp: boolean;
  book: string;
  chapter: number;
  startVerse: number;
}

const REF_PATTERN =
  /^((?:[1-3] )?[A-Za-z][A-Za-z ]*?)\s+(\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/;

const BY_REF = new Map(VOTD_POOL.map((verse) => [verse.ref, verse]));

/** Today's date in America/Chicago, as YYYY-MM-DD. */
export function chicagoDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: VOTD_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Today's date in the device's local timezone, as YYYY-MM-DD. Kept for callers outside VOTD. */
export function localDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateStamp(dateStamp: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStamp);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Whole days from the pool epoch to a YYYY-MM-DD stamp (calendar math, not timezone). */
export function dayNumberFromStamp(dateStamp: string, epoch: string = VOTD_EPOCH): number {
  const day = parseDateStamp(dateStamp);
  const start = parseDateStamp(epoch);
  if (!day || !start) return 0;
  const utc = Date.UTC(day[0], day[1] - 1, day[2]);
  const origin = Date.UTC(start[0], start[1] - 1, start[2]);
  return Math.round((utc - origin) / 86400000);
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x;
}

/** Stable 0..n-1 index from a YYYY-MM-DD stamp. Visits every verse once per cycle. */
export function votdIndexForDate(dateStamp: string, count = VOTD_POOL.length): number {
  if (count <= 0) return 0;
  if (gcd(VOTD_CYCLE_MULTIPLIER, count) !== 1) return 0;
  const day = dayNumberFromStamp(dateStamp);
  const n = ((day % count) + count) % count;
  return (n * (VOTD_CYCLE_MULTIPLIER % count)) % count;
}

export function verseRefForDate(dateStamp: string = chicagoDateString()): string {
  return VOTD_POOL[votdIndexForDate(dateStamp)]!.ref;
}

export function verseForDate(dateStamp: string = chicagoDateString()): VotdVerse {
  return VOTD_POOL[votdIndexForDate(dateStamp)]!;
}

export function verseFromPool(ref: string): VotdVerse | undefined {
  return BY_REF.get(ref);
}

export function parseVotd(raw: unknown): VotdState {
  if (!raw || typeof raw !== "object") return { lastShown: null };
  const lastShown = (raw as { lastShown?: unknown }).lastShown;
  if (typeof lastShown !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(lastShown)) {
    return { lastShown: null };
  }
  return { lastShown };
}

export function readVotd(): VotdState {
  if (typeof window === "undefined") return { lastShown: null };
  try {
    const raw = window.localStorage.getItem(VOTD_STORAGE_KEY);
    if (!raw) return { lastShown: null };
    return parseVotd(JSON.parse(raw));
  } catch {
    return { lastShown: null };
  }
}

export function markVotdShown(dateStamp: string = chicagoDateString()): VotdState {
  const next = { lastShown: dateStamp };
  if (typeof window === "undefined") return next;
  try {
    window.localStorage.setItem(VOTD_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(VOTD_EVENT));
  } catch {
    /* Private mode should not break the page. */
  }
  return next;
}

export function shouldShowVotd(options: {
  enabled: boolean;
  lastShown: string | null;
  today?: string;
  pathname?: string | null;
  hardResetOpen?: boolean;
  /** When false, the first-visit path has not been chosen — never show a modal. */
  hasChosenPath?: boolean;
}): boolean {
  if (!options.enabled) return false;
  if (options.hardResetOpen) return false;
  if (options.hasChosenPath === false) return false;
  const path = options.pathname ?? "";
  if (path === "/support" || path.startsWith("/support/")) return false;
  const today = options.today ?? chicagoDateString();
  return options.lastShown !== today;
}

export function bundledVerseText(
  ref: string,
  translationId: Exclude<TranslationId, "esv">,
): BundledVerse | undefined {
  if (translationId === "bsb") {
    const fromPool = verseFromPool(ref);
    if (fromPool) {
      return { ref: fromPool.ref, text: fromPool.text, translationId: "bsb" };
    }
  }
  const verses = versesForTranslation(translationId, ref);
  if (!verses?.length) return undefined;
  return {
    ref,
    text: verses.map((verse) => verse.text).join(" "),
    translationId,
  };
}

export function translationShort(id: TranslationId): string {
  return id.toUpperCase();
}

export function parseVotdRef(ref: string): ParsedVotdRef | null {
  const match = REF_PATTERN.exec(ref.trim());
  if (!match) return null;
  const book = match[1];
  const chapter = Number(match[2]);
  const startVerse = Number(match[3]);
  const endChapter = match[4] ? Number(match[4]) : chapter;
  const endVerse = match[5] ? Number(match[5]) : startVerse;
  if (endChapter !== chapter) return null;
  return { book, chapter, startVerse, endVerse };
}

/** BibleHub BSB chapter URL, matching the reading-plan pattern. */
export function bibleHubBsbHref(book: string, chapter: number): string {
  const display = book === "Psalm" ? "Psalms" : book === "Song of Solomon" ? "Song of Songs" : book;
  const hubSlug = display === "Song of Songs" ? "songs" : display.toLowerCase().replace(/\s+/g, "_");
  return `https://biblehub.com/bsb/${hubSlug}/${chapter}.htm`;
}

export function inAppChapterPath(book: string, chapter: number, verse: number): string | null {
  const bundled = BUNDLED_BSB_BOOKS[book];
  if (!bundled || chapter < 1 || chapter > bundled.lastChapter) return null;
  return `/book/${bundled.slug}/${chapter}#v${verse}`;
}

/**
 * "Read in context" target. Genesis and John open the in-app chapter (with a verse anchor).
 * Every other book uses the reading plan's BibleHub BSB chapter link.
 */
export function votdContextLink(ref: string, origin = ""): VotdContextLink | null {
  const parsed = parseVotdRef(ref);
  if (!parsed) return null;
  const path = inAppChapterPath(parsed.book, parsed.chapter, parsed.startVerse);
  if (path) {
    const root = origin.replace(/\/$/, "");
    return {
      href: root ? `${root}${path}` : path,
      inApp: true,
      book: parsed.book,
      chapter: parsed.chapter,
      startVerse: parsed.startVerse,
    };
  }
  return {
    href: bibleHubBsbHref(parsed.book, parsed.chapter),
    inApp: false,
    book: parsed.book,
    chapter: parsed.chapter,
    startVerse: parsed.startVerse,
  };
}

/** Share body: official BSB text, then the reference. Text is not altered. */
export function votdShareText(verse: VotdVerse): string {
  return `${verse.text}\n\n— ${verse.ref} (BSB)`;
}

export function votdSharePayload(
  verse: VotdVerse,
  origin: string,
): { title: string; text: string; url: string } {
  const context = votdContextLink(verse.ref, origin);
  return {
    title: `${verse.ref} (BSB)`,
    text: votdShareText(verse),
    url: context?.href ?? origin,
  };
}

export async function copyTextToClipboard(value: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* Fall through to the execCommand path. */
  }
  if (typeof document === "undefined") return false;
  try {
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "0";
    field.style.left = "-9999px";
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand("copy");
    field.remove();
    return ok;
  } catch {
    return false;
  }
}
