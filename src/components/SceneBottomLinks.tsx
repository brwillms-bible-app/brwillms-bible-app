import Link from "next/link";
import { MEET_JESUS_INTRO_HREF, meetJesusPosition } from "@/lib/meetJesusRail";

interface Step {
  id: string;
  title: string;
}

/**
 * Bottom of a regular (non-rail) scene page: Previous / Next passage plus Home, and "Back to Jesus playlist"
 * for the seven Meet Jesus scenes, so the end of a passage is never a dead end (Barry, Dec 20, 2026).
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
  const inMeetJesus = meetJesusPosition(sceneId) !== null;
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
        {inMeetJesus ? (
          <Link href={MEET_JESUS_INTRO_HREF} className="rail-footer-link" data-testid="scene-bottom-playlist">
            ← Back to Jesus playlist
          </Link>
        ) : null}
        <Link href="/" className="rail-footer-link" data-testid="scene-bottom-home">
          Home
        </Link>
      </div>
    </nav>
  );
}
