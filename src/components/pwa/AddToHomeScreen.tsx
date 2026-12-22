"use client";

import { useEffect, useState } from "react";
import {
  A2HS_DISMISS_LABEL,
  areA2hsStepsHidden,
  a2hsStepsFor,
  detectA2hsBrowser,
  hideA2hsSteps,
  isAppInstalled,
  shouldShowA2hsSteps,
  type A2hsBrowserKind,
} from "@/lib/addToHomeScreen";
import { track, trackInstalled } from "@/lib/analytics";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * Add to Home Screen, shown only inside the settings gear menu (Barry, Dec 22, 2026:
 * "Add to Home Screen can just be under the settings gear and not on the main screen.").
 */
export function AddToHomeScreen() {
  const [installed, setInstalled] = useState(false);
  const [browser, setBrowser] = useState<A2hsBrowserKind>("desktop");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showSteps, setShowSteps] = useState(false);
  const [stepsHidden, setStepsHidden] = useState(false);

  useEffect(() => {
    const already = isAppInstalled();
    setInstalled(already);
    const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
    const touch = typeof navigator === "undefined" ? 0 : navigator.maxTouchPoints;
    setBrowser(detectA2hsBrowser(ua, touch));
    setStepsHidden(areA2hsStepsHidden());

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
      setShowSteps(false);
    };
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  const platform = browser.startsWith("ios") ? "ios" : "other";

  const onDismiss = () => {
    track("a2hs_steps", { platform, action: "hidden" });
    hideA2hsSteps();
    setStepsHidden(true);
    setShowSteps(false);
  };

  const onAdd = async () => {
    if (deferred) {
      track("a2hs_prompt", { outcome: "shown" });
      await deferred.prompt();
      try {
        const choice = await deferred.userChoice;
        track("a2hs_prompt", { outcome: choice.outcome });
        if (choice.outcome === "accepted") {
          trackInstalled("prompt");
          setInstalled(true);
        }
      } catch {
        /* ignore */
      }
      setDeferred(null);
      return;
    }
    setShowSteps(true);
    track("a2hs_steps", { platform, action: "shown" });
  };

  const steps = a2hsStepsFor(browser, Boolean(deferred));
  const reveal = showSteps || !deferred;
  const visibleSteps = shouldShowA2hsSteps(stepsHidden, steps.useNativePrompt, reveal);

  return (
    <div
      className="a2hs a2hs-settings"
      data-testid="a2hs-settings"
      data-a2hs-browser={browser}
    >
      <p className="a2hs-copy">
        Add Emmaus to your Home Screen for a full-screen, app-like reading space.
      </p>
      <div className="a2hs-actions">
        <button type="button" className="hub-btn secondary a2hs-add" data-testid="a2hs-add" onClick={() => void onAdd()}>
          Add to Home Screen
        </button>
        {!stepsHidden ? (
          <button type="button" className="a2hs-dismiss" data-testid="a2hs-dismiss" onClick={onDismiss}>
            {A2HS_DISMISS_LABEL}
          </button>
        ) : null}
      </div>
      {visibleSteps && steps.items.length > 0 ? (
        steps.items.length === 1 ? (
          <p className="a2hs-steps" data-testid="a2hs-browser-steps">
            {steps.items[0]}
          </p>
        ) : (
          <ol className="a2hs-steps" data-testid={browser.startsWith("ios") ? "a2hs-ios-steps" : "a2hs-browser-steps"}>
            {steps.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        )
      ) : null}
    </div>
  );
}
