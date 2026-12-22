"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { announceAudioStart } from "@/lib/speech/audioExclusive";
import { startHomeHandoff } from "@/lib/speech/homeAudioHandoff";
import { homeStoryTarget } from "@/lib/homeStoryReader";
import { useRef } from "react";
import { useMeetJesusHome } from "@/components/useMeetJesusHome";

/**
 * Home's one story card for readers with nothing to continue (Barry, Dec 21, 2026).
 *
 * There is no "Meet Jesus" button on Home any more. The card is the next story itself (Water into Wine for a
 * first-time visitor, the next unfinished story for someone partway through). Tapping the art or the title opens
 * the full chapter reader at the story's first verse, with the words ready to highlight and Back to Home.
 * "Listen" starts the chapter recording inside the tap and opens that same reader, where the audio keeps
 * playing and the verse highlight follows along. "Meet Jesus" is only a small plain label.
 * Once all seven stories are finished the card goes away.
 */
export function HomeFirstVisitHero() {
  const listenLinkRef = useRef<HTMLAnchorElement>(null);
  const mj = useMeetJesusHome();
  const step = MEET_JESUS_STEPS.find((s) => s.id === mj.nextId) ?? MEET_JESUS_STEPS[0];

  if (mj.allDone) return null;

  const target = homeStoryTarget(step.id);
  const readHref = target?.href ?? "/scene/" + step.id + "?from=home";

  const listen = () => {
    if (target?.audioSrc) {
      startHomeHandoff(target.audioSrc);
      announceAudioStart("verses");
      // Follow the hidden link so this is a client navigation and the started audio element survives.
      listenLinkRef.current?.click();
      return;
    }
    window.location.assign(readHref);
  };

  return (
    <section
      className="home-hero home-story-card"
      data-testid="home-hero"
      data-meet-jesus-next={step.id}
      aria-labelledby="home-hero-title"
    >
      <Link
        href={readHref}
        className="home-hero-art"
        aria-label={"Open " + step.title + ", " + step.passage}
        data-testid="home-hero-art"
      >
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
        <p className="home-hero-eyebrow home-story-label" data-testid="home-meet-jesus-label">
          Meet Jesus
        </p>
        <h2 id="home-hero-title" className="home-hero-title">
          <Link href={readHref} className="home-story-title-link" data-testid="home-story-open">
            {step.title}
          </Link>
        </h2>
        <p className="home-hero-passage">{step.passage}</p>
        <div className="home-story-actions">
          <Link href={readHref} className="hub-btn primary home-story-read" data-testid="home-story-read">
            Read {step.title}
          </Link>
          <button type="button" className="hub-btn home-hero-play" onClick={listen} data-testid="home-hero-play">
            {"▶ Listen to " + step.title}
          </button>
        </div>
        {target?.audioSrc ? (
          <Link ref={listenLinkRef} href={target.listenHref} className="home-story-listen-link" aria-hidden="true" tabIndex={-1} data-testid="home-story-listen-link" />
        ) : null}
      </div>
    </section>
  );
}
