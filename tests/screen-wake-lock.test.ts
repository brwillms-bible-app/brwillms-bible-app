import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  createScreenWakeLockController,
  isScreenWakeLockSupported,
  requestScreenWakeLock,
  type WakeLockNavigatorLike,
  type WakeLockSentinelLike,
} from "@/lib/speech/screenWakeLock";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function fakeSentinel(): { sentinel: WakeLockSentinelLike; releaseCount: { n: number } } {
  const listeners = new Set<() => void>();
  const releaseCount = { n: 0 };
  const sentinel: WakeLockSentinelLike = {
    released: false,
    async release() {
      if (this.released) return;
      this.released = true;
      releaseCount.n += 1;
      for (const listener of listeners) listener();
    },
    addEventListener(_type: "release", listener: () => void) {
      listeners.add(listener);
    },
  };
  return { sentinel, releaseCount };
}

describe("screen wake lock", () => {
  it("treats a missing API as unsupported and no-ops without throwing", async () => {
    expect(isScreenWakeLockSupported(undefined)).toBe(false);
    expect(isScreenWakeLockSupported(null)).toBe(false);
    expect(isScreenWakeLockSupported({})).toBe(false);
    expect(isScreenWakeLockSupported({ wakeLock: {} as WakeLockNavigatorLike["wakeLock"] })).toBe(false);

    await expect(requestScreenWakeLock(undefined)).resolves.toBeNull();
    await expect(requestScreenWakeLock({})).resolves.toBeNull();

    const controller = createScreenWakeLockController(() => ({}));
    await expect(controller.acquire()).resolves.toBeUndefined();
    expect(controller.isDesired()).toBe(true);
    expect(controller.getSentinel()).toBeNull();
    await expect(controller.onVisibilityChange("visible")).resolves.toBeUndefined();
    expect(controller.getSentinel()).toBeNull();
    await expect(controller.release()).resolves.toBeUndefined();
    expect(controller.isDesired()).toBe(false);
  });

  it("fails soft when request() rejects", async () => {
    const nav: WakeLockNavigatorLike = {
      wakeLock: {
        request: async () => {
          throw new Error("NotAllowedError");
        },
      },
    };
    await expect(requestScreenWakeLock(nav)).resolves.toBeNull();
    const controller = createScreenWakeLockController(() => nav);
    await expect(controller.acquire()).resolves.toBeUndefined();
    expect(controller.getSentinel()).toBeNull();
    expect(controller.isDesired()).toBe(true);
  });

  it("acquires a screen lock, drops it on release, and re-acquires after visibilitychange", async () => {
    const requests: string[] = [];
    let minted: WakeLockSentinelLike | null = null;
    const nav: WakeLockNavigatorLike = {
      wakeLock: {
        async request(type) {
          requests.push(type);
          const { sentinel } = fakeSentinel();
          minted = sentinel;
          return sentinel;
        },
      },
    };
    const controller = createScreenWakeLockController(() => nav);
    await controller.acquire();
    expect(requests).toEqual(["screen"]);
    expect(controller.getSentinel()).toBe(minted);
    expect(controller.isDesired()).toBe(true);

    // Simulate the browser auto-releasing when the tab is hidden.
    await minted!.release();
    expect(controller.getSentinel()).toBeNull();

    await controller.onVisibilityChange("hidden");
    expect(requests).toEqual(["screen"]);

    await controller.onVisibilityChange("visible");
    expect(requests).toEqual(["screen", "screen"]);
    expect(controller.getSentinel()).not.toBeNull();
    expect(controller.getSentinel()?.released).toBe(false);

    await controller.release();
    expect(controller.isDesired()).toBe(false);
    expect(controller.getSentinel()).toBeNull();

    await controller.onVisibilityChange("visible");
    expect(requests).toEqual(["screen", "screen"]);
  });

  it("does not keep a lock if it is released before the request settles", async () => {
    let finishRequest: ((sentinel: WakeLockSentinelLike) => void) | undefined;
    const nav: WakeLockNavigatorLike = {
      wakeLock: {
        request: () =>
          new Promise((resolve) => {
            finishRequest = resolve;
          }),
      },
    };
    const controller = createScreenWakeLockController(() => nav);
    const pending = controller.acquire();
    const releaseWhileWaiting = controller.release();
    const { sentinel, releaseCount } = fakeSentinel();
    finishRequest!(sentinel);
    await pending;
    await releaseWhileWaiting;
    expect(controller.getSentinel()).toBeNull();
    expect(releaseCount.n).toBe(1);
    expect(sentinel.released).toBe(true);
  });

  it("keeps the hook free of storage, service workers, and a video fallback", () => {
    const hook = src("src/components/useScreenWakeLock.ts");
    const lib = src("src/lib/speech/screenWakeLock.ts");
    const chapter = src("src/components/ChapterNarration.tsx");
    const player = src("src/components/ScenePlayer.tsx");
    for (const code of [hook, lib]) {
      expect(code).not.toMatch(/localStorage|sessionStorage|indexedDB|caches\.open|serviceWorker/);
      expect(code).not.toMatch(/NoSleep|createElement\(["']video["']\)|<video/);
    }
    expect(hook).toContain("createScreenWakeLockController");
    expect(hook).toContain("visibilitychange");
    expect(chapter).toContain("wakeLock.acquire()");
    expect(chapter).toContain("wakeLock.release()");
    expect(player).toContain("wakeLock.acquire()");
    expect(player).toContain("setSpeechPlaying(true)");
    expect(player).toContain("passageListen.onPlay(e); wakeLock.acquire()");
    // Offline mode (approved Jan 1, 2027) ships public/sw.js; it must never cache ESV responses.
    expect(fs.readFileSync(path.join(root, "public/sw.js"), "utf8")).toContain("/api/esv");
  });
});
