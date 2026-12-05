"use client";

import { V1_SCENE_IDS } from "@/lib/v1Scope";
import { useSceneProgress } from "./useSceneProgress";

export function SceneProgressBar() {
  const { ready, choice } = useSceneProgress();
  const total = V1_SCENE_IDS.length;
  const n = ready ? choice.earnedCount : 0;
  const label = `${n} of ${total} scenes`;
  return (
    <div className="scene-progress" data-testid="scene-progress">
      <div
        className="scene-progress-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={n}
        aria-label={label}
      >
        <span className="scene-progress-fill" style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
      </div>
      <p className="scene-progress-label">{label}</p>
    </div>
  );
}
