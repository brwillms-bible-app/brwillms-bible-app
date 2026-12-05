"use client";

import { useEffect, useState } from "react";
import { analyticsActive, castAppStoreVote, readAppStoreVote } from "@/lib/analytics";

/**
 * One small optional question in Settings. Renders nothing unless analytics is on and the
 * browser hasn't opted out of tracking, so it never asks a question we couldn't record.
 */
export function AppStoreInterest() {
  const [active, setActive] = useState(false);
  const [vote, setVote] = useState<"yes" | "no" | null>(null);

  useEffect(() => {
    setActive(analyticsActive());
    setVote(readAppStoreVote());
  }, []);

  if (!active) return null;

  const cast = (answer: "yes" | "no") => {
    if (castAppStoreVote(answer)) setVote(answer);
  };

  return (
    <div className="settings-reset-group" data-testid="settings-app-store-interest">
      <p className="settings-reset-label">One quick question</p>
      {vote ? (
        <p className="settings-reset-copy" role="status">Thanks, noted.</p>
      ) : (
        <>
          <p className="settings-reset-copy" id="app-store-interest-q">
            Would you use an App Store version of Emmaus?
          </p>
          <div className="a2hs-actions" role="group" aria-labelledby="app-store-interest-q">
            <button type="button" className="hub-btn secondary" data-testid="app-store-yes" onClick={() => cast("yes")}>
              Yes
            </button>
            <button type="button" className="hub-btn secondary" data-testid="app-store-no" onClick={() => cast("no")}>
              No
            </button>
          </div>
        </>
      )}
      <p className="settings-reset-copy">
        Emmaus keeps anonymous counts only: no cookies, no accounts, nothing that identifies you. Turn on Do Not Track in your browser and nothing is counted.
      </p>
    </div>
  );
}
