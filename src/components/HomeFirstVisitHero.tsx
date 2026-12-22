"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MEET_JESUS_INTRO_HREF, MEET_JESUS_STEPS, railHref } from "@/lib/meetJesusRail";
import { announceAudioStart, onOtherAudioStart } from "@/lib/speech/audioExclusive";
import { useMeetJesusHome } from "@/components/useMeetJesusHome";

/**
 * Play-first, art-forward Home hero: the Water into Wine painting, a 1-tap Play that starts the real
 * narrated scene right here, and the warm "Meet Jesus" entry into the 7-scene guided rail.
 *
 * Progress (Barry, Dec 21, 2026): once some Meet Jesus scenes are finished, the hero leads with the next
 * unfinished one and its Meet Jesus link opens that scene on the rail. Once all seven are finished the
 * whole hero goes away, with nothing in its place. A first-time visitor sees exactly the original hero.
 */
export function HomeFirstVisitHero() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const mj = useMeetJesusHome();
  const step = MEET_JESUS_STEPS.find((s) => s.id === mj.nextId) ?? MEET_JESUS_STEPS[0];
  const continuing = !mj.untouched && !mj.allDone;

  useEffect(() => onOtherAudioStart("home-hero", () => audioRef.current?.pause()), []);

  // If progress moves the hero on to another scene, load that scene's narration next time.
  useEffect(() => {
    const el = audioRef.current;
    if (!el || el.getAttribute("src") === step.audio) return;
    el.pause();
    el.setAttribute("src", step.audio);
    setPlaying(false);
  }, [step.audio]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    setError(false);
    if (el.getAttribute("src") !== step.audio) el.setAttribute("src", step.audio);
    if (el.ended) el.currentTime = 0;
    // play() stays inside the tap so iOS Safari allows it.
    const attempt = el.play();
    announceAudioStart("home-hero");
    attempt?.catch(() => setError(true));
  };

  if (mj.allDone) return null;

  // Opened from Home: carry ?from=home so the scene's Back returns to Home (H2), not the Meet Jesus intro.
  const meetHref = continuing ? railHref(step.id) + "&from=home" : MEET_JESUS_INTRO_HREF + "?from=home";

  return (
    <section
      className="home-hero"
      data-testid="home-hero"
      data-meet-jesus-next={step.id}
      aria-labelledby="home-hero-title"
    >
      <Link href={meetHref} className="home-hero-art" aria-label="Meet Jesus: open the introduction" data-testid="home-hero-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={step.image}
          srcSet={artSrcSet(step.image)}
          sizes="(max-width: 640px) 100vw, 560px"
          alt={"Illustration: " + step.title}
          loading="eager"
          decoding="async"
        />
      </Link>
      <div className="home-hero-body">
        <p className="home-hero-eyebrow">Hear the story</p>
        <h2 id="home-hero-title" className="home-hero-title">
          {step.title}
        </h2>
        <p className="home-hero-passage">
          {step.passage} · about a minute of narration with the full cast
        </p>
        <button
          type="button"
          className="hub-btn primary home-hero-play"
          onClick={toggle}
          aria-pressed={playing}
          data-testid="home-hero-play"
        >
          {playing ? "⏸ Pause: " + step.title : "▶ Listen to " + step.title}
        </button>
        <audio
          ref={audioRef}
          src={step.audio}
          preload="none"
          controls={playing || undefined}
          className="home-hero-audio"
          data-testid="home-hero-audio"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
        {error ? (
          <p className="fineprint" role="status">
            Could not play the audio. You can still open the scene.
          </p>
        ) : null}
        <Link href={meetHref} className="home-hero-meet" data-testid="home-meet-jesus">
          <span className="home-hero-meet-title">Meet Jesus</span>
          <span className="home-hero-meet-sub">
            {continuing
              ? "Scene " + (MEET_JESUS_STEPS.indexOf(step) + 1) + " of " + MEET_JESUS_STEPS.length + ": " + step.title + " →"
              : "Seven short painted scenes, about 15 minutes →"}
          </span>
        </Link>
      </div>
    </section>
  );
}
