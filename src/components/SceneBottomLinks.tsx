"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MEET_JESUS_INTRO_HREF, meetJesusPosition } from "@/lib/meetJesusRail";
import { backButtonText } from "@/components/BackButton";
import { resolveReturnOrigin } from "@/lib/returnOrigin";

interface Step {
  id: string;
  title: string;
}

function SceneBottomBackLink({ sceneId }: { sceneId: string }) {
  const params = useSearchParams();
  const origin = resolveReturnOrigin(params?.get("from") ?? undefined, params?.get("via") ?? undefined);
  if (origin) {
    return (
      <Link href={origin.href} className="rail-footer-link" data-testid="scene-bottom-origin" data-back-link="">
        ← {backButtonText(origin.label)}
      </Link>
    );
  }
  const inMeetJesus = meetJesusPosition(sceneId) !== null;
  return (
    <>
      {inMeetJesus ? (
        <Link href={MEET_JESUS_INTRO_HREF} className="rail-footer-link" data-testid="scene-bottom-playlist">
          ← Back to Jesus playlist
        </Link>
      ) : null}
      <Link href="/" className="rail-footer-link" data-testid="scene-bottom-home">
        Home
      </Link>
    </>
  );
}

/**
 * Bottom of a regular (non-rail) scene page: Previous / Next passage plus an origin-aware Back link
 * (honoring ?from= when opened from Home or another page) so the end of a passage is never a dead end.
 */
export function SceneBottomLinks({
  sceneId,
  prev,
  next,
}: {
  sceneId: string;
  prev?: Step;
  next?: Step;
}) {
  return (
    <nav className="rail-footer scene-bottom-links" aria-label="Passage navigation" data-testid="scene-bottom-links">
      {prev || next ? (
        <div className={"rail-footer-steps" + (prev && next ? "" : " is-single")}>
          {prev ? (
            <Link href={"/scene/" + prev.id} className="hub-btn secondary rail-prev-btn" data-testid="scene-bottom-prev">
              ← Previous: {prev.title}
            </Link>
          ) : null}
          {next ? (
            <Link href={"/scene/" + next.id} className="hub-btn primary rail-next-btn" data-testid="scene-bottom-next">
              Next: {next.title} →
            </Link>
          ) : null}
        </div>
      ) : null}
      <div className="rail-footer-links">
        <Suspense
          fallback={
            <Link href="/" className="rail-footer-link" data-testid="scene-bottom-home">
              Home
            </Link>
          }
        >
          <SceneBottomBackLink sceneId={sceneId} />
        </Suspense>
      </div>
    </nav>
  );
}
