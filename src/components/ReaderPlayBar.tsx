"use client";

import { READER_BAR_SPEEDS, formatPlaybackSpeed, type PlaybackSpeed } from "@/lib/playbackSpeed";

/**
 * Stationary play bar for the chapter reader: play/pause plus a playback-speed selector (1x, 1.25x,
 * 1.5x, 2x) in one opaque bar. In the fixed-viewport reader it sits above the scrolling text and never
 * moves; on short screens (phone landscape) it docks to the top of the screen while the page scrolls.
 * The audio element and playing state belong to ChapterNarration, so this bar and the top Listen button
 * always agree. The wrapper stays mounted, so the fade-in and the single gold pulse play once.
 */
export function ReaderPlayBar({
  title,
  verse,
  startLabel,
  playing,
  resumable,
  activeVerse,
  speed,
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
  activeVerse: number;
  speed: PlaybackSpeed;
  onToggle: () => void;
  onSpeed: (next: PlaybackSpeed) => void;
}) {
  const idleLabel = verse !== undefined ? `Listen from verse ${verse}` : `Listen to ${title}`;
  const label = playing ? (activeVerse > 0 ? `Playing verse ${activeVerse}` : "Playing") : resumable ? "Resume" : idleLabel;
  const sub = playing ? "Tap to pause" : startLabel;
  const aria = playing
    ? "Pause narration"
    : resumable
      ? `Resume narration at ${startLabel ?? "the paused spot"}`
      : verse !== undefined
        ? `Listen from verse ${verse}, starting at ${startLabel}`
        : `Listen to ${title}`;
  return (
    <div className="reader-bar" data-testid="reader-bar" data-resume-verse={verse}>
      <button type="button" className="reader-bar-play" onClick={onToggle} aria-label={aria} data-testid="reader-bar-play">
        <span className="reader-bar-icon" aria-hidden="true">
          {playing ? (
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
