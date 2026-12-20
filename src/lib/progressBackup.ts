/**
 * Gentle cross-device backup & transfer (v1.1, Feature 4).
 *
 * Emmaus keeps reading progress, reading plans, favorites, My Album progress and reflections on this
 * device only (localStorage, keys under "pba."). This module packs those saved items into one backup
 * that a reader can carry to another phone, computer or browser as:
 *   - a downloaded JSON backup file,
 *   - a copyable sync code, or
 *   - a transfer link (/progress#restore=...), whose data stays after the "#" and is never sent to a server.
 *
 * No account, no server, no streaks. Restoring always shows a preview first, and offers "Merge"
 * (keep what is on both devices) or "Replace" (use the backup as it is).
 *
 * Everything here is pure and storage-shaped ({ key: raw string }) so it is easy to test.
 */

export const BACKUP_FORMAT = "emmaus-backup";
export const BACKUP_VERSION = 1;
export const SYNC_CODE_PREFIX = "EMMAUS1-";
export const TRANSFER_HASH_KEY = "restore";

/** Fixed keys that travel in a backup. Device-only counters, analytics and install prompts stay put. */
export const BACKUP_KEYS: readonly string[] = [
  "pba.collection.v1",
  "pba.readingPlan.v1",
  "pba.favorites.v1",
  "pba.lastScene.v1",
  "pba.listening.v1",
  "pba.listenResume.v1",
  "pba.recentBooks.v1",
  "pba.trivia.v1",
  "pba.sceneJournal.v1",
  "pba.settings.v1",
  "pba.playbackSpeed.v1",
  "pba.votd.v1",
];
export const REFLECTION_PREFIX = "pba.reflection.v1.";

/** Largest backup text accepted (characters). Far above any real reader's saved data. */
export const MAX_BACKUP_CHARS = 4_000_000;
const MAX_ENTRIES = 5000;
const MAX_VALUE_CHARS = 400_000;

export type StorageSnapshot = Record<string, string>;

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  savedAt: string;
  entries: StorageSnapshot;
}

export type RestoreMode = "merge" | "replace";

export interface BackupSummary {
  savedAt: string | null;
  scenesFinished: number;
  chaptersFinished: number;
  mapsOpened: number;
  favorites: number;
  reflections: number;
  planDaysDone: number;
  quizBooks: number;
  items: number;
}

export type DecodeResult = { ok: true; backup: BackupFile } | { ok: false; error: string };

function isBackupKey(key: string): boolean {
  if (BACKUP_KEYS.includes(key)) return true;
  if (key.startsWith(REFLECTION_PREFIX)) return /^[A-Za-z0-9-]+$/.test(key.slice(REFLECTION_PREFIX.length));
  return false;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

function safeParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Collect the saved items from a Storage-like object. */
export function snapshotFromStorage(store: Pick<Storage, "length" | "key" | "getItem">): StorageSnapshot {
  const out: StorageSnapshot = {};
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (!key || !isBackupKey(key)) continue;
    const value = store.getItem(key);
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

export function buildBackup(snapshot: StorageSnapshot, now: Date = new Date()): BackupFile {
  const entries: StorageSnapshot = {};
  for (const key of Object.keys(snapshot).sort()) {
    if (isBackupKey(key) && typeof snapshot[key] === "string") entries[key] = snapshot[key]!;
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, savedAt: now.toISOString(), entries };
}

export function backupToJson(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

export function backupFileName(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return "emmaus-backup-" + y + "-" + m + "-" + d + ".json";
}

// ---------- base64url (UTF-8 safe, works in browsers and Node) ----------

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x2000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x2000));
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code: string): string | null {
  if (!/^[A-Za-z0-9_-]*$/.test(code)) return null;
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (code.length % 4)) % 4);
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Compact, copyable sync code for a backup. */
export function encodeSyncCode(backup: BackupFile): string {
  return SYNC_CODE_PREFIX + toBase64Url(JSON.stringify(backup));
}

/** Transfer link that opens the Progress page with the backup ready to preview. */
export function transferLink(backup: BackupFile, origin: string): string {
  return origin.replace(/\/+$/, "") + "/progress#" + TRANSFER_HASH_KEY + "=" + encodeSyncCode(backup);
}

