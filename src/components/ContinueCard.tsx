"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { useEffect, useState } from "react";
import { COLLECTION_PROGRESS_EVENT } from "@/lib/collectionProgressStore";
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
import { homeContinueView } from "@/lib/homeContinue";
import { resumeContinueLabel } from "@/lib/resumeLabel";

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

/** The reader's continue choice, kept in sync with progress. Starts as the Start view so SSR and first paint match. */
export function useContinueChoice(fallback: SceneSummary): ContinueChoice {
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
  return choice;
}

/**
 * Home's one Continue card: eyebrow, last place with a small thumbnail, and a single rust button.
 * Start, Continue and Up next all come from the same continue choice the book hub uses.
 */
export function HomeContinueCard({ fallback }: { fallback: SceneSummary }) {
  const choice = useContinueChoice(fallback);
  const view = homeContinueView(choice, fallback, (c) => c.href ?? continueHref(c.sceneId ?? fallback.id, c.verse));
  return (
    <section
      className="home-resume"
      data-testid="continue-card"
      data-continue-kind={choice.kind}
      aria-labelledby="home-resume-title"
    >
      <p className="home-resume-eyebrow">{view.eyebrow}</p>
      <div className="home-resume-place">
        {view.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="home-resume-thumb" src={view.image} srcSet={artSrcSet(view.image)} sizes="(max-width: 640px) 100vw, 480px" alt="" loading="eager" decoding="async" />
        ) : null}
        <div className="home-resume-text">
          <h2 id="home-resume-title" className="home-resume-title">
            {view.title}
          </h2>
          {view.passage ? <p className="home-resume-passage">{view.passage}</p> : null}
          {view.blurb ? <p className="home-resume-blurb">{view.blurb}</p> : null}
        </div>
      </div>
      <Link href={view.href} className="hub-btn primary home-resume-btn" data-testid="continue-card-cta">
        {view.ctaLabel}
      </Link>
    </section>
  );
}

export function ContinueCard({ fallback }: { fallback: SceneSummary }) {
  const choice = useContinueChoice(fallback);

  if (choice.kind === "finished") {
    return (
      <div className="featured" data-testid="continue-card" data-continue-kind="finished">
        {fallback.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fallback.image} srcSet={artSrcSet(fallback.image)} sizes="(max-width: 640px) 100vw, 480px" alt={fallback.title} decoding="async" />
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
        <img src={image} srcSet={artSrcSet(image)} sizes="(max-width: 640px) 100vw, 480px" decoding="async" alt={`Illustration: ${title}`} />
      ) : null}
      <div>
        <span className="pill">{choice.kind === "start" ? `⭐ ${kicker} · ${passage}` : kicker}</span>
        <h2>{title}</h2>
        {choice.kind === "start" ? <p>{START_SCENE_BLURB}</p> : passage && passage !== title ? <p>{passage}</p> : null}
        <span className="go">{choice.kind === "continue" ? `▶ ${resumeContinueLabel(href, choice.sceneId)}` : "▶ Open the scene"}</span>
      </div>
    </Link>
  );
}
