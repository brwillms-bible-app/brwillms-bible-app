import { MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { MEET_JESUS_SCENE_CHAPTERS, meetJesusDoneIds, readMeetJesusRecords, type MeetJesusRecords } from "@/lib/meetJesusProgress";
import { readLastScene } from "@/lib/continueProgress";
import { readListenResume } from "@/lib/listenResume";

/**
 * Has this reader started the Meet Jesus playlist? (Barry, Dec 21, 2026, 10:28 PM)
 *
 * Started means any of the seven stories was opened or played, even partway through the first one:
 * - a story page or its chapter in John was opened (saved as the last place, pba.lastScene.v1);
 * - a story or its chapter narration was played at all (pba.listening.v1 seconds > 0, or completed);
 * - narration stopped partway in a story chapter (pba.listenResume.v1);
 * - a story was finished or tapped past in the guided rail (the existing finished records).
 * Only opening the Meet Jesus list itself does not count.
 */
export interface MeetJesusStartedRecords extends MeetJesusRecords {
  lastScene?: unknown;
  listenResume?: unknown;
}

export interface MeetJesusPlaylistState {
  started: boolean;
  allDone: boolean;
  /** Story the reader is in or should do next, or null when all seven are finished. */
  currentId: string | null;
  /** Verse to reopen when the current story was left partway, if known. */
  verse: number | null;
}

const IDS = MEET_JESUS_STEPS.map((s) => s.id);

function obj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

/** Which Meet Jesus story a saved place belongs to, if any. */
export function meetJesusStoryForPlace(place: unknown): { id: string; verse: number | null; at: number } | null {
  const p = obj(place);
  if (!p) return null;
  const at = typeof p.at === "number" ? p.at : 0;
  const sceneId = typeof p.sceneId === "string" ? p.sceneId : "";
  const href = typeof p.href === "string" ? p.href : "";
  const verseRaw = typeof p.verse === "number" ? p.verse : Number(/#v(\d+)$/.exec(href)?.[1]);
  const verse = Number.isInteger(verseRaw) && verseRaw > 0 ? verseRaw : null;
  if (IDS.includes(sceneId)) return { id: sceneId, verse, at };
  const path = href.split("#")[0].split("?")[0];
  const scene = /^\/scene\/([^/]+)$/.exec(path);
  if (scene && IDS.includes(scene[1])) return { id: scene[1], verse, at };
  const chapter = /^\/book\/john\/(\d+)$/.exec(path);
  if (chapter) {
    const n = Number(chapter[1]);
    const id = IDS.find((s) => MEET_JESUS_SCENE_CHAPTERS[s] === n);
    if (!id) return null;
    // The Crucifixion starts at John 19:17; an earlier verse is still that chapter, so count it.
    return { id, verse, at };
  }
  return null;
}

export function meetJesusPlaylistState(records: MeetJesusStartedRecords): MeetJesusPlaylistState {
  const done = meetJesusDoneIds(records);
  const doneSet = new Set(done);
  const listening = obj(obj(records.listening)?.scenes) ?? {};
  const played = IDS.filter((id) => {
    const chapter = MEET_JESUS_SCENE_CHAPTERS[id];
    const a = obj(listening[id]);
    const b = obj(listening["chapter:john-" + chapter]);
    return (!!a && ((typeof a.seconds === "number" && a.seconds > 0) || a.completed === true)) ||
      (!!b && ((typeof b.seconds === "number" && b.seconds > 0) || b.completed === true));
  });
  const last = meetJesusStoryForPlace(records.lastScene);
  const resume = meetJesusStoryForPlace(records.listenResume);
  const rail = obj(records.rail);
  const railAny = Array.isArray(rail?.passed) && rail!.passed.length > 0;
  const started = done.length > 0 || played.length > 0 || !!last || !!resume || railAny;
  const allDone = done.length === IDS.length;

  // Current story: the one the reader last had open, if it is not finished; otherwise the first unfinished one.
  let currentId: string | null = null;
  let verse: number | null = null;
  const recent = [last, resume].filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.at - a.at)[0];
  if (recent && !doneSet.has(recent.id)) {
    currentId = recent.id;
    verse = recent.verse;
  } else {
    currentId = IDS.find((id) => !doneSet.has(id)) ?? null;
    if (recent && currentId === recent.id) verse = recent.verse;
  }
  return { started, allDone, currentId: allDone ? null : currentId, verse };
}

/** Reads the device records through the existing progress readers (no direct storage access here). */
export function readMeetJesusPlaylistState(): MeetJesusPlaylistState {
  if (typeof window === "undefined") return { started: false, allDone: false, currentId: IDS[0], verse: null };
  const records = readMeetJesusRecords();
  return meetJesusPlaylistState({
    ...records,
    lastScene: readLastScene(),
    listenResume: readListenResume(),
  });
}
