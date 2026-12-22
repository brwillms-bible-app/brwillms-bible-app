import { MEET_JESUS_STEPS } from "@/lib/meetJesusRail";

/**
 * Which Meet Jesus scenes this device has finished, and what Home should lead with (Barry, Dec 21, 2026:
 * once Meet Jesus is finished it needs to go away, for less on the screen).
 *
 * A scene counts as finished when any existing on-device record says so, so readers who already finished
 * never have to redo anything:
 * - listened through (pba.listening.v1 scenes[id].completed), or its chapter narration (chapter:john-N);
 * - marked finished / earned in My Album (pba.collection.v1 completedSceneIds);
 * - its chapter read to the end or stepped past with Next (pba.collection.v1 completedChapterKeys "john:N");
 * - tapped past inside the guided Meet Jesus rail (Next / Up next), or reached the "You met Jesus" card on
 *   scene 7 (pba.meetJesus.v1, written from now on; earlier tap-throughs left no record).
 */
export const MEET_JESUS_PROGRESS_KEY = "pba.meetJesus.v1";
export const MEET_JESUS_PROGRESS_EVENT = "pba:meet-jesus";

/** Chapter of John for each Meet Jesus scene, from its passage. */
export const MEET_JESUS_SCENE_CHAPTERS: Record<string, number> = {
  "water-into-wine": 2,
  "the-woman-at-the-well": 4,
  "feeding-the-five-thousand": 6,
  "the-good-shepherd": 10,
  "jesus-washes-feet": 13,
  "the-crucifixion": 19,
  "the-empty-tomb": 20,
};

export interface MeetJesusRecords {
  /** pba.listening.v1 */
  listening?: unknown;
  /** pba.collection.v1 */
  collection?: unknown;
  /** pba.meetJesus.v1 */
  rail?: unknown;
}

export interface MeetJesusHomeState {
  doneIds: string[];
  doneCount: number;
  total: number;
  /** Nothing finished yet: Home looks exactly as it does for a first-time visitor. */
  untouched: boolean;
  /** Every scene finished: the Meet Jesus block leaves Home. */
  allDone: boolean;
  /** First unfinished scene in rail order (the one Home leads with while partly done), or null when all done. */
  nextId: string | null;
}

function obj(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export function meetJesusDoneIds(records: MeetJesusRecords): string[] {
  const listening = obj(obj(records.listening)?.scenes) ?? {};
  const collection = obj(records.collection);
  const completedScenes = new Set(strings(collection?.completedSceneIds));
  const completedChapters = new Set(strings(collection?.completedChapterKeys));
  const rail = obj(records.rail);
  const railDone = new Set(strings(rail?.passed));

  return MEET_JESUS_STEPS.map((step) => step.id).filter((id) => {
    const chapter = MEET_JESUS_SCENE_CHAPTERS[id];
    const sceneHeard = obj(listening[id])?.completed === true;
    const chapterHeard = chapter !== undefined && obj(listening["chapter:john-" + chapter])?.completed === true;
    const chapterRead = chapter !== undefined && completedChapters.has("john:" + chapter);
    return sceneHeard || chapterHeard || chapterRead || completedScenes.has(id) || railDone.has(id);
  });
}

export function meetJesusHomeState(records: MeetJesusRecords): MeetJesusHomeState {
  const doneIds = meetJesusDoneIds(records);
  const done = new Set(doneIds);
  const total = MEET_JESUS_STEPS.length;
  const next = MEET_JESUS_STEPS.find((step) => !done.has(step.id));
  return {
    doneIds,
    doneCount: doneIds.length,
    total,
    untouched: doneIds.length === 0,
    allDone: doneIds.length === total,
    nextId: next ? next.id : null,
  };
}

function parse(raw: string | null): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function readMeetJesusRecords(): MeetJesusRecords {
  if (typeof window === "undefined") return {};
  try {
    const s = window.localStorage;
    return {
      listening: parse(s.getItem("pba.listening.v1")),
      collection: parse(s.getItem("pba.collection.v1")),
      rail: parse(s.getItem(MEET_JESUS_PROGRESS_KEY)),
    };
  } catch {
    return {};
  }
}

export function readMeetJesusHomeState(): MeetJesusHomeState {
  return meetJesusHomeState(readMeetJesusRecords());
}

function writeRail(update: (passed: string[]) => string[]): void {
  if (typeof window === "undefined") return;
  try {
    const current = obj(parse(window.localStorage.getItem(MEET_JESUS_PROGRESS_KEY)));
    const next = update(strings(current?.passed));
    window.localStorage.setItem(MEET_JESUS_PROGRESS_KEY, JSON.stringify({ passed: next }));
    window.dispatchEvent(new Event(MEET_JESUS_PROGRESS_EVENT));
  } catch {
    /* Private mode or a full store should not break the rail. */
  }
}

function add(list: string[], id: string): string[] {
  return list.includes(id) ? list : [...list, id];
}

/** The reader tapped past this scene (Next / Up next), or reached the end of scene 7, inside the guided rail. */
export function recordMeetJesusPassed(sceneId: string): void {
  if (!MEET_JESUS_STEPS.some((step) => step.id === sceneId)) return;
  writeRail((passed) => add(passed, sceneId));
}

/**
 * Runs before first paint on a full page load and marks <html data-mj-home="done"> when every Meet Jesus
 * scene is finished, so the finished block never flashes on screen before React reads storage.
 * Keep in sync with meetJesusDoneIds.
 */
export function meetJesusBootScript(): string {
  const ids = MEET_JESUS_STEPS.map((s) => s.id);
  const chapters = ids.map((id) => MEET_JESUS_SCENE_CHAPTERS[id] ?? 0);
  return (
    "(function(){try{var p=(location.pathname||'/');if(p!=='/'&&p!=='')return;var I=" +
    JSON.stringify(ids) +
    ",C=" +
    JSON.stringify(chapters) +
    ";function g(k){try{var r=localStorage.getItem(k);return r?JSON.parse(r):null;}catch(e){return null;}}" +
    "function arr(v){return Array.isArray(v)?v:[];}var L=g('pba.listening.v1'),LS=(L&&L.scenes)||{};var K=g('pba.collection.v1')||{};" +
    "var cs=arr(K.completedSceneIds),ck=arr(K.completedChapterKeys);var R=g(" +
    JSON.stringify(MEET_JESUS_PROGRESS_KEY) +
    ")||{};var rs=arr(R.passed);" +
    "function heard(k){var e=LS[k];return !!e&&e.completed===true;}" +
    "for(var i=0;i<I.length;i++){var id=I[i],ch=C[i];if(heard(id)||heard('chapter:john-'+ch)||cs.indexOf(id)>=0||ck.indexOf('john:'+ch)>=0||rs.indexOf(id)>=0)continue;return;}" +
    "document.documentElement.setAttribute('data-mj-home','done');}catch(e){}})();"
  );
}
