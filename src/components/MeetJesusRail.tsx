"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  backToRailLabel,
  keepOnRail,
  MEET_JESUS_STEPS,
  meetJesusPosition,
  nextButtonLabel,
  railHref,
  scenePillLabel,
  upNextLabel,
} from "@/lib/meetJesusRail";

export const SCENE_AUDIO_ENDED_EVENT = "pba:scene-audio-ended";

/** "Scene n of 7" pill in the scene header. */
export function MeetJesusRailPill({ sceneId }: { sceneId: string }) {
  const pos = meetJesusPosition(sceneId);
  if (!pos) return null;
  return (
    <div className="rail-pill-row">
      <Link href="/meet-jesus" className="rail-pill" data-testid="rail-pill">
        Meet Jesus · {scenePillLabel(pos.number, pos.total)}
      </Link>
      <MeetJesusPlaylist sceneId={sceneId} />
    </div>
  );
}

/**
 * Playlist drawer beside the "Meet Jesus · Scene n of 7" pill: all 7 tracks, the current one highlighted,
 * each other track a jump that stays on the rail and starts its narration (like picking a song in a playlist).
 */
export function MeetJesusPlaylist({ sceneId }: { sceneId: string }) {
  const pos = meetJesusPosition(sceneId);
  if (!pos) return null;
  return (
    <details className="rail-playlist" data-testid="rail-playlist">
      <summary className="rail-playlist-toggle" aria-label={`Playlist: all ${pos.total} Meet Jesus scenes`}>
        <span aria-hidden="true">☰</span> Playlist
      </summary>
      <ol className="rail-playlist-list" aria-label="Meet Jesus playlist">
        {MEET_JESUS_STEPS.map((step, i) => {
          const current = step.id === sceneId;
          return (
            <li key={step.id}>
              <Link
                href={current ? railHref(step.id) : railHref(step.id, { play: "1" })}
                className={"rail-playlist-track" + (current ? " is-current" : "")}
                aria-current={current ? "step" : undefined}
                data-testid={"rail-playlist-" + step.id}
              >
                <span className="rail-playlist-num" aria-hidden="true">
                  {current ? "▶" : i + 1}
                </span>
                <span className="rail-playlist-text">
                  <strong>{step.title}</strong>
                  <span className="rail-playlist-passage">{step.passage}</span>
                </span>
                {current ? <span className="rail-playlist-now">This scene</span> : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

/**
 * Audio-end handoff: when the scene narration finishes, offer "Up next" instead of stopping silently.
 * Also starts the narration when arriving with ?play=1 from the Meet Jesus intro.
 */
export function MeetJesusAudioNext({ sceneId, autoplay }: { sceneId: string; autoplay: boolean }) {
  const pos = meetJesusPosition(sceneId);
  const [ended, setEnded] = useState(false);
  const tried = useRef(false);

  useEffect(() => {
    const onEnded = (event: Event) => {
      const id = (event as CustomEvent<{ sceneId?: string }>).detail?.sceneId;
      if (!id || id === sceneId) setEnded(true);
    };
    window.addEventListener(SCENE_AUDIO_ENDED_EVENT, onEnded);
    return () => window.removeEventListener(SCENE_AUDIO_ENDED_EVENT, onEnded);
  }, [sceneId]);

  useEffect(() => {
    if (!autoplay || tried.current) return;
    tried.current = true;
    const timer = window.setTimeout(() => {
      const button = document.querySelector<HTMLButtonElement>('[data-testid="scene-start"]');
      if (!button) return;
      button.click();
      // Browsers may block playback that did not start from a tap; then the Listen button is simply ready.
      window.setTimeout(() => {
        const audio = document.querySelector<HTMLAudioElement>('[data-testid="speech-controls"] audio');
        if (audio && audio.paused) button.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 600);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [autoplay]);

  if (!pos || !ended) return null;
  return (
    <div className="rail-audio-next" role="status" data-testid="rail-audio-next">
      {pos.next ? (
        <Link href={railHref(pos.next.id, { play: "1" })} className="hub-btn primary rail-next-btn">
          {upNextLabel(pos.next)}
        </Link>
      ) : (
        <a href="#rail-complete" className="hub-btn primary rail-next-btn">
          You finished Meet Jesus →
        </a>
      )}
    </div>
  );
}

/** Bottom of every rail scene: one big Next button, or the warm completion card on scene 7. */
export function MeetJesusRailFooter({ sceneId }: { sceneId: string }) {
  const pos = meetJesusPosition(sceneId);
  if (!pos) return null;
  return (
    <nav className="rail-footer" aria-label="Meet Jesus scenes" data-testid="rail-footer" id="rail-complete">
      {pos.prev ? (
        <Link href={railHref(pos.prev.id)} className="rail-prev" data-testid="rail-prev">
          ← Previous: {pos.prev.title}
        </Link>
      ) : null}
      {pos.next ? (
        <>
          <p className="rail-footer-count">{scenePillLabel(pos.number, pos.total)}</p>
          <Link href={railHref(pos.next.id)} className="hub-btn primary rail-next-btn rail-next-big" data-testid="rail-next">
            {nextButtonLabel(pos.next)}
          </Link>
        </>
      ) : (
        <section className="rail-complete" data-testid="rail-complete" aria-labelledby="rail-complete-title">
          <h2 id="rail-complete-title">You met Jesus</h2>
          <p>
            You walked through seven scenes, from a wedding in Cana to the empty tomb. If you would like to keep going,
            pick a short reading plan, or explore the other painted books.
          </p>
          <div className="rail-complete-actions">
            <Link href="/plans" className="hub-btn primary" data-testid="rail-complete-plans">
              Choose a reading plan
            </Link>
            <Link href="/" className="hub-btn secondary" data-testid="rail-complete-home">
              Explore more books
            </Link>
          </div>
        </section>
      )}
    </nav>
  );
}

/** Rail mode tucks Finish / My Album, the quiz card and the map behind one quiet disclosure. */
export function MeetJesusMore({ children }: { children: ReactNode }) {
  return (
    <details className="rail-more" data-testid="rail-more">
      <summary>More from this scene</summary>
      <div className="rail-more-body">{children}</div>
    </details>
  );
}

/**
 * Keeps the visitor's place on the rail: on a rail scene, in-page scene links (story step nav, quiz links)
 * and map-pin popup links carry the rail (or railFrom for scenes outside the seven), and person links
 * carry railFrom, so nothing strands the visitor off the rail.
 */
export function MeetJesusRailKeeper({ sceneId, inRail }: { sceneId: string; inRail: boolean }) {
  useEffect(() => {
    if (!inRail) return;
    const rewrite = () => {
      document.querySelectorAll<HTMLAnchorElement>('a[href^="/scene/"], a[href^="/person/"]').forEach((a) => {
        const href = a.getAttribute("href") ?? "";
        const next = keepOnRail(href, sceneId);
        if (next !== href) a.setAttribute("href", next);
      });
    };
    rewrite();
    const observer = new MutationObserver(rewrite);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [sceneId, inRail]);
  return null;
}

/** Shown on a scene reached from the rail without rail mode: "← Back to Meet Jesus · Scene n of 7". */
export function MeetJesusBackPill({ railFrom }: { railFrom: string }) {
  const pos = meetJesusPosition(railFrom);
  if (!pos) return null;
  return (
    <p className="rail-back-row">
      <Link href={railHref(pos.step.id)} className="rail-back-pill" data-testid="rail-back-pill">
        {backToRailLabel(pos.number, pos.total)}
      </Link>
    </p>
  );
}
