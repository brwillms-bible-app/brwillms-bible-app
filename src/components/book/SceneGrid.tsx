"use client";

import { SceneArtComing } from "@/components/scene/SceneArtComing";
import Link from "next/link";
import type { BookSceneEntry } from "@/lib/books";
import { SceneStatusPills } from "@/components/SceneStatusCard";
import { useSceneProgress } from "@/components/useSceneProgress";
import { useLastReadScene } from "@/components/useLastReadScene";
import { SCOPE_LABEL } from "@/lib/v1Scope";
import { readableTextHref } from "@/lib/plainReading";
import { useCollectionProgress } from "@/components/collection/useCollectionProgress";

export function SceneGrid({
  scenes,
  highlightedIds,
  compact = false,
  bookSlug,
  label = SCOPE_LABEL,
}: {
  bookSlug: string;
  label?: string;
  scenes: BookSceneEntry[];
  highlightedIds?: string[];
  compact?: boolean;
}) {
  const highlight = highlightedIds ? new Set(highlightedIds) : null;
  const genesisProgress = useSceneProgress();
  const lastRead = useLastReadScene();
  const bookProgress = useCollectionProgress(bookSlug);
  const isGenesis = bookSlug === "genesis";
  const ready = isGenesis ? genesisProgress.ready : bookProgress.ready;
  const choice = isGenesis
    ? genesisProgress.choice
    : (() => {
        const earnedSceneIds = scenes
          .filter((scene) => bookProgress.completedSceneIds.includes(scene.id))
          .map((scene) => scene.id);
        const nextSceneId = scenes.find((scene) => scene.status === "built" && !earnedSceneIds.includes(scene.id))?.id;
        return { earnedSceneIds, nextSceneId };
      })();
  return (
    <section
      className={`hub-section${compact ? " is-compact" : ""}`}
      id="story-grid"
      aria-labelledby="hub-grid-heading"
    >
      <h2 id="hub-grid-heading">{label}</h2>
      {!compact && (
        <p className="muted">
          Built scenes open a picture-and-passage page. Where the picture is not ready yet, you can
          read the chapter in the text, or the card stays marked Scenes coming.
        </p>
      )}
      <ul className={`hub-grid${compact ? " is-compact" : ""}`}>
        {scenes.map((scene) => {
          const emphasized = highlight?.has(scene.id);
          const done = ready && choice.earnedSceneIds.includes(scene.id);
          const next = ready && choice.nextSceneId === scene.id;
          const last = lastRead.ready && scene.status === "built" && lastRead.sceneId === scene.id;
          const img = scene.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={scene.thumbnail}
              alt={scene.status === "built" ? `Illustration: ${scene.title}` : `Illustration coming soon: ${scene.title}`}
            />
          ) : (
            <SceneArtComing className="hub-card-art-coming" />
          );
          const body = (
            <>
              {img}
              <div className="hub-card-body">
                {scene.status === "built" ? (
                  <SceneStatusPills done={done} next={next} last={last} />
                ) : (
                  <span className="pill status-chip soon">Coming soon</span>
                )}
                <strong>{scene.title}</strong>
                <span className="hub-card-ref">{scene.reference}</span>
                {scene.status === "coming-soon" && (
                  <span className="hub-card-note">Scenes coming</span>
                )}
              </div>
            </>
          );
          const className = `hub-card${emphasized ? " highlighted" : ""}${done ? " is-done" : ""}${next ? " is-next" : ""}${last ? " is-last-read" : ""}`;
          const chapter = Number((scene.canonicalRef ?? scene.reference ?? "").match(/(\d+)/)?.[1] ?? 0);
          const textHref = scene.status === "coming-soon" ? readableTextHref(bookSlug, chapter || 1) : undefined;
          return (
            <li key={scene.id} className={`${className}${scene.status === "coming-soon" ? " soon" : ""}`}>
              {scene.status === "coming-soon" && !textHref ? (
                <div className="hub-card-static" data-testid={`scenes-coming-${scene.id}`}>
                  {body}
                  <span className="hub-card-note">Scenes coming</span>
                </div>
              ) : (
                <Link
                  href={scene.status === "coming-soon" && textHref ? textHref : `/scene/${scene.id}`}
                  className="hub-card-link"
                >
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