/** Pull a sync code out of a pasted transfer link, or return the text unchanged. */
function extractCode(text: string): string {
  const at = text.indexOf(TRANSFER_HASH_KEY + "=");
  if (at >= 0 && /[#&]/.test(text.charAt(at - 1))) {
    return text.slice(at + TRANSFER_HASH_KEY.length + 1).split(/[&#\s]/)[0] ?? "";
  }
  return text;
}

function validateBackup(value: unknown): DecodeResult {
  if (!isPlainObject(value)) return { ok: false, error: "This doesn't look like an Emmaus backup." };
  if (value.format !== BACKUP_FORMAT) return { ok: false, error: "This doesn't look like an Emmaus backup." };
  if (typeof value.version !== "number" || !Number.isInteger(value.version)) {
    return { ok: false, error: "This backup is missing its version, so it can't be read safely." };
  }
  if (value.version > BACKUP_VERSION) {
    return { ok: false, error: "This backup was made by a newer version of Emmaus. Update this device and try again." };
  }
  if (value.version < 1) return { ok: false, error: "This backup's version isn't recognized." };
  if (!isPlainObject(value.entries)) return { ok: false, error: "This backup is damaged: its saved items are missing." };
  const rawEntries = Object.entries(value.entries);
  if (rawEntries.length > MAX_ENTRIES) return { ok: false, error: "This backup is too large to restore." };
  const entries: StorageSnapshot = {};
  for (const [key, val] of rawEntries) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    if (!isBackupKey(key)) continue; // unknown or device-only keys are ignored
    if (typeof val !== "string") return { ok: false, error: "This backup is damaged: one of its saved items isn't readable." };
    if (val.length > MAX_VALUE_CHARS) return { ok: false, error: "This backup is too large to restore." };
    // Every saved item is JSON, except the playback speed, which is a plain number string.
    if (key === "pba.playbackSpeed.v1") {
      if (!/^\d+(\.\d+)?$/.test(val)) continue;
    } else if (safeParse(val) === undefined) {
      return { ok: false, error: "This backup is damaged: one of its saved items isn't readable." };
    }
    entries[key] = val;
  }
  const savedAt = typeof value.savedAt === "string" && !Number.isNaN(Date.parse(value.savedAt)) ? value.savedAt : "";
  return { ok: true, backup: { format: BACKUP_FORMAT, version: value.version, savedAt, entries } };
}

/**
 * Read a backup from anything a reader might paste or open: the JSON file's text, a sync code
 * (spaces and line breaks allowed), or a full transfer link. Never throws.
 */
export function decodeBackupText(input: string): DecodeResult {
  if (typeof input !== "string") return { ok: false, error: "Nothing to restore yet." };
  if (input.length > MAX_BACKUP_CHARS) return { ok: false, error: "This backup is too large to restore." };
  const text = input.trim();
  if (!text) return { ok: false, error: "Paste a sync code or transfer link, or choose a backup file." };
  if (text.startsWith("{")) {
    const parsed = safeParse(text);
    if (parsed === undefined) return { ok: false, error: "This backup file is damaged and can't be read." };
    return validateBackup(parsed);
  }
  const compact = extractCode(text).replace(/\s+/g, "");
  if (!compact.startsWith(SYNC_CODE_PREFIX)) {
    return { ok: false, error: "This isn't an Emmaus sync code, transfer link or backup file." };
  }
  const json = fromBase64Url(compact.slice(SYNC_CODE_PREFIX.length));
  if (json === null) return { ok: false, error: "This sync code is incomplete or mistyped. Copy the whole code and try again." };
  const parsed = safeParse(json);
  if (parsed === undefined) return { ok: false, error: "This sync code is incomplete or mistyped. Copy the whole code and try again." };
  return validateBackup(parsed);
}

/** Read a sync code from a URL hash such as "#restore=EMMAUS1-...". */
export function codeFromHash(hash: string): string | null {
  const m = new RegExp("(?:^#|[#&])" + TRANSFER_HASH_KEY + "=([^&]+)").exec(hash || "");
  return m ? m[1]! : null;
}

// ---------- summaries ----------

function countArray(raw: string | undefined, field?: string): number {
  if (!raw) return 0;
  const v = safeParse(raw);
  if (field) return isPlainObject(v) && Array.isArray(v[field]) ? (v[field] as unknown[]).length : 0;
  return Array.isArray(v) ? v.length : 0;
}

export function summarizeSnapshot(entries: StorageSnapshot, savedAt: string | null = null): BackupSummary {
  let planDaysDone = 0;
  const plan = entries["pba.readingPlan.v1"] ? safeParse(entries["pba.readingPlan.v1"]!) : undefined;
  if (isPlainObject(plan)) {
    const chapters = plan.completedChaptersByPlan;
    const days = plan.completedByPlan;
    if (isPlainObject(chapters)) for (const v of Object.values(chapters)) if (Array.isArray(v)) planDaysDone += v.length;
    if (planDaysDone === 0 && isPlainObject(days)) for (const v of Object.values(days)) if (Array.isArray(v)) planDaysDone += v.length;
  }
  const trivia = entries["pba.trivia.v1"] ? safeParse(entries["pba.trivia.v1"]!) : undefined;
  const reflections =
    Object.keys(entries).filter((k) => k.startsWith(REFLECTION_PREFIX)).length +
    (entries["pba.sceneJournal.v1"] && isPlainObject(safeParse(entries["pba.sceneJournal.v1"]!))
      ? Object.keys(safeParse(entries["pba.sceneJournal.v1"]!) as Record<string, unknown>).length
      : 0);
  return {
    savedAt,
    scenesFinished: countArray(entries["pba.collection.v1"], "completedSceneIds"),
    chaptersFinished: countArray(entries["pba.collection.v1"], "completedChapterKeys"),
    mapsOpened: countArray(entries["pba.collection.v1"], "openedMapIds"),
    favorites: countArray(entries["pba.favorites.v1"]),
    reflections,
    planDaysDone,
    quizBooks: isPlainObject(trivia) ? Object.keys(trivia).length : 0,
    items: Object.keys(entries).length,
  };
}

// ---------- merge ----------

function unionStrings(a: unknown, b: unknown): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const list of [a, b]) {
    if (!Array.isArray(list)) continue;
    for (const v of list) {
      if (typeof v !== "string" || !v || seen.has(v)) continue;
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function mergeCollection(local: unknown, incoming: unknown): Record<string, unknown> {
  const l = isPlainObject(local) ? local : {};
  const i = isPlainObject(incoming) ? incoming : {};
  return {
    ...l,
    ...i,
    completedSceneIds: unionStrings(l.completedSceneIds, i.completedSceneIds),
    completedChapterKeys: unionStrings(l.completedChapterKeys, i.completedChapterKeys),
    openedMapIds: unionStrings(l.openedMapIds, i.openedMapIds),
    viewedTimelineBooks: unionStrings(l.viewedTimelineBooks, i.viewedTimelineBooks),
  };
}

function mergeFavorites(local: unknown, incoming: unknown): unknown[] {
  const out: Record<string, unknown>[] = [];
  const index = new Map<string, number>();
  for (const list of [local, incoming]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!isPlainObject(item) || typeof item.ref !== "string") continue;
      const key = item.ref + "::" + String(item.translationId ?? "");
      const at = index.get(key);
      if (at === undefined) {
        index.set(key, out.length);
        out.push(item);
      } else if (num(item.savedAt) > num(out[at]!.savedAt)) {
        out[at] = item;
      }
    }
  }
  return out;
}

function mergeKeyedLists(local: unknown, incoming: unknown, numeric: boolean): Record<string, unknown[]> {
  const out: Record<string, unknown[]> = {};
  const l = isPlainObject(local) ? local : {};
  const i = isPlainObject(incoming) ? incoming : {};
  for (const key of new Set([...Object.keys(l), ...Object.keys(i)])) {
    if (key === "__proto__") continue;
    const a = Array.isArray(l[key]) ? (l[key] as unknown[]) : [];
    const b = Array.isArray(i[key]) ? (i[key] as unknown[]) : [];
    if (numeric) {
      out[key] = [...new Set([...a, ...b].filter((v): v is number => typeof v === "number"))].sort((x, y) => x - y);
    } else {
      out[key] = unionStrings(a, b);
    }
  }
  return out;
}

function mergeReadingPlan(local: unknown, incoming: unknown): Record<string, unknown> {
  const l = isPlainObject(local) ? local : {};
  const i = isPlainObject(incoming) ? incoming : {};
  // Keep this device's chosen plan when it has one; otherwise take the backup's.
  const base = typeof l.planId === "string" && l.planId ? l : typeof i.planId === "string" && i.planId ? i : l.path ? l : i;
  return {
    ...i,
    ...l,
    version: 1,
    path: base.path ?? null,
    planId: base.planId ?? null,
    startedOn: base.startedOn ?? null,
    completedByPlan: mergeKeyedLists(l.completedByPlan, i.completedByPlan, true),
    completedChaptersByPlan: mergeKeyedLists(l.completedChaptersByPlan, i.completedChaptersByPlan, false),
  };
}

function newerByAt(local: unknown, incoming: unknown): unknown {
  if (!isPlainObject(local)) return incoming;
  if (!isPlainObject(incoming)) return local;
  return num(incoming.at) > num(local.at) ? incoming : local;
}

function mergeListening(local: unknown, incoming: unknown): Record<string, unknown> {
  const ls = isPlainObject(local) && isPlainObject(local.scenes) ? local.scenes : {};
  const is = isPlainObject(incoming) && isPlainObject(incoming.scenes) ? incoming.scenes : {};
  const scenes: Record<string, unknown> = {};
  for (const id of new Set([...Object.keys(ls), ...Object.keys(is)])) {
    if (id === "__proto__") continue;
    const a = ls[id];
    const b = is[id];
    if (!isPlainObject(a)) scenes[id] = b;
    else if (!isPlainObject(b)) scenes[id] = a;
    else scenes[id] = { seconds: Math.max(num(a.seconds), num(b.seconds)), completed: a.completed === true || b.completed === true, at: Math.max(num(a.at), num(b.at)) };
  }
  return { ...(isPlainObject(incoming) ? incoming : {}), ...(isPlainObject(local) ? local : {}), scenes };
}

function mergeRecentBooks(local: unknown, incoming: unknown): unknown[] {
  const byId = new Map<string, Record<string, unknown>>();
  for (const list of [local, incoming]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!isPlainObject(item) || typeof item.id !== "string") continue;
      const prev = byId.get(item.id);
      if (!prev || num(item.at) > num(prev.at)) byId.set(item.id, item);
    }
  }
  return [...byId.values()].sort((a, b) => num(b.at) - num(a.at)).slice(0, 10);
}

