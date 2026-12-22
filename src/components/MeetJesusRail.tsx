"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ListenedPlaylist } from "@/components/PlaylistListened";
import {
  backToRailLabel,
  keepOnRail,
  MEET_JESUS_INTRO_HREF,
  MEET_JESUS_STEPS,
  meetJesusPosition,
  nextButtonLabel,
  railHref,
  scenePillLabel,
  upNextLabel,
} from "@/lib/meetJesusRail";
import { recordMeetJesusPassed } from "@/lib/meetJesusProgress";

export const SCENE_AUDIO_ENDED_EVENT = "pba:scene-audio-ended";

const NEXT_LINK_SELECTOR =
  '[data-testid="rail-next"], [data-testid="rail-audio-next"] a, a[aria-label^="Next"]';

/**
 * Remembers on this device which Meet Jesus scenes the reader tapped past (Next / Up next), and that the
 * last scene's "You met Jesus" card was reached, so Home can stop leading with finished scenes and drop the
 * Meet Jesus block once all seven are done (Barry, Dec 21, 2026). Writes pba.meetJesus.v1 only.
 */
export function MeetJesusRailProgress({ sceneId }: { sceneId: string }) {
  useEffect(() => {
    const pos = meetJesusPosition(sceneId);
    if (!pos) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(NEXT_LINK_SELECTOR)) recordMeetJesusPassed(sceneId);
    };
    document.addEventListener("click", onClick, true);
    let io: IntersectionObserver | undefined;
    if (pos.isLast) {
      const card = document.querySelector('[data-testid="rail-complete"]');
      if (card && typeof IntersectionObserver !== "undefined") {
        io = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            recordMeetJesusPassed(sceneId);
            io?.disconnect();
          }
        });
        io.observe(card);
      }
    }
    return () => {
      document.removeEventListener("click", onClick, true);
      io?.disconnect();
    };
  }, [sceneId]);
  return null;
}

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
      <ListenedPlaylist
        tracks={MEET_JESUS_STEPS.map((step) => ({
          id: step.id,
          title: step.title,
          passage: step.passage,
          href: railHref(step.id, { play: "1" }),
          currentHref: railHref(step.id),
        }))}
        currentId={sceneId}
        variant="rail"
        ariaLabel="Meet Jesus playlist"
        testId="rail-playlist-list"
        listClassName="rail-playlist-list"
      />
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
      // Browsers may block playback that did not start from a tap; leave scroll at the top so Back and art stay visible.
    }, 250);
    return () => window.clearTimeout(timer);
  }, [autoplay]);

  // Scene 7 has no "next": its completion card ("You met Jesus") is already at the bottom, so no extra
  // "You finished Meet Jesus" pill after the audio ends (Barry, Dec 20, 2026: two stacked completion messages).
  if (!pos || !ended || !pos.next) return null;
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

/** Quiet row under the rail footer buttons: always a way back to the playlist and Home. */
function RailFooterLinks() {
  return (
    <div className="rail-footer-links" data-testid="rail-footer-links">
      <Link href={MEET_JESUS_INTRO_HREF} className="rail-footer-link" data-testid="rail-back-to-playlist">
        ← Back to Jesus playlist
      </Link>
      <Link href="/" className="rail-footer-link" data-testid="rail-footer-home">
        Home
      </Link>
    </div>
  );
}

/**
 * Bottom of every rail scene: Previous and Next passage buttons, or the warm completion card on scene 7,
 * plus "Back to Jesus playlist" and "Home" on every scene so the bottom is never a dead end
 * (Barry, Dec 20, 2026: the last scene's only bottom link was back to "It Is Finished").
 */
export function MeetJesusRailFooter({ sceneId, chapterHref }: { sceneId: string; chapterHref?: string | null }) {
  const pos = meetJesusPosition(sceneId);
  if (!pos) return null;
  return (
    <nav className="rail-footer" aria-label="Meet Jesus scenes" data-testid="rail-footer" id="rail-complete">
      {pos.next ? (
        <>
          <p className="rail-footer-count">{scenePillLabel(pos.number, pos.total)}</p>
          <div className={"rail-footer-steps" + (pos.prev ? "" : " is-single")}>
            {pos.prev ? (
              <Link href={railHref(pos.prev.id)} className="hub-btn secondary rail-prev-btn" data-testid="rail-prev">
                ← Previous: {pos.prev.title}
              </Link>
            ) : null}
            <Link href={railHref(pos.next.id)} className="hub-btn primary rail-next-btn rail-next-big" data-testid="rail-next">
              {nextButtonLabel(pos.next)}
            </Link>
          </div>
        </>
      ) : (
        <section className="rail-complete" data-testid="rail-complete" aria-labelledby="rail-complete-title">
          <p className="rail-complete-kicker">{scenePillLabel(pos.number, pos.total)} · Complete</p>
          <h2 id="rail-complete-title">You met Jesus</h2>
          <p>
            You walked through all seven scenes, from a wedding in Cana to the empty tomb. Jesus is alive. If you would
            like to keep going, read the full chapter, pick a short reading plan, or explore the other painted books.
          </p>
          <div className="rail-complete-actions">
            <Link href={MEET_JESUS_INTRO_HREF} className="hub-btn primary" data-testid="rail-complete-playlist">
              Back to Jesus playlist
            </Link>
            <Link href="/" className="hub-btn secondary" data-testid="rail-complete-home">
              Home
            </Link>
            {chapterHref ? (
              <Link href={chapterHref} className="hub-btn secondary" data-testid="rail-complete-chapter">
                Read the full chapter
              </Link>
            ) : null}
            <Link href="/plans" className="hub-btn secondary" data-testid="rail-complete-plans">
              Choose a reading plan
            </Link>
          </div>
          {pos.prev ? (
            <Link href={railHref(pos.prev.id)} className="rail-prev rail-complete-prev" data-testid="rail-prev">
              ← Previous: {pos.prev.title}
            </Link>
          ) : null}
        </section>
      )}
      {pos.next ? <RailFooterLinks /> : null}
    </nav>
  );
}

/** Rail mode tucks Finish / My Album, the quiz card and the map behind one quiet disclosure. */
export function MeetJesusMore({ children }: { children: ReactNode }) {
  return (
    <details className="rail-more" data-testid="rail-more">
      <summary>
        <span>More from this scene</span>
        <span className="rail-more-chevron" aria-hidden="true">
          ▾
        </span>
      </summary>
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
