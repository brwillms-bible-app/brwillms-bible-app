"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readLastScene } from "@/lib/continueProgress";
import { chapterResumeHref } from "@/lib/resumeChapter";
import {
  LISTEN_RESUME_EVENT,
  LISTEN_RESUME_PLAY_EVENT,
  dismissListenResume,
  formatResumeTime,
  readListenResume,
  type ListenResume,
} from "@/lib/listenResume";

/**
 * Small, dismissible "Continue listening" bar. It sits in the page flow (never over art or text).
 * - On the page that owns the audio (`here` = that page's path), Play resumes at the saved spot.
 * - Anywhere else (Home), it links to that page so the reader can tap Play there.
 */
export function ContinueListeningBar({ here, hidden }: { here?: string; hidden?: boolean }) {
  const [resume, setResume] = useState<ListenResume | null>(null);
  useEffect(() => {
    const sync = () => setResume(readListenResume());
    sync();
    window.addEventListener(LISTEN_RESUME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LISTEN_RESUME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  if (hidden || !resume || resume.dismissed) return null;
  const samePage = here ? resume.href.split("#")[0] === here : false;
  // Open lands in the chapter reader at the verse, never the scene page.
  const sceneOf = /^\/scene\/([A-Za-z0-9-]+)/.exec(resume.href)?.[1];
  const lastRead = sceneOf ? readLastScene() : null;
  const openHref = chapterResumeHref(resume.href, lastRead && lastRead.sceneId === sceneOf ? lastRead.verse : undefined);
  if (here && !samePage) return null;
  return (
    <div className="continue-listening" role="region" aria-label="Continue listening" data-testid="continue-listening">
      <span className="continue-listening-text">
        <strong>Continue listening</strong>
        <span>
          {resume.label} · {formatResumeTime(resume.time)}
        </span>
      </span>
      {samePage ? (
        <button
          type="button"
          className="hub-btn primary continue-listening-play"
          onClick={() => window.dispatchEvent(new CustomEvent(LISTEN_RESUME_PLAY_EVENT, { detail: { time: resume.time } }))}
          data-testid="continue-listening-play"
        >
          ▶ Play
        </button>
      ) : (
        <Link href={openHref} className="hub-btn primary continue-listening-play" data-testid="continue-listening-open">
          ▶ Open
        </Link>
      )}
      <button
        type="button"
        className="continue-listening-close"
        aria-label="Dismiss continue listening"
        onClick={() => {
          dismissListenResume();
          setResume(null);
        }}
        data-testid="continue-listening-dismiss"
      >
        ×
      </button>
    </div>
  );
}