function mergeTrivia(local: unknown, incoming: unknown): Record<string, unknown> {
  const l = isPlainObject(local) ? local : {};
  const i = isPlainObject(incoming) ? incoming : {};
  const out: Record<string, unknown> = {};
  for (const slug of new Set([...Object.keys(i), ...Object.keys(l)])) {
    if (slug === "__proto__") continue;
    const a = l[slug];
    const b = i[slug];
    if (!isPlainObject(a)) out[slug] = b;
    else if (!isPlainObject(b)) out[slug] = a;
    else {
      const merged: Record<string, unknown> = { ...b, ...a };
      if (isPlainObject(a.sections) || isPlainObject(b.sections)) {
        merged.sections = { ...(isPlainObject(b.sections) ? b.sections : {}), ...(isPlainObject(a.sections) ? a.sections : {}) };
      }
      out[slug] = merged;
    }
  }
  return out;
}

function mergeJournal(local: unknown, incoming: unknown): Record<string, unknown> {
  const l = isPlainObject(local) ? local : {};
  const i = isPlainObject(incoming) ? incoming : {};
  // This device's own notes win when both have one for the same scene.
  return { ...i, ...l };
}

function mergeReflection(localRaw: string | undefined, incomingRaw: string): string {
  if (localRaw === undefined) return incomingRaw;
  const l = safeParse(localRaw);
  const i = safeParse(incomingRaw);
  const lt = typeof l === "string" ? 0 : isPlainObject(l) ? num(l.updatedAt) : -1;
  const it = typeof i === "string" ? 0 : isPlainObject(i) ? num(i.updatedAt) : -1;
  return it > lt ? incomingRaw : localRaw;
}

