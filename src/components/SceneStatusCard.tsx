"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSceneProgress } from "./useSceneProgress";
import { useLastReadScene } from "./useLastReadScene";

/**
 * Small "✓ Read" / "Next" pills that sit in the card's text area, never on the art.
 * Pass done/next from the caller's own book progress (so John tiles never read Genesis progress).
 */
export function SceneStatusPills({ done, next, last = false }: { done: boolean; next: boolean; last?: boolean }) {
  if (!done && !next && !last) return null;
  return (
    <span className="scene-status-pills">
      {last ? (
        <span className="pill scene-last-pill" data-testid="scene-last-read">
          <span aria-hidden="true">●</span> Last read
        </span>
      ) : null}
      {done ? (
        <span className="pill scene-read-pill" data-testid="scene-read-pill">
          <span aria-hidden="true">✓</span> Read
        </span>
      ) : null}
      {next && !done ? <span className="pill scene-next-pill">Next</span> : null}
    </span>
  );
}

export function SceneStatusMarks({ sceneId }: { sceneId: string }) {
  const { ready, choice } = useSceneProgress();
  const done = ready && choice.earnedSceneIds.includes(sceneId);
  const next = ready && choice.nextSceneId === sceneId;
  const lastRead = useLastReadScene();
  const last = lastRead.ready && lastRead.sceneId === sceneId;
  return <SceneStatusPills done={done} next={next} last={last} />;
}

export function SceneStatusCard({
  href,
  sceneId,
  className,
  children,
}: {
  href: string;
  sceneId: string;
  className: string;
  children: ReactNode;
}) {
  const { ready, choice } = useSceneProgress();
  const done = ready && choice.earnedSceneIds.includes(sceneId);
  const next = ready && choice.nextSceneId === sceneId;
  const lastRead = useLastReadScene();
  const last = lastRead.ready && lastRead.sceneId === sceneId;
  const classes = [className, done ? "is-done" : "", next ? "is-next" : "", last ? "is-last-read" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <Link href={href} className={classes}>
      {children}
      <span className="scene-card-status">
        <SceneStatusPills done={done} next={next} last={last} />
      </span>
    </Link>
  );
}
