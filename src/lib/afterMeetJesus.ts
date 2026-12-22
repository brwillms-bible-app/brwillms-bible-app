import { meetJesusStoryForPlace } from "@/lib/meetJesusStarted";

/**
 * The "What's next?" card after all seven Meet Jesus stories (Barry approved for preview, Dec 21, 2026, 10:33 PM).
 * Pure helpers so the rules can be tested.
 */
export interface AfterMeetJesusInput {
  allDone: boolean;
  planActive: boolean;
  /** pba.lastScene.v1 */
  lastScene: unknown;
  /** pba.collection.v1 */
  collection: unknown;
  /** pba.listening.v1 */
  listening: unknown;
}

export interface NextRow {
  label: string;
  href: string;
}

function obj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}
function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** Chapters of a book the reader has finished, from read/Next records and finished chapter narration. */
export function finishedChapters(book: string, collection: unknown, listening: unknown): Set<number> {
  const out = new Set<number>();
  for (const key of strings(obj(collection)?.completedChapterKeys)) {
    const m = /^([a-z0-9-]+):(\d+)$/.exec(key);
    if (m && m[1] === book) out.add(Number(m[2]));
  }
  const scenes = obj(obj(listening)?.scenes) ?? {};
  for (const [key, value] of Object.entries(scenes)) {
    const m = /^chapter:([a-z0-9-]+)-(\d+)$/.exec(key);
    if (m && m[1] === book && obj(value)?.completed === true) out.add(Number(m[2]));
  }
  return out;
}

function lastChapterOf(book: string, lastScene: unknown): number | null {
  const href = obj(lastScene)?.href;
  if (typeof href !== "string") return null;
  const m = new RegExp("^/book/" + book + "/(\\d+)").exec(href.split("#")[0].split("?")[0]);
  return m ? Number(m[1]) : null;
}

/** Genesis row: start at Genesis 1, or continue where Genesis progress is. */
export function genesisRow(input: Pick<AfterMeetJesusInput, "collection" | "listening" | "lastScene">): NextRow {
  const done = finishedChapters("genesis", input.collection, input.listening);
  const last = lastChapterOf("genesis", input.lastScene);
  if (done.size === 0 && !last) return { label: "Start reading Genesis", href: "/book/genesis/1?from=home#v1" };
  let n: number;
  if (done.size > 0) {
    n = 1;
    while (n <= 50 && done.has(n)) n++;
    if (n > 50) n = 50;
  } else {
    n = last ?? 1;
  }
  return { label: "Continue Genesis " + n, href: "/book/genesis/" + n + "?from=home#v1" };
}

/** John row: John 1, or continue in John when John 1 is already finished. */
export function johnRow(input: Pick<AfterMeetJesusInput, "collection" | "listening">): NextRow {
  const done = finishedChapters("john", input.collection, input.listening);
  if (!done.has(1)) return { label: "Read John from the beginning", href: "/book/john/1?from=home#v1" };
  let n = 1;
  while (n <= 21 && done.has(n)) n++;
  if (n > 21) return { label: "Read John again from the beginning", href: "/book/john/1?from=home#v1" };
  return { label: "Continue in John", href: "/book/john/" + n + "?from=home#v1" };
}

/** Show the card only for a finished reader who has not moved on to a chapter outside the Meet Jesus chapters. */
export function showWhatsNext(input: AfterMeetJesusInput): boolean {
  if (!input.allDone || input.planActive) return false;
  const last = obj(input.lastScene);
  if (!last) return true;
  if (meetJesusStoryForPlace(last)) return true;
  const href = typeof last.href === "string" ? last.href : "";
  // John 21, stepped on from the Empty Tomb with Next, still counts as right after finishing.
  if (/^\/book\/john\/21(?:[?#]|$)/.test(href)) return true;
  return false;
}
