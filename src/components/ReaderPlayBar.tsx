"use client";

import { READER_BAR_SPEEDS, formatPlaybackSpeed, type PlaybackSpeed } from "@/lib/playbackSpeed";
import { maxAutoRetries, type ListenStatus } from "@/lib/speech/listenRecovery";
import { ReaderBarBack } from "@/components/ReaderBarBack";

/**
 * Stationary play bar for the chapter reader: play/pause plus a playback-speed selector (0.75x, 1x, 1.25x,
 * 1.5x) in one opaque bar. In the fixed-viewport reader it sits above the scrolling text and never
 * moves; on short screens (phone landscape) it docks to the top of the screen while the page scrolls.
 * The audio element and playing state belong to ChapterNarration, so this bar and the top Listen button
 * always agree. The wrapper stays mounted, so the fade-in and the single gold pulse play once.
 *
 * Status other than "ok" (buffering, reconnecting, connection lost) replaces the "Playing" look so a
 * stall or drop never looks like playback is still running.
 */
export function ReaderPlayBar({
  title,
  verse,
  startLabel,
  playing,
  resumable,
  resumeVerse,
  activeVerse,
  speed,
  status = "ok",
  retryAttempt = 0,
  onToggle,
  onSpeed,
}: {
  /** e.g. "Genesis 1". */
  title: string;
  /** Resume verse from a #vN link, if any. */
  verse?: number;
  /** m:ss of the verse start (or of the pause point when resumable). */
  startLabel?: string;
  playing: boolean;
  /** Paused after starting from this bar: the next tap continues instead of restarting. */
  resumable: boolean;
  /** Verse the saved or paused time falls in, shown on Resume / Connection lost. */
  resumeVerse?: number;
  activeVerse: number;
  speed: PlaybackSpeed;
  status?: ListenStatus;
  retryAttempt?: number;
  onToggle: () => void;
  onSpeed: (next: PlaybackSpeed) => void;
}) {
  const idleLabel = verse !== undefined ? `Listen from verse ${verse}` : `Listen to ${title}`;
  const resumeLabel = resumeVerse && resumeVerse > 0 ? `Resume at verse ${resumeVerse}` : "Resume";
  const tries = maxAutoRetries();
  const label =
    status === "buffering"
      ? "Buffering…"
      : status === "retrying"
        ? "Reconnecting…"
        : status === "failed"
          ? "Connection lost"
          : playing
            ? activeVerse > 0
              ? `Playing verse ${activeVerse}`
              : "Playing"
            : resumable
              ? resumeLabel
              : idleLabel;
  const sub =
    status === "buffering"
      ? "Waiting for audio"
      : status === "retrying"
        ? `Try ${Math.max(1, retryAttempt)} of ${tries}`
        : status === "failed"
          ? startLabel
            ? `Tap to retry · ${startLabel}`
            : "Tap to retry"
          : playing
            ? "Tap to pause"
            : startLabel;
  const aria =
    status === "buffering"
      ? "Audio is buffering"
      : status === "retrying"
        ? `Reconnecting to audio, try ${Math.max(1, retryAttempt)} of ${tries}`
        : status === "failed"
          ? `Connection lost. Tap to retry${startLabel ? ` from ${startLabel}` : ""}`
          : playing
            ? "Pause narration"
            : resumable
              ? `Resume narration at ${startLabel ?? "the paused spot"}`
              : verse !== undefined
                ? `Listen from verse ${verse}, starting at ${startLabel}`
                : `Listen to ${title}`;
  return (
    <div className="reader-bar" data-float-anchor="chapter" data-testid="reader-bar" data-resume-verse={verse} data-status={status}>
      <ReaderBarBack />
      <button type="button" className="reader-bar-play" onClick={onToggle} aria-label={aria} data-testid="reader-bar-play">
        <span className="reader-bar-icon" aria-hidden="true">
          {status === "failed" ? (
            <svg width="22" height="22" viewBox="0 0 24 24" focusable="false">
              <path fill="currentColor" d="M12 3a9 9 0 1 0 9 9h-2a7 7 0 1 1-7-7V3z" />
              <path fill="currentColor" d="M8.2 5.2v13.6L19.4 12 8.2 5.2z" />
            </svg>
          ) : status === "buffering" || status === "retrying" ? (
            <svg width="22" height="22" viewBox="0 0 24 24" focusable="false" className="reader-bar-spin">
              <path fill="currentColor" d="M12 4a8 8 0 1 1-8 8h2.2A5.8 5.8 0 1 0 12 6.2V4z" />
            </svg>
          ) : playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" focusable="false">
              <path fill="currentColor" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" focusable="false">
              <path fill="currentColor" d="M8.2 5.2v13.6L19.4 12 8.2 5.2z" />
            </svg>
          )}
        </span>
        <span className="reader-bar-text" aria-hidden="true">
          <span className="reader-bar-label">{label}</span>
          {sub ? <span className="reader-bar-sub">{sub}</span> : null}
        </span>
      </button>
      <div className="reader-bar-speeds" role="group" aria-label="Playback speed" data-testid="reader-bar-speeds">
        {READER_BAR_SPEEDS.map((value) => (
          <button
            key={value}
            type="button"
            className="reader-bar-speed"
            aria-pressed={speed === value}
            aria-label={`${value} times speed`}
            data-testid={`reader-speed-${value}`}
            onClick={() => onSpeed(value)}
          >
            {formatPlaybackSpeed(value)}
          </button>
        ))}
      </div>
    </div>
  );
}
