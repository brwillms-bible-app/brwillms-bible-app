"use client";

import { useEffect } from "react";
import { isAppInstalled } from "@/lib/addToHomeScreen";
import {
  analyticsActive,
  mediaErrorReason,
  runVisitTracking,
  trackInstalled,
  trackLoadFailure,
  trackReminderOpenFromUrl,
} from "@/lib/analytics";
import { localDateStamp } from "@/lib/localDateStamp";

/** Invisible. Renders nothing; does nothing at all unless analytics is switched on and not opted out. */
export function AnalyticsRoot() {
  useEffect(() => {
    if (!analyticsActive()) return;
    const today = localDateStamp();
    runVisitTracking(today, isAppInstalled());
    trackReminderOpenFromUrl(window.location.search, today);

    // Media/image error and stalled events do not bubble, so listen in the capture phase.
    // This keeps scene, card and audio components untouched.
    const path = () => window.location.pathname;
    const onError = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLImageElement) trackLoadFailure("art", "network", path());
      else if (t instanceof HTMLAudioElement) trackLoadFailure("audio", mediaErrorReason(t.error?.code), path());
    };
    const onStalled = (e: Event) => {
      if (e.target instanceof HTMLAudioElement) trackLoadFailure("audio", "stalled", path());
    };
    const onInstalled = () => trackInstalled("appinstalled");
    document.addEventListener("error", onError, true);
    document.addEventListener("stalled", onStalled, true);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      document.removeEventListener("error", onError, true);
      document.removeEventListener("stalled", onStalled, true);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  return null;
}