function mergeValue(key: string, localRaw: string | undefined, incomingRaw: string): string {
  if (localRaw === undefined) return incomingRaw;
  if (key.startsWith(REFLECTION_PREFIX)) return mergeReflection(localRaw, incomingRaw);
  const l = safeParse(localRaw);
  const i = safeParse(incomingRaw);
  if (l === undefined) return incomingRaw;
  if (i === undefined) return localRaw;
  switch (key) {
    case "pba.collection.v1":
      return JSON.stringify(mergeCollection(l, i));
    case "pba.favorites.v1":
      return JSON.stringify(mergeFavorites(l, i));
    case "pba.readingPlan.v1":
      return JSON.stringify(mergeReadingPlan(l, i));
    case "pba.lastScene.v1":
    case "pba.listenResume.v1":
      return JSON.stringify(newerByAt(l, i));
    case "pba.listening.v1":
      return JSON.stringify(mergeListening(l, i));
    case "pba.recentBooks.v1":
      return JSON.stringify(mergeRecentBooks(l, i));
    case "pba.trivia.v1":
      return JSON.stringify(mergeTrivia(l, i));
    case "pba.sceneJournal.v1":
      return JSON.stringify(mergeJournal(l, i));
    default:
      // Settings, playback speed, verse of the day: this device's own choices stay.
      return localRaw;
  }
}

