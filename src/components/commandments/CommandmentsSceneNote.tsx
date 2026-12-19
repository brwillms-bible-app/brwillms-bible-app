"use client";

import Link from "next/link";
import { SINAI_SCENE_ID, TEN_COMMANDMENTS_PATH } from "@/lib/tenCommandmentsUnlock";
import { useCommandmentsUnlock } from "./useCommandmentsUnlock";

/** Shown on the Sinai and Ten Commandments scenes once the set is open, so the reader knows where it went. */
export function CommandmentsSceneNote({ sceneId }: { sceneId: string }) {
  const { ready, unlocked } = useCommandmentsUnlock();
  if (!ready || !unlocked) return null;
  if (sceneId !== SINAI_SCENE_ID && sceneId !== "exodus-the-ten-commandments") return null;
  return (
    <div className="cmd-scene-note" data-testid="commandments-scene-note" role="status">
      <p>The Ten Commandments card set is open.</p>
      <Link href={TEN_COMMANDMENTS_PATH} className="hub-btn secondary cmd-btn" data-testid="commandments-scene-note-link">
        Open the Ten Commandments
      </Link>
    </div>
  );
}
