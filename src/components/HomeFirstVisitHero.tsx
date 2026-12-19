"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MEET_JESUS_INTRO_HREF, MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { announceAudioStart, onOtherAudioStart } from "@/lib/speech/audioExclusive";

const FIRST = MEET_JESUS_STEPS[0];

/**
 * Play-first, art-forward Home hero: the Water into Wine painting, a 1-tap Play that starts the real
 * narrated scene right here, and the warm "Meet Jesus" entry into the 7-scene guided rail.
 */
export function HomeFirstVisitHero() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => onOtherAudioStart("home-hero", () => audioRef.current?.pause()), []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    setError(false);
    if (!el.currentSrc && !el.getAttribute("src")) el.src = FIRST.audio;
    if (el.ended) el.currentTime = 0;
    // play() stays inside the tap so iOS Safari allows it.
    const attempt = el.play();
    announceAudioStart("home-hero");
    attempt?.catch(() => setError(true));
  };

  return (
    <section className="home-hero" data-testid="home-hero" aria-labelledby="home-hero-title">
      <Link href={MEET_JESUS_INTRO_HREF} className="home-hero-art" aria-label="Meet Jesus: open the introduction" data-testid="home-hero-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={FIRST.image}
          srcSet={artSrcSet(FIRST.image)}
          sizes="(max-width: 640px) 100vw, 560px"
          alt={"Illustration: " + FIRST.title}
          loading="eager"
          decoding="async"
        />
      </Link>
      <div className="home-hero-body">
        <p className="home-hero-eyebrow">Hear the story</p>
        <h2 id="home-hero-title" className="home-hero-title">
          {FIRST.title}
        </h2>
        <p className="home-hero-passage">
          {FIRST.passage} · about a minute of narration with the full cast
        </p>
        <button
          type="button"
          className="hub-btn primary home-hero-play"
          onClick={toggle}
          aria-pressed={playing}
          data-testid="home-hero-play"
        >
          {playing ? "⏸ Pause: " + FIRST.title : "▶ Listen to " + FIRST.title}
        </button>
        <audio
          ref={audioRef}
          src={FIRST.audio}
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
        <Link href={MEET_JESUS_INTRO_HREF} className="home-hero-meet" data-testid="home-meet-jesus">
          <span className="home-hero-meet-title">Meet Jesus</span>
          <span className="home-hero-meet-sub">Seven short painted scenes, about 15 minutes →</span>
        </Link>
      </div>
    </section>
  );
}
