import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { SETTINGS_STORAGE_KEY, parseAppSettings, writeAppSettings } from "@/lib/appSettings";
import { COLLECTION_STORAGE_KEY } from "@/lib/cards";
import { LAST_SCENE_STORAGE_KEY } from "@/lib/continueProgress";
import { FAVORITES_STORAGE_KEY } from "@/lib/favorites";
import { LISTENING_STORAGE_KEY } from "@/lib/listeningProgress";
import { reflectionStorageKey } from "@/lib/reflections";
import { hardResetAll, isKeptOnSoftReset, isProgressKey, softResetProgress } from "@/lib/resetProgress";
import { RECENT_BOOKS_STORAGE_KEY } from "@/lib/recentBooks";
import { VOTD_STORAGE_KEY } from "@/lib/verseOfTheDay";

const rootDir = path.resolve(__dirname, "..");

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    get length() { return store.size; },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(key: string) { return store.has(key) ? store.get(key)! : null; },
    setItem(key: string, value: string) { store.set(key, String(value)); },
    removeItem(key: string) { store.delete(key); },
    clear() { store.clear(); },
  };
}

function install() {
  const localStorage = memoryStorage();
  (globalThis as unknown as { window: unknown; localStorage: unknown }).window = {
    localStorage,
    dispatchEvent() { /* tests do not need listeners */ },
  };
  (globalThis as unknown as { localStorage: unknown }).localStorage = localStorage;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { documentElement: { removeAttribute() { /* no-op */ }, setAttribute() { /* no-op */ } } },
  });
  return localStorage;
}

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe("soft and hard reset", () => {
  it("keeps settings, verse-of-the-day, and favorites on a soft reset, and clears progress keys", () => {
    const store = install();
    store.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(parseAppSettings({ nightMode: true, translation: "kjv" })));
    store.setItem(COLLECTION_STORAGE_KEY, JSON.stringify({ completedSceneIds: ["garden-of-eden"] }));
    store.setItem(LAST_SCENE_STORAGE_KEY, JSON.stringify({ id: "garden-of-eden" }));
    store.setItem(LISTENING_STORAGE_KEY, JSON.stringify({ scenes: { "garden-of-eden": { seconds: 12, completed: true, at: 1 } } }));
    store.setItem(reflectionStorageKey("garden-of-eden"), JSON.stringify({ text: "a note", updatedAt: 1 }));
    store.setItem(VOTD_STORAGE_KEY, JSON.stringify({ lastShown: "2026-11-21" }));
    store.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([{ ref: "Genesis 1:1", translationId: "bsb", savedAt: 1 }]));
    store.setItem("pba.quiz.v1", JSON.stringify({ done: true }));
    store.setItem(RECENT_BOOKS_STORAGE_KEY, JSON.stringify([{ id: "exodus", at: 1 }]));

    const result = softResetProgress();
    expect(result.kept.sort()).toEqual([FAVORITES_STORAGE_KEY, SETTINGS_STORAGE_KEY, VOTD_STORAGE_KEY].sort());
    expect(store.getItem(SETTINGS_STORAGE_KEY)).toContain("nightMode");
    expect(store.getItem(SETTINGS_STORAGE_KEY)).toContain("\"translation\":\"bsb\"");
    expect(store.getItem(VOTD_STORAGE_KEY)).toContain("2026-11-21");
    expect(store.getItem(FAVORITES_STORAGE_KEY)).toContain("Genesis 1:1");
    expect(store.getItem(COLLECTION_STORAGE_KEY)).toBeNull();
    expect(store.getItem(LAST_SCENE_STORAGE_KEY)).toBeNull();
    expect(store.getItem(LISTENING_STORAGE_KEY)).toBeNull();
    expect(store.getItem(reflectionStorageKey("garden-of-eden"))).toBeNull();
    expect(store.getItem("pba.quiz.v1")).toBeNull();
    expect(store.getItem(RECENT_BOOKS_STORAGE_KEY)).toBeNull();
    expect(isKeptOnSoftReset(FAVORITES_STORAGE_KEY)).toBe(true);
    expect(isProgressKey(COLLECTION_STORAGE_KEY)).toBe(true);
  });

  it("clears every pba key, including settings, favorites, and votd, on a hard reset", () => {
    const store = install();
    store.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ nightMode: true }));
    store.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([{ ref: "Genesis 1:1", translationId: "bsb", savedAt: 1 }]));
    store.setItem(VOTD_STORAGE_KEY, JSON.stringify({ lastShown: "2026-11-21" }));
    store.setItem(COLLECTION_STORAGE_KEY, "{}");
    const result = hardResetAll();
    expect(result.cleared.sort()).toEqual(
      [COLLECTION_STORAGE_KEY, FAVORITES_STORAGE_KEY, SETTINGS_STORAGE_KEY, VOTD_STORAGE_KEY].sort(),
    );
    expect(store.length).toBe(0);
  });

  it("does nothing when cancel is chosen — the cancel path never calls a reset", () => {
    const menu = fs.readFileSync(path.join(rootDir, "src/components/SettingsMenu.tsx"), "utf8");
    const cancel = menu.slice(menu.indexOf("const cancelReset"), menu.indexOf("const confirmSoftReset"));
    expect(cancel).not.toContain("softResetProgress");
    expect(cancel).not.toContain("hardResetAll");
    expect(menu).toContain("favorite verses");
  });
});
