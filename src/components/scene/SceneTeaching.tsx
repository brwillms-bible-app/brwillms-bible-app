"use client";

import { useCallback, useEffect, useState } from "react";
import type { SceneTeaching } from "@/lib/sceneTeaching";
import { whoTarget, whereTarget } from "@/lib/glanceTargets";
import { readCollectionProgress } from "@/lib/collectionProgressStore";
import Link from "next/link";
import { GlanceOverlay, type GlanceOverlayState } from "@/components/book/GlanceOverlay";
import { sceneProfileHref } from "@/lib/personLinks";
import { inHistoryForScene } from "@/lib/inHistory";
import { InHistorySection } from "@/components/InHistorySection";
import { EXPLORE_WHO_ID, type SceneReturnContext } from "@/lib/personBack";
import { rememberWhoReturn } from "@/lib/sceneWhoReturn";
import "@/app/person-links.css";

/** One or two sentences under the art: what happens in this scene. Our words, not Scripture. */
export function SceneSynopsis({ text }: { text: string }) {
  return (
    <p className="scene-synopsis" data-testid="scene-synopsis">
      {text}
    </p>
  );
}

/** Short, gentle commentary after the reading, clearly labeled as not Scripture. */
export function SceneWhyItMatters({ text }: { text: string }) {
  return (
    <section className="card scene-why" data-testid="scene-why-it-matters" aria-labelledby="scene-why-heading">
      <h2 id="scene-why-heading">Why it matters</h2>
      <p>{text}</p>
      <p className="fineprint">Commentary by our team, not Scripture text.</p>
    </section>
  );
}

/** Who, What, When, Where, Why, How for THIS scene, as a recap after the teaching. */
export function SceneRecap({
  teaching,
  bookSlug,
  sceneId,
  railContext,
}: {
  teaching: SceneTeaching;
  bookSlug: string;
  sceneId: string;
  /** Meet Jesus rail context, written into the React href so client navigation keeps it. */
  railContext?: SceneReturnContext;
}) {
  const [overlay, setOverlay] = useState<GlanceOverlayState | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  useEffect(() => {
    setCompleted(readCollectionProgress().completedSceneIds);
  }, [overlay]);
  const close = useCallback(() => setOverlay(null), []);
  const historyEntries = inHistoryForScene(sceneId);

  return (
    <section
      className="card book-glance scene-recap"
      id="explore-this-scene"
      data-testid="scene-recap"
      data-scene={sceneId}
      aria-labelledby="scene-recap-heading"
    >
      <h2 id="scene-recap-heading">Explore this scene</h2>
      <dl className="glance-grid scene-recap-grid">
        <div className="glance-row" id={EXPLORE_WHO_ID} data-testid="recap-who">
          <dt>Who</dt>
          <dd>
            <ul className="glance-chips">
              {teaching.who.map((name) => {
                // Finding 19: people with a profile get a "View profile" link that remembers this scene.
                const profileHref = sceneProfileHref(bookSlug, sceneId, name, railContext);
                return (
                <li key={name} className={profileHref ? "person-who-item" : undefined}>
                  <button
                    type="button"
                    className="glance-chip"
                    aria-haspopup="dialog"
                    onClick={() => setOverlay({ kind: "who", target: whoTarget(bookSlug, name) })}
                    data-testid={`recap-who-${name}`}
                  >
                    {name}
                  </button>
                  {profileHref ? (
                    <Link
                      href={profileHref}
                      className="person-profile-link person-profile-link-scene"
                      aria-label={`View ${name} profile`}
                      data-testid={`recap-who-profile-${name}`}
                      onClick={() => rememberWhoReturn()}
                    >
                      <span aria-hidden="true" className="person-profile-chevron">
                        ›
                      </span>
                    </Link>
                  ) : null}
                </li>
                );
              })}
            </ul>
          </dd>
        </div>
        <div className="glance-row" data-testid="recap-what">
          <dt>What</dt>
          <dd>{teaching.what}</dd>
        </div>
        <div className="glance-row" data-testid="recap-when">
          <dt>When</dt>
          <dd>{teaching.when}</dd>
        </div>
        <div className="glance-row" data-testid="recap-where">
          <dt>Where</dt>
          <dd>
            <ul className="glance-chips">
              {teaching.where.map((place) => (
                <li key={place}>
                  <button
                    type="button"
                    className="glance-chip glance-chip-place"
                    aria-haspopup="dialog"
                    onClick={() => setOverlay({ kind: "where", target: whereTarget(bookSlug, place) })}
                    data-testid={`recap-where-${place}`}
                  >
                    {place.replace(/\s*\((?:traditional|possible|approximate) site\)/i, "")}
                  </button>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div className="glance-row" data-testid="recap-why">
          <dt>Why</dt>
          <dd>{teaching.why}</dd>
        </div>
        <div className="glance-row" data-testid="recap-how">
          <dt>How</dt>
          <dd>{teaching.how}</dd>
        </div>
      </dl>
      <InHistorySection entries={historyEntries} variant="scene" headingId={`in-history-scene-${sceneId}`} />
      <p className="fineprint">Written by our team as a study aid, not Scripture text.</p>
      {overlay ? (
        <GlanceOverlay
          state={overlay}
          completedSceneIds={completed}
          onClose={close}
          whoReturn={{ sceneId, railContext }}
        />
      ) : null}
    </section>
  );
}
