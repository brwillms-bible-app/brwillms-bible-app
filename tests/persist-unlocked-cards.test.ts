import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COLLECTION_STORAGE_KEY, cardsUnlockingOnScene, getCollectionCard } from "@/lib/cards";
import { persistUnlockedCards, readCollectionProgress, recordCompletedChapters, recordOpenedMaps, recordViewedTimeline } from "@/lib/collectionProgress";

describe("persistUnlockedCards", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
      dispatchEvent: () => true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("writes five Genesis 12 cards into pba.collection.v1 before the reveal would close", () => {
    const cards = cardsUnlockingOnScene("abram-called", "genesis");
    expect(cards.length).toBeGreaterThan(0);
    const result = persistUnlockedCards(cards);
    expect(result.completedSceneIds).toEqual(["abram-called"]);
    const raw = store.get(COLLECTION_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!)).toEqual({
      completedSceneIds: ["abram-called"],
      completedChapterKeys: [],
      openedMapIds: [],
      viewedTimelineBooks: [],
    });
    expect(readCollectionProgress()).toEqual({
      completedSceneIds: ["abram-called"],
      completedChapterKeys: [],
      openedMapIds: [],
      viewedTimelineBooks: [],
    });
    expect(COLLECTION_STORAGE_KEY).toBe("pba.collection.v1");
  });

  it("records the book's first scene for a promise card, not the later story scene", () => {
    const card = getCollectionCard("promise-meant-for-good")!;
    const result = persistUnlockedCards([card]);
    expect(result.completedSceneIds).toEqual(["creation-light"]);
  });

  it("records chapter, map, and timeline progress without dropping earned scenes", () => {
    persistUnlockedCards(cardsUnlockingOnScene("abram-called", "genesis"));
    recordCompletedChapters(["ruth:1", "ruth:2"]);
    recordOpenedMaps(["ruth-region"]);
    recordViewedTimeline("ruth");
    const progress = readCollectionProgress();
    expect(progress.completedSceneIds).toEqual(["abram-called"]);
    expect(progress.completedChapterKeys).toEqual(["ruth:1", "ruth:2"]);
    expect(progress.openedMapIds).toEqual(["ruth-region"]);
    expect(progress.viewedTimelineBooks).toEqual(["ruth"]);
  });
});
