import { describe, expect, it } from "vitest";
import {
  BUFFERING_SHOW_AFTER_MS,
  LISTEN_PLACE_EVENT,
  PLACE_SAVE_EVERY_MS,
  RECOVERY_REWIND_SECONDS,
  RETRY_DELAYS_MS,
  STALL_NO_PROGRESS_MS,
  carriedVerseForScene,
  isStalledProgress,
  maxAutoRetries,
  placeHash,
  recoveryStartSeconds,
  retryDelayMs,
  savedPlaceForPage,
  savedPlaceMatchesHash,
  shouldSavePlace,
} from "@/lib/speech/listenRecovery";

describe("saving the listener's place", () => {
  it("saves on the first tick and then only every 5 seconds", () => {
    expect(PLACE_SAVE_EVERY_MS).toBe(5000);
    expect(shouldSavePlace(null, 0)).toBe(true);
    expect(shouldSavePlace(1_000, 5_999)).toBe(false);
    expect(shouldSavePlace(1_000, 6_000)).toBe(true);
    expect(shouldSavePlace(1_000, 6_000, 10_000)).toBe(false);
  });

  it("writes #vN only for a real verse after verse 1", () => {
    expect(placeHash(undefined)).toBe("");
    expect(placeHash(null)).toBe("");
    expect(placeHash(1)).toBe("");
    expect(placeHash(7)).toBe("#v7");
    expect(placeHash(7.5)).toBe("");
  });

  it("offers a saved place only on the same page, mid-chapter, and not dismissed", () => {
    const resume = { href: "/book/genesis/1#v6", time: 42 };
    expect(savedPlaceForPage(resume, "/book/genesis/1")).toEqual({ time: 42 });
    expect(savedPlaceForPage(resume, "/book/john/3")).toBeNull();
    expect(savedPlaceForPage({ ...resume, time: 4 }, "/book/genesis/1")).toBeNull();
    expect(savedPlaceForPage({ ...resume, dismissed: true }, "/book/genesis/1")).toBeNull();
    expect(savedPlaceForPage(null, "/book/genesis/1")).toBeNull();
    expect(savedPlaceForPage(resume, undefined)).toBeNull();
  });

  it("lets a #vN hash win when it is a different verse than the saved place", () => {
    expect(savedPlaceMatchesHash(6, undefined)).toBe(true);
    expect(savedPlaceMatchesHash(6, 6)).toBe(true);
    expect(savedPlaceMatchesHash(3, 6)).toBe(false);
    expect(savedPlaceMatchesHash(undefined, 6)).toBe(false);
  });
});

describe("carrying the verse onto a scene page", () => {
  const inside = (v: number) => v >= 1 && v <= 5;
  const base = {
    previousHref: "/book/genesis/1#v3",
    previousVerse: 3,
    previousAt: 1_000,
    sceneChapterHref: "/book/genesis/1#v1",
    verseInsideScene: inside,
    now: 2_000,
  };

  it("carries a recent chapter verse that lies inside the scene", () => {
    expect(carriedVerseForScene(base)).toBe(3);
  });

  it("ignores a verse from a different chapter, an old position, or a verse the scene does not cover", () => {
    expect(carriedVerseForScene({ ...base, previousHref: "/book/genesis/2#v3" })).toBeUndefined();
    expect(carriedVerseForScene({ ...base, previousAt: 2_000 - 11 * 60 * 1000 })).toBeUndefined();
    expect(carriedVerseForScene({ ...base, previousVerse: 12 })).toBeUndefined();
    expect(carriedVerseForScene({ ...base, previousVerse: undefined })).toBeUndefined();
    expect(carriedVerseForScene({ ...base, sceneChapterHref: null })).toBeUndefined();
  });
});

describe("stall and drop recovery", () => {
  it("backs up one second, and never past the end of the file", () => {
    expect(RECOVERY_REWIND_SECONDS).toBe(1);
    expect(recoveryStartSeconds(0)).toBe(0);
    expect(recoveryStartSeconds(-3)).toBe(0);
    expect(recoveryStartSeconds(12)).toBe(11);
    expect(recoveryStartSeconds(12, 20)).toBe(11);
    expect(recoveryStartSeconds(12, 10)).toBe(9.5);
    expect(recoveryStartSeconds(Number.NaN)).toBe(0);
  });

  it("uses four automatic retries with growing delays, then asks for a tap", () => {
    expect([...RETRY_DELAYS_MS]).toEqual([1000, 2500, 5000, 10000]);
    expect(maxAutoRetries()).toBe(4);
    expect(retryDelayMs(0)).toBe(1000);
    expect(retryDelayMs(3)).toBe(10000);
    expect(retryDelayMs(4)).toBeUndefined();
    expect(retryDelayMs(-1)).toBeUndefined();
  });

  it("treats a playing stream with no progress as a stall, but not a pause, end, or seek", () => {
    expect(STALL_NO_PROGRESS_MS).toBe(8000);
    expect(BUFFERING_SHOW_AFTER_MS).toBe(1200);
    const running = { lastProgressAt: 0, now: 8000, paused: false, ended: false, seeking: false };
    expect(isStalledProgress(running)).toBe(true);
    expect(isStalledProgress({ ...running, now: 7999 })).toBe(false);
    expect(isStalledProgress({ ...running, paused: true })).toBe(false);
    expect(isStalledProgress({ ...running, ended: true })).toBe(false);
    expect(isStalledProgress({ ...running, seeking: true })).toBe(false);
  });

  it("names the event the scene chip listens for while the verse hash is rewritten", () => {
    expect(LISTEN_PLACE_EVENT).toBe("pba:listen-place");
  });
});
