"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { artSrcSet } from "@/lib/artSrcSet";
import { MEET_JESUS_INTRO_LINE, MEET_JESUS_STEPS, firstRailHref, railHref } from "@/lib/meetJesusRail";

export function MeetJesusShowcase({
  playlist,
  startHref,
}: {
  playlist: ReactNode;
  startHref?: string;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const active = MEET_JESUS_STEPS[selectedIdx] ?? MEET_JESUS_STEPS[0];
  const isFirst = selectedIdx === 0;
  const goHref = isFirst ? (startHref ?? firstRailHref(true)) : railHref(active.id, { play: "1" });

  return (
    <div className="mj-b2-split" data-testid="meet-jesus-split">
      <div className="mj-b2-left">
        <p className="home-hero-eyebrow">A short guided visit</p>
        <h1 className="meet-jesus-intro-title">Meet Jesus</h1>
        <p className="meet-jesus-intro-line" data-testid="meet-jesus-intro-line">
          {MEET_JESUS_INTRO_LINE}
        </p>
        <p className="meet-jesus-intro-sub">
          We&apos;ll start at a wedding in Cana, where Jesus turns water into wine. Seven painted scenes, each with its own
          narration.
        </p>

        <div className="mj-b2-preview-picks" role="tablist" aria-label="Preview a scene">
          {MEET_JESUS_STEPS.map((step, idx) => (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={idx === selectedIdx}
              className={"mj-b2-pick" + (idx === selectedIdx ? " is-active" : "")}
              onClick={() => setSelectedIdx(idx)}
            >
              <span className="mj-b2-pick-num">{idx + 1}</span>
              <span className="mj-b2-pick-title">{step.title}</span>
              <span className="mj-b2-pick-ref">{step.passage}</span>
            </button>
          ))}
        </div>

        {playlist}
      </div>

      <div className="mj-b2-right">
        <div className="meet-jesus-intro-art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={active.image}
            srcSet={artSrcSet(active.image)}
            sizes="(max-width: 640px) 100vw, 720px"
            alt={"Illustration: " + active.title}
            decoding="async"
          />
        </div>
        <div className="mj-b2-stage-body">
          <p className="fineprint mj-b2-counter">
            Scene {selectedIdx + 1} of {MEET_JESUS_STEPS.length} · {active.title} · {active.passage}
          </p>
          <h2 className="mj-b2-stage-title">{active.title}</h2>
          <p className="mj-b2-stage-line">{active.line}</p>
          <div className="mj-b2-stage-actions">
            <Link href={goHref} className="hub-btn primary meet-jesus-intro-go" data-testid="meet-jesus-start">
              {isFirst ? "▶ Meet Jesus" : `▶ Listen to Scene ${selectedIdx + 1}`}
            </Link>
            <div className="mj-b2-pager" aria-label="Browse scenes">
              <button
                type="button"
                className="hub-btn secondary mj-b2-page-btn"
                onClick={() => setSelectedIdx((i) => (i - 1 + MEET_JESUS_STEPS.length) % MEET_JESUS_STEPS.length)}
              >
                ← Prev
              </button>
              <button
                type="button"
                className="hub-btn secondary mj-b2-page-btn"
                onClick={() => setSelectedIdx((i) => (i + 1) % MEET_JESUS_STEPS.length)}
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