export interface RestorePlan {
  /** Keys to write, with their new raw values. */
  writes: StorageSnapshot;
  /** Keys to remove (Replace only: saved items this device has that the backup does not). */
  removals: string[];
}

/** Work out exactly what restoring would change, without touching storage. */
export function planRestore(current: StorageSnapshot, backup: BackupFile, mode: RestoreMode): RestorePlan {
  const writes: StorageSnapshot = {};
  const removals: string[] = [];
  if (mode === "replace") {
    for (const [key, val] of Object.entries(backup.entries)) {
      if (current[key] !== val) writes[key] = val;
    }
    for (const key of Object.keys(current)) {
      if (isBackupKey(key) && !(key in backup.entries)) removals.push(key);
    }
    return { writes, removals };
  }
  for (const [key, val] of Object.entries(backup.entries)) {
    const next = mergeValue(key, current[key], val);
    if (next !== current[key]) writes[key] = next;
  }
  return { writes, removals };
}

/** The saved items as they would be after the restore (for the preview). */
export function previewRestore(current: StorageSnapshot, backup: BackupFile, mode: RestoreMode): StorageSnapshot {
  const plan = planRestore(current, backup, mode);
  const next: StorageSnapshot = { ...current };
  for (const key of plan.removals) delete next[key];
  Object.assign(next, plan.writes);
  return next;
}

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Apply a restore. If any write fails (for example storage is full), the device is put back exactly
 * as it was, so a failed restore never leaves progress half-written.
 */
export function applyRestore(store: StorageLike, backup: BackupFile, mode: RestoreMode): { ok: true; changed: number } | { ok: false; error: string } {
  const before = snapshotFromStorage(store);
  const plan = planRestore(before, backup, mode);
  try {
    for (const [key, val] of Object.entries(plan.writes)) store.setItem(key, val);
    for (const key of plan.removals) store.removeItem(key);
  } catch {
    try {
      const now = snapshotFromStorage(store);
      for (const key of Object.keys(now)) if (!(key in before)) store.removeItem(key);
      for (const [key, val] of Object.entries(before)) store.setItem(key, val);
    } catch {
      /* Nothing more can be done if storage itself is unavailable. */
    }
    return { ok: false, error: "Your browser couldn't save the restored progress. Nothing on this device was changed." };
  }
  return { ok: true, changed: Object.keys(plan.writes).length + plan.removals.length };
}

/** Browser helpers: the only place the backup UI touches this device's storage. */
export function readBrowserSnapshot(): StorageSnapshot {
  if (typeof window === "undefined") return {};
  try {
    return snapshotFromStorage(window.localStorage);
  } catch {
    return {};
  }
}

export function applyBrowserRestore(backup: BackupFile, mode: RestoreMode): { ok: true; changed: number } | { ok: false; error: string } {
  try {
    return applyRestore(window.localStorage, backup, mode);
  } catch {
    return { ok: false, error: "Your browser isn't allowing saved data, so nothing was restored." };
  }
}
