"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgress";
import {
  LAST_SCENE_EVENT,
  START_SCENE_BLURB,
  START_SCENE_SHORT,
  continueHref,
  readContinueChoice,
  type ContinueChoice,
  type SceneSummary,
} from "@/lib/continueProgress";
import { SCOPE_LABEL } from "@/lib/v1Scope";

function startView(fallback: SceneSummary): ContinueChoice {
  return {
    kind: "start",
    sceneId: fallback.id,
    title: fallback.title,
    image: fallback.image,
    passage: fallback.passage,
    earnedCount: 0,
    total: 0,
    earnedSceneIds: [],
    nextSceneId: fallback.id,
    href: continueHref(fallback.id),
  };
}

export function ContinueCard({ fallback }: { fallback: SceneSummary }) {
  const [choice, setChoice] = useState<ContinueChoice>(() => startView(fallback));

  useEffect(() => {
    const sync = () => setChoice(readContinueChoice());
    sync();
    window.addEventListener(COLLECTION_PROGRESS_EVENT, sync);
    window.addEventListener(LAST_SCENE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COLLECTION_PROGRESS_EVENT, sync);
      window.removeEventListener(LAST_SCENE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (choice.kind === "finished") {
    return (
      <div className="featured" data-testid="continue-card" data-continue-kind="finished">
        {fallback.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fallback.image} alt={fallback.title} />
        ) : null}
        <div>
          <h2>You finished {SCOPE_LABEL} 🎉</h2>
          <p>Every scene is in your album.</p>
          <Link href="/collection" className="go">
            My Album
          </Link>
        </div>
      </div>
    );
  }

  const href = choice.href ?? continueHref(choice.sceneId ?? fallback.id, choice.verse);
  const title = choice.title ?? fallback.title;
  // Never borrow another book's art: only the start card falls back to the focused book's first scene.
  const image = choice.image ?? (choice.kind === "start" ? fallback.image : null);
  const passage = choice.passage ?? fallback.passage;
  const kicker =
    choice.kind === "continue"
      ? "Continue"
      : choice.kind === "up-next"
        ? "Up next"
        : `Start here: ${START_SCENE_SHORT}`;

  return (
    <Link href={href} className="featured" data-testid="continue-card" data-continue-kind={choice.kind}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={`Illustration: ${title}`} />
      ) : null}
      <div>
        <span className="pill">{choice.kind === "start" ? `⭐ ${kicker} · ${passage}` : kicker}</span>
        <h2>{title}</h2>
        {choice.kind === "start" ? <p>{START_SCENE_BLURB}</p> : passage && passage !== title ? <p>{passage}</p> : null}
        <span className="go">{choice.kind === "continue" ? "▶ Continue reading" : "▶ Open the scene"}</span>
      </div>
    </Link>
  );
}
