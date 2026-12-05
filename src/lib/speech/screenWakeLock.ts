/** Screen Wake Lock helpers. No storage, no video fallback, no service worker. */

export type WakeLockSentinelLike = {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: "release", listener: () => void) => void;
};

export type WakeLockNavigatorLike = {
  wakeLock?: {
    request: (type: "screen") => Promise<WakeLockSentinelLike>;
  };
};

export function isScreenWakeLockSupported(
  nav: WakeLockNavigatorLike | null | undefined,
): nav is WakeLockNavigatorLike & { wakeLock: { request: (type: "screen") => Promise<WakeLockSentinelLike> } } {
  return typeof nav?.wakeLock?.request === "function";
}

/**
 * Request a screen wake lock, or return null when the API is missing or the
 * request is denied. Never throws.
 */
export async function requestScreenWakeLock(
  nav: WakeLockNavigatorLike | null | undefined,
): Promise<WakeLockSentinelLike | null> {
  if (!isScreenWakeLockSupported(nav)) return null;
  try {
    return await nav.wakeLock.request("screen");
  } catch {
    return null;
  }
}

/**
 * Holds one sentinel, tracks whether a lock is still desired (play vs pause),
 * re-requests after visibilitychange, and fails soft.
 */
export function createScreenWakeLockController(
  getNav: () => WakeLockNavigatorLike | null | undefined,
) {
  let sentinel: WakeLockSentinelLike | null = null;
  let desired = false;
  let requestSeq = 0;

  const onSentinelRelease = () => {
    sentinel = null;
  };

  const drop = async () => {
    const current = sentinel;
    sentinel = null;
    if (!current || current.released) return;
    try {
      await current.release();
    } catch {
      /* fail soft */
    }
  };

  const request = async () => {
    if (!desired) return;
    if (sentinel && !sentinel.released) return;
    const nav = getNav();
    const seq = ++requestSeq;
    const next = await requestScreenWakeLock(nav);
    if (seq !== requestSeq || !desired) {
      if (next && !next.released) {
        try {
          await next.release();
        } catch {
          /* fail soft */
        }
      }
      return;
    }
    if (!next) return;
    sentinel = next;
    next.addEventListener("release", onSentinelRelease);
  };

  return {
    /** Call from a Play tap so WebKit still has a user gesture. */
    acquire() {
      desired = true;
      return request();
    },
    release() {
      desired = false;
      requestSeq += 1;
      return drop();
    },
    onVisibilityChange(visibilityState: string) {
      if (visibilityState === "visible" && desired) return request();
      return Promise.resolve();
    },
    isDesired() {
      return desired;
    },
    getSentinel() {
      return sentinel;
    },
  };
}
