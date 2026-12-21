import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { PageBack } from "@/components/PageBack";
import { MEET_JESUS_INTRO_LINE, MEET_JESUS_STEPS, firstRailHref, railHref } from "@/lib/meetJesusRail";

export const metadata = { title: "Meet Jesus" };

/** The 20–30 second warm intro: one painting, one or two plain sentences, and one button into Scene 1. */
export default function MeetJesusIntroPage() {
  const first = MEET_JESUS_STEPS[0];
  return (
    <div className="meet-jesus-intro" data-testid="meet-jesus-intro">
      <PageBack selfPath="/meet-jesus" />
      <div className="meet-jesus-intro-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={first.image}
          srcSet={artSrcSet(first.image)}
          sizes="(max-width: 640px) 100vw, 640px"
          alt={"Illustration: " + first.title}
          decoding="async"
        />
      </div>
      <p className="home-hero-eyebrow">A short guided visit</p>
      <h1 className="meet-jesus-intro-title">Meet Jesus</h1>
      <p className="meet-jesus-intro-line" data-testid="meet-jesus-intro-line">
        {MEET_JESUS_INTRO_LINE}
      </p>
      <p className="meet-jesus-intro-sub">
        We&apos;ll start at a wedding in Cana, where Jesus turns water into wine. Seven painted scenes, each with its own
        narration.
      </p>
      <Link href={firstRailHref(true)} className="hub-btn primary meet-jesus-intro-go" data-testid="meet-jesus-start">
        ▶ Meet Jesus
      </Link>
      <p className="fineprint">
        Scene 1 of 7 · {first.title} · {first.passage}
      </p>
      <ol className="meet-jesus-intro-list meet-jesus-playlist" aria-label="The seven scenes" data-testid="meet-jesus-playlist">
        {MEET_JESUS_STEPS.map((step, i) => (
          <li key={step.id}>
            <Link
              href={railHref(step.id, { play: "1" })}
              className="meet-jesus-playlist-track"
              data-testid={"meet-jesus-track-" + step.id}
            >
              <span className="meet-jesus-playlist-num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="meet-jesus-playlist-text">
                <strong>{step.title}</strong>
                <span className="meet-jesus-playlist-passage">{step.passage}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <p>
        <Link href="/" className="meet-jesus-intro-home">
          ← Back to Home
        </Link>
      </p>
    </div>
  );
}
