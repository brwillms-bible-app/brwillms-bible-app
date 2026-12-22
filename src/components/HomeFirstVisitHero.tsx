"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { useRef } from "react";
import { MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { homeStoryTarget } from "@/lib/homeStoryReader";
import { startHomeHandoff } from "@/lib/speech/homeAudioHandoff";
import { announceAudioStart } from "@/lib/speech/audioExclusive";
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
  const listenLinkRef = useRef<HTMLAnchorElement>(null);
  const mj = useMeetJesusHome();
  const step = MEET_JESUS_STEPS.find((s) => s.id === mj.nextId) ?? MEET_JESUS_STEPS[0];
  const continuing = !mj.untouched && !mj.allDone;

  if (mj.allDone) return null;

  // Barry, Dec 21, 2026 (10:13 PM): every tap here opens the story's words in the full chapter reader.
  const target = homeStoryTarget(step.id);
  const readHref = target?.href ?? "/scene/" + step.id + "?from=home";

  const listen = () => {
    if (!target?.audioSrc) {
      window.location.assign(readHref);
      return;
    }
    // Start the chapter recording inside the tap, then open the reader, which adopts the playing audio.
    startHomeHandoff(target.audioSrc);
    announceAudioStart("verses");
    listenLinkRef.current?.click();
  };

  return (
    <section
      className="home-hero"
      data-testid="home-hero"
      data-meet-jesus-next={step.id}
      aria-labelledby="home-hero-title"
    >
      <Link href={readHref} className="home-hero-art" aria-label={"Open " + step.title + ", " + step.passage} data-testid="home-hero-art">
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
          onClick={listen}
          data-testid="home-hero-play"
        >
          {"▶ Listen to " + step.title}
        </button>
        {target?.audioSrc ? (
          <Link
            ref={listenLinkRef}
            href={target.listenHref}
            className="home-story-listen-link"
            aria-hidden="true"
            tabIndex={-1}
            data-testid="home-story-listen-link"
          />
        ) : null}
        <Link href={readHref} className="home-hero-meet" data-testid="home-meet-jesus">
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
