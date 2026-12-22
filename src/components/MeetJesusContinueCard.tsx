"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { homeStoryTarget } from "@/lib/homeStoryReader";

/**
 * Home's single Continue card for a reader who is in the Meet Jesus playlist (Barry, Dec 21, 2026, 10:28 PM).
 * It opens the chapter reader at the highlighted words of their current or next story, at the verse they left.
 * Audio does not start by itself; the reader's own Listen control starts it.
 */
export function MeetJesusContinueCard({ sceneId, verse }: { sceneId: string; verse: number | null }) {
  const step = MEET_JESUS_STEPS.find((s) => s.id === sceneId) ?? MEET_JESUS_STEPS[0];
  const target = homeStoryTarget(step.id);
  let href = target?.href ?? "/scene/" + step.id + "?from=home";
  const startVerse = target?.verse ?? 1;
  const at = verse && verse > startVerse ? verse : null;
  if (at) href = href.replace(/#v\d+$/, "") + "#v" + at;
  return (
    <section className="home-resume" data-testid="continue-card" data-continue-kind="meet-jesus" data-meet-jesus-story={step.id} aria-labelledby="home-resume-title">
      <p className="home-resume-eyebrow">Pick up where you left off</p>
      <div className="home-resume-place">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="home-resume-thumb" src={step.image} srcSet={artSrcSet(step.image)} sizes="(max-width: 640px) 100vw, 480px" alt="" loading="eager" decoding="async" />
        <div className="home-resume-text">
          <h2 id="home-resume-title" className="home-resume-title">
            {step.title}
          </h2>
          <p className="home-resume-passage">{at ? "Verse " + at : step.passage}</p>
        </div>
      </div>
      <Link href={href} className="hub-btn primary home-resume-btn" data-testid="continue-card-cta">
        {"Continue " + step.title}
      </Link>
    </section>
  );
}
