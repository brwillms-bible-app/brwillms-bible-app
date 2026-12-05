export const SCENE_JOURNAL_KEY = "pba.sceneJournal.v1";

export type SceneJournalMap = Record<string, string>;

export function parseSceneJournal(raw: string | null | undefined): SceneJournalMap {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const out: SceneJournalMap = {};
    for (const [id, value] of Object.entries(data as Record<string, unknown>)) {
      if (typeof value === "string" && value.trim()) out[id] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function readSceneJournal(sceneId: string): string {
  if (typeof window === "undefined") return "";
  try {
    return parseSceneJournal(window.localStorage.getItem(SCENE_JOURNAL_KEY))[sceneId] ?? "";
  } catch {
    return "";
  }
}

export function writeSceneJournal(sceneId: string, text: string): void {
  if (typeof window === "undefined" || !sceneId) return;
  try {
    const all = parseSceneJournal(window.localStorage.getItem(SCENE_JOURNAL_KEY));
    const trimmed = text.trim();
    if (trimmed) all[sceneId] = text;
    else delete all[sceneId];
    window.localStorage.setItem(SCENE_JOURNAL_KEY, JSON.stringify(all));
  } catch {
    /* Private mode or quota. */
  }
}
