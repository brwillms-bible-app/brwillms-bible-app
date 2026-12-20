"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LISTENING_EVENT, readListening, type ListeningProgress } from "@/lib/listeningProgress";

/** Live view of the on-device listening history (pba.listening.v1); null until mounted so SSR and hydration match. */
export function useListeningProgress(): ListeningProgress | null {
  const [progress, setProgress] = useState<ListeningProgress | null>(null);
  const pathname = usePathname();
  useEffect(() => {
    const update = () => setProgress(readListening());
    const onVisible = () => {
      if (document.visibilityState === "visible") update();
    };
    update();
    window.addEventListener(LISTENING_EVENT, update);
    window.addEventListener("storage", update);
    // iOS Safari can restore a cached page (bfcache) or resume the app without remounting.
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    window.addEventListener("popstate", update);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(LISTENING_EVENT, update);
      window.removeEventListener("storage", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
      window.removeEventListener("popstate", update);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // Re-read after every client-side navigation too.
  }, [pathname]);
  return progress;
}

/** True when this scene's (or chapter's) narration has played through to the end on this device. */
export function isListenedThrough(progress: ListeningProgress | null, keys: readonly string[]): boolean {
  if (!progress) return false;
  return keys.some((key) => progress.scenes[key]?.completed === true);
}

/** Listening-history key for a chapter narration, matching ChapterNarration's tracker. */
export function chapterListeningKey(book: string, chapter: number): string {
  return `chapter:${book.toLowerCase()}-${chapter}`;
}

export function ListenedPill() {
  return (
    <span className="playlist-listened" data-testid="playlist-listened">
      <span aria-hidden="true">✓</span> Listened
    </span>
  );
}

export function PlaylistProgressCount({ done, total, className }: { done: number; total: number; className?: string }) {
  return (
    <p className={"playlist-progress" + (className ? " " + className : "")} data-testid="playlist-progress" aria-live="polite">
      {done} of {total} listened
    </p>
  );
}

export interface PlaylistTrack {
  id: string;
  title: string;
  passage: string;
  href: string;
  currentHref?: string;
}

/** Meet Jesus playlist (intro list or in-rail drawer) with the number badge turned into a green ✓ and a tiny "Listened" note on the passage line, so long titles never get crowded. */
export function ListenedPlaylist({
  tracks,
  currentId,
  variant,
  ariaLabel,
  testId,
  listClassName,
  showCount = true,
}: {
  tracks: PlaylistTrack[];
  currentId?: string;
  variant: "intro" | "rail";
  ariaLabel: string;
  testId: string;
  listClassName: string;
  showCount?: boolean;
}) {
  const progress = useListeningProgress();
  const listened = tracks.map((t) => isListenedThrough(progress, [t.id]));
  const done = listened.filter(Boolean).length;
  const prefix = variant === "intro" ? "meet-jesus-playlist" : "rail-playlist";
  const rows: ReactNode = tracks.map((track, i) => {
    const current = track.id === currentId;
    const isDone = listened[i];
    return (
      <li key={track.id}>
        <Link
          href={current ? (track.currentHref ?? track.href) : track.href}
          className={`${prefix}-track` + (current ? " is-current" : "") + (isDone ? " is-listened" : "")}
          aria-current={current ? "step" : undefined}
          data-testid={(variant === "intro" ? "meet-jesus-track-" : "rail-playlist-") + track.id}
          data-listened={isDone ? "true" : "false"}
        >
          <span
            className={`${prefix}-num` + (isDone ? " is-listened" : "")}
            aria-hidden="true"
            data-testid={isDone ? "playlist-listened-check" : undefined}
          >
            {isDone ? "✓" : current ? "▶" : i + 1}
          </span>
          <span className={`${prefix}-text`}>
            <strong>{track.title}</strong>
            <span className={`${prefix}-passage`}>
              {track.passage}
              {isDone ? (
                <span className="playlist-listened-note" data-testid="playlist-listened">
                  {" · ✓ Listened"}
                </span>
              ) : null}
              {/* "This scene" sits on the passage line so the title keeps the full width and never wraps
                  onto a second line on phones (Barry, Dec 20, 2026). */}
              {current && variant === "rail" ? <span className="rail-playlist-now">This scene</span> : null}
            </span>
          </span>
          {isDone ? <span className="sr-only">Listened</span> : null}
        </Link>
      </li>
    );
  });
  return (
    <>
      {showCount && progress ? <PlaylistProgressCount done={done} total={tracks.length} /> : null}
      <ol className={listClassName} aria-label={ariaLabel} data-testid={testId}>
        {rows}
      </ol>
    </>
  );
}

/** Small "✓ Listened" mark for a reading-plan day whose narration has been played through. */
export function PlanDayListened({ groups }: { groups: string[][] }) {
  const progress = useListeningProgress();
  if (!progress || groups.length === 0) return null;
  if (!groups.every((keys) => isListenedThrough(progress, keys))) return null;
  return <ListenedPill />;
}
