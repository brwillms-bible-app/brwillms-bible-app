"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { LISTEN_COMING_LABEL, LISTEN_COMING_SR, learnDoor, listenComingNote } from "@/lib/bookLanding";
import { useLandingProgress } from "./useLandingProgress";
import { LANDING_OPEN_EVENT } from "./LandingChecklist";

function DoorIcon({ kind }: { kind: "listen" | "learn" | "look" }) {
  return (
    <span className={`landing-door-icon is-${kind}`} aria-hidden="true">
      {kind === "listen" ? (
        <svg viewBox="0 0 24 24" width="22" height="22" focusable="false"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
      ) : kind === "learn" ? (
        <span className="landing-door-glyph">?</span>
      ) : (
        <svg viewBox="0 0 24 24" width="22" height="22" focusable="false">
          <path d="M12 5C6.5 5 3 12 3 12s3.5 7 9 7 9-7 9-7-3.5-7-9-7z" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
      )}
    </span>
  );
}

/**
 * Three equal doors: Listen, Learn, Look. Same size and border, word labels, 44px+ targets, no locks.
 */
export function LandingDoors({
  slug,
  bookName,
  listenHref,
  quiz,
  lookDetail,
}: {
  slug: string;
  bookName: string;
  /** Set only when the book has recorded narration. */
  listenHref?: string;
  quiz: { total: number } | null;
  lookDetail: string;
}) {
  const { trivia } = useLandingProgress(slug);
  const [noteOpen, setNoteOpen] = useState(false);
  const noteId = useId();
  const learn = learnDoor(slug, bookName, quiz, trivia);

  const learnBody = (
    <>
      <DoorIcon kind="learn" />
      <span className="landing-door-text">
        <span className="landing-door-kicker">Learn</span>
        <span className="landing-door-title">{learn.title}</span>
        <span className="landing-door-detail" data-testid="landing-learn-detail">{learn.detail}</span>
        {learn.action ? <span className="landing-door-action" data-testid="landing-learn-action">{learn.action}</span> : null}
      </span>
    </>
  );

  return (
    <section className="landing-doors-wrap" aria-labelledby="landing-doors-heading">
      <h2 id="landing-doors-heading" className="landing-h2">Or choose a path</h2>
      <p className="landing-lede">Start with any one. Nothing in this book is locked.</p>
      <ul className="landing-doors" data-testid="landing-doors">
        <li>
          {listenHref ? (
            <Link href={listenHref} className="landing-door is-listen" data-testid="landing-door-listen">
              <DoorIcon kind="listen" />
              <span className="landing-door-text">
                <span className="landing-door-kicker">Listen</span>
                <span className="landing-door-title">Listen to {bookName}</span>
                <span className="landing-door-detail">Recorded narration</span>
              </span>
            </Link>
          ) : (
            <button
              type="button"
              className="landing-door is-listen"
              data-testid="landing-door-listen"
              aria-label={LISTEN_COMING_SR}
              aria-expanded={noteOpen}
              aria-controls={noteId}
              onClick={() => setNoteOpen((v) => !v)}
            >
              <DoorIcon kind="listen" />
              <span className="landing-door-text">
                <span className="landing-door-kicker">Listen</span>
                <span className="landing-door-title">{LISTEN_COMING_LABEL}</span>
                <span className="landing-door-detail">Opens a short note. Narration isn’t recorded yet.</span>
              </span>
              <span className="landing-coming-tag">Coming</span>
            </button>
          )}
          {!listenHref && noteOpen ? (
            <div id={noteId} className="landing-listen-note" role="note" data-testid="landing-listen-note">
              <p>{listenComingNote(bookName)}</p>
              <button type="button" className="landing-note-close" onClick={() => setNoteOpen(false)}>
                Close note
              </button>
            </div>
          ) : null}
        </li>
        <li>
          {learn.href ? (
            <Link href={learn.href} className="landing-door is-learn" data-testid="landing-door-learn" data-state={learn.kind}>
              {learnBody}
            </Link>
          ) : (
            <div className="landing-door is-learn is-static" data-testid="landing-door-learn" data-state={learn.kind}>
              {learnBody}
            </div>
          )}
        </li>
        {lookDetail ? (
        <li>
          <a
            href="#look"
            className="landing-door is-look"
            data-testid="landing-door-look"
            onClick={() => window.setTimeout(() => window.dispatchEvent(new Event(LANDING_OPEN_EVENT)), 0)}
          >
            <DoorIcon kind="look" />
            <span className="landing-door-text">
              <span className="landing-door-kicker">Look</span>
              <span className="landing-door-title">See the story</span>
              <span className="landing-door-detail">{lookDetail}</span>
            </span>
          </a>
        </li>
        ) : null}
      </ul>
    </section>
  );
}
