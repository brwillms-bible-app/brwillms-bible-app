import { describe, expect, it } from "vitest";
import {
  applyRestore,
  backupToJson,
  buildBackup,
  codeFromHash,
  decodeBackupText,
  encodeSyncCode,
  planRestore,
  previewRestore,
  snapshotFromStorage,
  summarizeSnapshot,
  transferLink,
  type StorageLike,
  type BackupSummary,
  type StorageSnapshot,
} from "@/lib/progressBackup";

class MemStore implements StorageLike {
  data = new Map<string, string>();
  failOn: string | null = null;
  constructor(init: StorageSnapshot = {}) {
    for (const [k, v] of Object.entries(init)) this.data.set(k, v);
  }
  get length() {
    return this.data.size;
  }
  key(i: number) {
    return [...this.data.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.data.has(k) ? this.data.get(k)! : null;
  }
  setItem(k: string, v: string) {
    if (this.failOn === k) throw new Error("QuotaExceededError");
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
  snapshot(): StorageSnapshot {
    return Object.fromEntries(this.data);
  }
}

const phone: StorageSnapshot = {
  "pba.collection.v1": JSON.stringify({
    completedSceneIds: ["creation-light", "garden-of-eden"],
    completedChapterKeys: ["genesis:1", "ruth:1"],
    openedMapIds: ["canaan"],
    viewedTimelineBooks: ["genesis"],
  }),
  "pba.readingPlan.v1": JSON.stringify({
    version: 1,
    path: "plan",
    planId: "john-7",
    startedOn: "2026-12-10",
    completedByPlan: { "john-7": [1, 2] },
    completedChaptersByPlan: { "john-7": ["john:1", "john:2"] },
  }),
  "pba.favorites.v1": JSON.stringify([{ ref: "John 3:16", translationId: "bsb", savedAt: 100 }]),
  "pba.lastScene.v1": JSON.stringify({ sceneId: "ruths-vow", at: 5000, verse: 16, href: "/book/ruth/1#v16" }),
  "pba.reflection.v1.garden-of-eden": JSON.stringify({ text: "Phone reflection", updatedAt: 10 }),
  "pba.settings.v1": JSON.stringify({ nightMode: true }),
  "pba.playbackSpeed.v1": "1.25",
  "pba.analytics.v1": JSON.stringify({ secret: "device only" }),
  "pba.a2hs.visits.v1": "4",
};

const desktop: StorageSnapshot = {
  "pba.collection.v1": JSON.stringify({
    completedSceneIds: ["garden-of-eden", "the-fall"],
    completedChapterKeys: ["genesis:2"],
    openedMapIds: [],
    viewedTimelineBooks: [],
  }),
  "pba.favorites.v1": JSON.stringify([
    { ref: "John 3:16", translationId: "bsb", savedAt: 50 },
    { ref: "Psalm 23:1", translationId: "bsb", savedAt: 70 },
  ]),
  "pba.lastScene.v1": JSON.stringify({ sceneId: "creation-light", at: 9000 }),
  "pba.reflection.v1.garden-of-eden": JSON.stringify({ text: "Newer desktop reflection", updatedAt: 20 }),
  "pba.reflection.v1.the-fall": JSON.stringify({ text: "Desktop only", updatedAt: 5 }),
  "pba.settings.v1": JSON.stringify({ nightMode: false }),
};

describe("progress backup: encode / decode round trip", () => {
  it("snapshots only the saved items that should travel (no analytics or visit counters)", () => {
    const snap = snapshotFromStorage(new MemStore(phone));
    expect(Object.keys(snap)).toContain("pba.collection.v1");
    expect(Object.keys(snap)).toContain("pba.reflection.v1.garden-of-eden");
    expect(Object.keys(snap)).not.toContain("pba.analytics.v1");
    expect(Object.keys(snap)).not.toContain("pba.a2hs.visits.v1");
  });

  it("round-trips through the JSON file, the sync code, and the transfer link", () => {
    const backup = buildBackup(snapshotFromStorage(new MemStore(phone)), new Date("2026-12-19T20:00:00Z"));
    for (const text of [
      backupToJson(backup),
      encodeSyncCode(backup),
      "  " + encodeSyncCode(backup).replace(/(.{20})/g, "$1\n ") + "  ",
      transferLink(backup, "https://example.test/"),
    ]) {
      const r = decodeBackupText(text);
      expect(r.ok, text.slice(0, 30)).toBe(true);
      if (r.ok) expect(r.backup.entries).toEqual(backup.entries);
    }
    expect(encodeSyncCode(backup).startsWith("EMMAUS1-")).toBe(true);
    expect(transferLink(backup, "https://example.test")).toMatch(/^https:\/\/example\.test\/progress#restore=EMMAUS1-/);
    expect(codeFromHash("#restore=" + encodeSyncCode(backup))).toBe(encodeSyncCode(backup));
    expect(codeFromHash("#maps")).toBeNull();
  });

  it("round-trips non-ASCII reflection text", () => {
    const snap = { "pba.reflection.v1.the-fall": JSON.stringify({ text: "Café — שלום ✝ “quoted”", updatedAt: 1 }) };
    const code = encodeSyncCode(buildBackup(snap));
    const r = decodeBackupText(code);
    expect(r.ok && r.backup.entries).toEqual(snap);
  });

  it("restores onto an empty device exactly (replace), and merges into a device with progress", () => {
    const backup = buildBackup(snapshotFromStorage(new MemStore(phone)));
    const decoded = decodeBackupText(encodeSyncCode(backup));
    if (!decoded.ok) throw new Error(decoded.error);

    const fresh = new MemStore();
    expect(applyRestore(fresh, decoded.backup, "replace").ok).toBe(true);
    expect(fresh.snapshot()).toEqual(backup.entries);

    const desk = new MemStore(desktop);
    expect(applyRestore(desk, decoded.backup, "merge").ok).toBe(true);
    const merged = JSON.parse(desk.getItem("pba.collection.v1")!);
    expect(merged.completedSceneIds.sort()).toEqual(["creation-light", "garden-of-eden", "the-fall"]);
    expect(merged.completedChapterKeys.sort()).toEqual(["genesis:1", "genesis:2", "ruth:1"]);
    expect(merged.openedMapIds).toEqual(["canaan"]);
    const favs = JSON.parse(desk.getItem("pba.favorites.v1")!).map((f: { ref: string }) => f.ref).sort();
    expect(favs).toEqual(["John 3:16", "Psalm 23:1"]);
    expect(JSON.parse(desk.getItem("pba.readingPlan.v1")!).planId).toBe("john-7");
    // The desktop's last place is newer, so it stays.
    expect(JSON.parse(desk.getItem("pba.lastScene.v1")!).sceneId).toBe("creation-light");
    // The newer reflection wins; reflections only on one device are kept.
    expect(JSON.parse(desk.getItem("pba.reflection.v1.garden-of-eden")!).text).toBe("Newer desktop reflection");
    expect(desk.getItem("pba.reflection.v1.the-fall")).not.toBeNull();
    // This device's own settings stay on merge.
    expect(JSON.parse(desk.getItem("pba.settings.v1")!).nightMode).toBe(false);
  });

  it("replace makes the device match the backup, removing saved items the backup lacks", () => {
    const backup = buildBackup(snapshotFromStorage(new MemStore(phone)));
    const desk = new MemStore({ ...desktop, "pba.analytics.v1": "{}" });
    const plan = planRestore(desk.snapshot(), backup, "replace");
    expect(plan.removals).toContain("pba.reflection.v1.the-fall");
    applyRestore(desk, backup, "replace");
    expect(desk.getItem("pba.reflection.v1.the-fall")).toBeNull();
    expect(desk.getItem("pba.collection.v1")).toBe(phone["pba.collection.v1"]);
    expect(JSON.parse(desk.getItem("pba.settings.v1")!).nightMode).toBe(true);
    // Device-only data is never touched.
    expect(desk.getItem("pba.analytics.v1")).toBe("{}");
  });

  it("previews the result without changing anything", () => {
    const backup = buildBackup(snapshotFromStorage(new MemStore(phone)));
    const before = { ...desktop };
    const after = previewRestore(desktop, backup, "merge");
    expect(desktop).toEqual(before);
    const s = summarizeSnapshot(after);
    expect(s.scenesFinished).toBe(3);
    expect(s.favorites).toBe(2);
    expect(summarizeSnapshot(backup.entries, backup.savedAt).chaptersFinished).toBe(2);
  });

  it("rolls back if storage fails partway through a restore", () => {
    const backup = buildBackup(snapshotFromStorage(new MemStore(phone)));
    const desk = new MemStore(desktop);
    desk.failOn = "pba.settings.v1";
    const r = applyRestore(desk, backup, "replace");
    expect(r.ok).toBe(false);
    expect(desk.snapshot()).toEqual(desktop);
  });
});

describe("progress backup: malformed input is rejected safely", () => {
  const bad: [string, string][] = [
    ["empty", ""],
    ["random words", "hello there"],
    ["broken json", '{"format":"emmaus-backup",'],
    ["other json", '{"hello":"world"}'],
    ["wrong prefix", "EMMAUS9-abcdef"],
    ["bad base64", "EMMAUS1-!!!!"],
    ["truncated code", encodeSyncCode(buildBackup(phone)).slice(0, 40)],
    ["entries missing", JSON.stringify({ format: "emmaus-backup", version: 1 })],
    ["entries not object", JSON.stringify({ format: "emmaus-backup", version: 1, entries: [] })],
    ["newer version", JSON.stringify({ format: "emmaus-backup", version: 99, entries: {} })],
    ["no version", JSON.stringify({ format: "emmaus-backup", entries: {} })],
    ["non-string value", JSON.stringify({ format: "emmaus-backup", version: 1, entries: { "pba.collection.v1": { a: 1 } } })],
    ["damaged value", JSON.stringify({ format: "emmaus-backup", version: 1, entries: { "pba.favorites.v1": "[{bad" } })],
  ];
  for (const [name, text] of bad) {
    it("rejects " + name + " with a calm message and never throws", () => {
      const r = decodeBackupText(text);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(5);
    });
  }

  it("ignores unknown and device-only keys, and prototype tricks", () => {
    const text =
      '{"format":"emmaus-backup","version":1,"entries":{"pba.analytics.v1":"{}","evil":"x","pba.reflection.v1.../x":"{}","__proto__":{"polluted":true},"pba.favorites.v1":"[]"}}';
    const r = decodeBackupText(text);
    expect(r.ok).toBe(true);
    if (r.ok) expect(Object.keys(r.backup.entries)).toEqual(["pba.favorites.v1"]);
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });

  it("rejects an oversized backup", () => {
    const r = decodeBackupText("{" + " ".repeat(4_000_001));
    expect(r.ok).toBe(false);
  });

  it("a rejected backup leaves the device unchanged", () => {
    const desk = new MemStore(desktop);
    const r = decodeBackupText("EMMAUS1-garbage!!");
    expect(r.ok).toBe(false);
    expect(desk.snapshot()).toEqual(desktop);
  });
});

describe("progress backup: empty-backup restore controls", () => {
  const summary = (over: Partial<BackupSummary> = {}): BackupSummary => ({
    savedAt: null,
    scenesFinished: 0,
    chaptersFinished: 0,
    mapsOpened: 0,
    favorites: 0,
    reflections: 0,
    planDaysDone: 0,
    quizBooks: 0,
    items: 0,
    ...over,
  });

  it("hides Merge/Replace and Restore only when the backup and this device are both empty", async () => {
    const { restoreHasNothingToRestore } = await import("@/components/progress/ProgressBackup");
    expect(restoreHasNothingToRestore(summary(), summary())).toBe(true);
    // Empty backup on a device that has progress: keep Replace available (it would clear).
    expect(restoreHasNothingToRestore(summary(), summary({ favorites: 2 }))).toBe(false);
    // Backup with progress, empty device: keep restore available.
    expect(restoreHasNothingToRestore(summary({ scenesFinished: 3 }), summary())).toBe(false);
    expect(restoreHasNothingToRestore(summary({ quizBooks: 1 }), summary({ chaptersFinished: 4 }))).toBe(false);
  });
});
